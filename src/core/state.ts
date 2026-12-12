import { fields, seedRecords } from '../domain/records'
import { controls } from '../domain/controls'
import { readState, writeState, quotaError } from './storage'
import { evaluate } from '../domain/analysis'
import { validateFields } from './validation'
import type { Item, Parameters, Result, Role, Snapshot, State } from './types'

export type RunOutcome = { error: string; saved: boolean; result?: Result; retained: string }

export function isSigned(state: State, runId: string) {
  return state.handoffs.some(handoff => handoff.runId === runId)
}

/* The signed handoff keeps its own slot; only one trial slot remains. */
export function trialRun(state: State) {
  return state.runs.find(run => !isSigned(state, run.id))
}

function sameParameters(first: Parameters, second: Parameters) {
  const keys = [...new Set([...Object.keys(first), ...Object.keys(second)])]
  return keys.every(key => String(first[key]) === String(second[key]))
}

function sameAnalysis(run: Snapshot, scenario: string, parameters: Parameters, inputs: string[]) {
  return run.scenario === scenario && sameParameters(run.parameters, parameters)
    && run.inputs.length === inputs.length && run.inputs.every((name, index) => name === inputs[index])
}

export function createWorkspace() {
  let current: State = readState() ?? { items: structuredClone(seedRecords), runs: [], handoffs: [], role: 'operator' }
  let unsaved: Snapshot | undefined
  const observers = new Set<() => void>()

  function apply(next: State) {
    current = next
    for (const refresh of observers) refresh()
  }

  function commit(next: State) {
    const error = writeState(next)
    if (!error) apply(next)
    return error
  }

  return {
    state: () => current,
    /* Last computed run that could not be stored; shown in memory until a save succeeds. */
    unsavedRun: () => unsaved,
    subscribe(refresh: () => void) {
      observers.add(refresh)
      return () => { observers.delete(refresh) }
    },
    role(role: Role) { return commit({ ...current, role }) },
    save(source: Item) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      const item = { ...source, name: source.name.trim(), group: source.group.trim(), values: { ...source.values } }
      if (!item.name || !item.group) return '请填写记录名称和分组。'
      const error = validateFields(fields, item.values)
      if (error) return error
      if (!item.id) return commit({ ...current, items: [...current.items, { ...item, id: crypto.randomUUID() }] })
      return commit({ ...current, items: current.items.map(existing => existing.id === item.id ? item : existing) })
    },
    remove(id: string) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      return commit({ ...current, items: current.items.filter(item => item.id !== id) })
    },
    run(parameters: Parameters, scenario: string, selected: string[]): RunOutcome {
      if (current.role === 'reader') return { error: '访客仅可查看已有结论。', saved: false, retained: '' }
      const items = current.items.filter(item => selected.includes(item.id))
      if (!items.length) return { error: '请至少选择一条记录。', saved: false, retained: '' }
      const error = validateFields(controls, parameters)
      if (error) return { error, saved: false, retained: '' }

      let run: Snapshot
      try {
        run = {
          id: crypto.randomUUID(),
          at: new Date().toISOString(),
          scenario,
          parameters: { ...parameters },
          inputs: items.map(item => item.name + ' · ' + item.id),
          result: evaluate(items, parameters),
        }
      } catch {
        return { error: '演算未完成，请检查当前输入和参数。', saved: false, retained: '' }
      }

      // Re-running the same analysis reuses its trial slot and id, so an interrupted
      // save cannot leave an extra draft behind when the teacher retries.
      const previous = current.runs.find(row => !isSigned(current, row.id) && sameAnalysis(row, scenario, parameters, run.inputs))
        ?? (unsaved && sameAnalysis(unsaved, scenario, parameters, run.inputs) ? unsaved : undefined)
      if (previous) run = { ...run, id: previous.id }

      // The signed piece is never touched. A newer analysis replaces the single
      // remaining trial slot instead of stacking a second draft next to it.
      const signed = current.runs.filter(row => isSigned(current, row.id))
      const next: State = { ...current, runs: [run, ...signed] }
      const fullError = commit(next)
      if (!fullError) {
        unsaved = undefined
        return { error: '', saved: true, result: run.result, retained: scenario }
      }
      unsaved = run

      // The signed piece (with its readings in the history) keeps its own slot and
      // is never evicted. If storage is still too tight for one more trial run,
      // keep the computed result in memory so the projector shows the current stay
      // time, and leave whichever draft is already on disk untouched. A later
      // retry reuses the same trial slot instead of adding a second draft.
      return {
        error: '保存失败：' + quotaError() + ' 本次结果已显示在页面上，可待空间恢复后重试。',
        saved: false,
        result: run.result,
        retained: trialRun(current)?.scenario ?? '',
      }
    },
    sign(runId: string, note: string) {
      if (current.role !== 'reviewer') return '请切换到复核员后签发。'
      if (!note.trim()) return '请填写交接说明。'
      if (!current.runs.some(run => run.id === runId)) return '这份演算记录已经不存在。'
      if (current.handoffs.some(handoff => handoff.runId === runId)) return '这份记录已签发。'
      const handoffs = [{ runId, at: new Date().toISOString(), note: note.trim() }, ...current.handoffs]
      return commit({ ...current, handoffs })
    },
  }
}

export const workspace = createWorkspace()
