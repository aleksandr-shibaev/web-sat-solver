<script setup>
import { ref, nextTick } from 'vue'
import CodeEditor from './CodeEditor.vue'
import SolverResults from './SolverResults.vue'

const code = defineModel('code', { type: String, required: true })

const solverData = ref(null)
const resultsRef = ref(null)
const paneRef = ref(null)

function handleSolvingStart() {
  resultsRef.value?.setExpanded(false)
}

async function handleSolverResult(result) {
  solverData.value = result
  await nextTick()

  setTimeout(() => {
    const targetEl =
      resultsRef.value?.$el?.nodeType === 1
        ? resultsRef.value.$el
        : document.getElementById('results')

    if (targetEl) {
      targetEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }, 120)
}

function reset() {
  solverData.value = null
  paneRef.value?.scrollTo({ top: 0, behavior: 'smooth' })
}

defineExpose({ reset })
</script>

<template>
  <div ref="paneRef" class="pane-editor">
    <CodeEditor
      v-model:code="code"
      file-name=""
      @solving="handleSolvingStart"
      @solved="handleSolverResult"
    />

    <SolverResults v-if="solverData" ref="resultsRef" :data="solverData" />
  </div>
</template>

<style scoped>
.pane-editor {
  display: flex;
  flex-direction: column;
  background-color: var(--bg-editor);
  overflow-y: auto;
  scrollbar-gutter: stable;
  min-width: 0;
  min-height: 0;
}
</style>
