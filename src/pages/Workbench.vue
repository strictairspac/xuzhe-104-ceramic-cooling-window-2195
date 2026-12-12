<script setup lang="ts">
import { computed, ref } from 'vue'
import { meta } from '../core/workspace'
import { controls, scenarios } from '../domain/controls'
import type { Result } from '../core/types'
import { trialRun } from '../core/state'
import { useWorkspace, workspace } from '../store'
import FieldInput from '../components/FieldInput.vue'
import ResultPanel from '../components/ResultPanel.vue'
import ScenarioPicker from '../components/ScenarioPicker.vue'
import SectionHead from '../components/SectionHead.vue'

const app = useWorkspace()
const scenarioIndex = ref(0)
const values = ref({ ...scenarios[0].values })
const excluded = ref<string[]>([])
const error = ref('')
const liveResult = ref<Result>()
const saved = ref(false)
const retained = ref('')
const run = computed(() => app.state.runs[0])
const shown = computed(() => liveResult.value ?? workspace.unsavedRun()?.result ?? run.value?.result)
const trial = computed(() => trialRun(app.state))
function choose(index: number) {
  scenarioIndex.value = index
  values.value = { ...scenarios[index].values }
  error.value = ''
  liveResult.value = undefined
  retained.value = ''
  saved.value = false
}
function toggle(id: string) {
  excluded.value = excluded.value.includes(id) ? excluded.value.filter(value => value !== id) : [...excluded.value, id]
}
function submit() {
  const selected = app.state.items.filter(item => !excluded.value.includes(item.id)).map(item => item.id)
  const outcome = workspace.run(values.value, scenarios[scenarioIndex.value].name, selected)
  error.value = outcome.error
  liveResult.value = outcome.result
  saved.value = outcome.saved
  retained.value = outcome.retained
}
</script>

<template>
  <main>
    <SectionHead :title="meta.modules[2]" hint="选择方案与输入记录，生成可以复核的结果。" />
    <div class="work-grid">
      <form class="panel" novalidate @submit.prevent="submit">
        <h2>演算方案</h2><ScenarioPicker :active="scenarioIndex" @choose="choose" />
        <div class="form-grid compact">
          <FieldInput v-for="field in controls" :key="field.key" :field="field" :value="values[field.key] ?? ''"
            @change="values[field.key] = $event" />
        </div>
        <fieldset class="checklist"><legend>输入记录</legend>
          <label v-for="item in app.state.items" :key="item.id"><input type="checkbox" :checked="!excluded.includes(item.id)" @change="toggle(item.id)" />{{ item.name }}</label>
        </fieldset>
        <div class="actions"><AppButton primary type="submit" :disabled="app.state.role === 'reader'">{{ meta.action }}</AppButton>
          <RouterLink v-if="app.state.runs.length >= 2" class="app-link" to="/compare">{{ meta.modules[4] }}</RouterLink>
          <RouterLink v-if="run" class="app-link" to="/handoff">转到{{ meta.modules[3] }}</RouterLink>
        </div>
        <p v-if="error" class="feedback" role="alert">{{ error }}</p>
      </form>
      <div class="result-stack">
        <section class="panel trial-slot" data-testid="trial-slot">
          <div class="actions"><h2>明早续讲</h2>
            <StatusPill :tone="trial ? 'good' : 'neutral'">{{ trial ? '试讲位 1 / 1' : '试讲位空置' }}</StatusPill>
          </div>
          <p v-if="trial">已留「<strong data-testid="trial-name">{{ trial.scenario }}</strong>」作明早续讲。签发件单独保留，不占试讲位。</p>
          <p v-else>试讲位空置。点「{{ meta.action }}」后，本次方案会留作明早续讲。</p>
          <p v-if="retained" class="feedback" :class="{ saved }" role="status" data-testid="trial-notice">
            <template v-if="saved">本次「{{ retained }}」已留作明早续讲，替换了原来的试讲稿，只占 1 份。</template>
            <template v-else-if="retained">本次结果已在投影显示；保存没有完成，课件的试讲位仍留「{{ retained }}」。空间恢复后重试不会新增第二份试讲稿。</template>
            <template v-else>本次结果已在投影显示；保存没有完成，试讲位暂无留存。空间恢复后重试不会新增第二份试讲稿。</template>
          </p>
        </section>
        <ResultPanel v-if="shown" :result="shown" />
        <section v-else class="panel"><h2>等待演算</h2><p>{{ meta.method }}</p></section>
      </div>
    </div>
  </main>
</template>
