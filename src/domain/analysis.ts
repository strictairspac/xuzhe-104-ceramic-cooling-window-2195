import type { Item, Parameters, Result } from '../core/types'
import { numberLabel as format } from '../core/workspace'

export function evaluate(items: Item[], parameters: Parameters): Result {
  const [lower, upper, maxSlope, targetHold] = ['lower', 'upper', 'slope', 'hold'].map(key => Number(parameters[key]))
  const ordered = items.map(item => ({ item, minute: Number(item.values.minute), temperature: Number(item.values.temperature) }))
    .sort((first, second) => first.minute - second.minute)
  const duplicate = ordered.some((row, index) => index > 0 && row.minute === ordered[index - 1].minute)
  const invalid = lower >= upper ? '温区下界应低于上界。'
    : duplicate ? '同一分钟含多条读数，请核实并录入有效值。'
    : ordered.length < 2 ? '至少需要两个时刻来计算区间。' : ''
  if (invalid) {
    return {
      headline: '冷却区间资料待复核', summary: invalid, findings: [],
      metrics: [
        { label: '选中读数', value: String(ordered.length), detail: '模拟温度记录' },
        { label: '可辨区间', value: '0', detail: '核对输入后重新运行' },
      ], plot: { title: '模拟读数', unit: '°C', marks: [], variant: 'bars' },
    }
  }

  const segments = ordered.slice(1).map((end, index) => {
    const start = ordered[index]
    const duration = end.minute - start.minute
    const change = end.temperature - start.temperature
    const slope = -change / duration
    const entry = change === 0 ? 0 : Math.max(0, Math.min((lower - start.temperature) / change, (upper - start.temperature) / change))
    const exit = change === 0 ? Number(start.temperature >= lower && start.temperature <= upper) :
      Math.min(1, Math.max((lower - start.temperature) / change, (upper - start.temperature) / change))
    return { start, end, slope, hold: Math.max(0, exit - entry)*duration,
      enters: start.minute + entry*duration, leaves: start.minute + exit*duration, warn: slope > maxSlope || slope < 0 }
  })
  const total = segments.reduce((sum, segment) => sum + segment.hold, 0)
  const alerts = segments.filter(segment => segment.warn).length
  const hottest = Math.max(...ordered.map(row => row.temperature), upper)
  const maxMinute = ordered[ordered.length - 1].minute
  const minMinute = ordered[0].minute
  const x = (minute: number) => 20 + 360 * (minute - minMinute) / (maxMinute - minMinute)
  const y = (temperature: number) => 180 - 160 * temperature / hottest
  return {
    headline: alerts ? '有区间需复核' : total < targetHold ? '目标温区停留偏短' : '当前冷却阶段符合方案',
    summary: `${format(lower)}–${format(upper)} °C 内共停留 ${format(total)} min。区间清单列有按相邻读数插值的进出时刻。`,
    metrics: [
      { label: '温区停留', value: `${format(total)} min`, detail: `目标至少 ${format(targetHold)} min` },
      { label: '最快平均温降', value: `${format(Math.max(0, ...segments.map(segment => segment.slope)))} °C/min`, detail: '在两个相邻采样时刻之间计算' },
      { label: '异常区间', value: String(alerts), detail: '温降过快或出现升温' },
    ],
    findings: segments.map(row => ({
      id: `${row.start.item.id}/${row.end.item.id}`, title: `${format(row.start.minute)}–${format(row.end.minute)} min`,
      value: `${format(row.slope)} °C/min`, tone: row.warn ? 'warn' : 'good',
      detail: row.hold > 0 ? `温区内 ${format(row.enters)}–${format(row.leaves)} min，共 ${format(row.hold)} min。` : '此段在温区内的持续时间为 0。',
    })),
    plot: { title: '温度曲线与目标温区', unit: '°C', variant: 'line',
      marks: ordered.map(row => ({ label: format(row.minute) + ' min', value: row.temperature })),
      layout: { width: 400, height: 200, blocks: [{ x: 20, y: y(upper), width: 360, height: y(lower) - y(upper), tone: 'good' }],
        paths: segments.map(row => ({ tone: row.warn ? 'warn' : 'good', points: [[x(row.start.minute), y(row.start.temperature)], [x(row.end.minute), y(row.end.temperature)]] })) } },
  }
}
