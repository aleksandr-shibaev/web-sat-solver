<script setup>
const code = defineModel('code', { type: String, required: true })

const solverData = useState('playground-solver-data', () => null)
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
  if (window.innerWidth < 1024) {
    document.getElementById('editor')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  } else {
    paneRef.value?.scrollTo({ top: 0, behavior: 'smooth' })
  }
}

defineExpose({ reset })
</script>

<template>
  <div
    ref="paneRef"
    class="flex flex-col flex-1 bg-default overflow-y-auto [scrollbar-gutter:stable] min-w-0 min-h-0"
  >
    <CodeEditor
      v-model:code="code"
      file-name=""
      :expanded="!solverData"
      @solving="handleSolvingStart"
      @solved="handleSolverResult"
    />

    <SolverResults v-if="solverData" ref="resultsRef" :data="solverData" />
  </div>
</template>
