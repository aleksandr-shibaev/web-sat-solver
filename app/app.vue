<script setup>
const route = useRoute()
const sourceCode = usePlaygroundCode()
const resetTrigger = usePlaygroundResetTrigger()
const editorPaneRef = ref(null)

const isDimacsRoute = computed(() => route.path.startsWith('/dimacs'))

const { containerRef, leftWidthPercent, isResizing, startResize, resetSplit } = useSplitPane({
  initialPercent: 65,
  minPercent: 25,
  maxPercent: 80
})

watch(resetTrigger, () => {
  editorPaneRef.value?.reset?.()
})

const runtimeConfig = useRuntimeConfig()

onMounted(() => {
  const base = runtimeConfig.app.baseURL.endsWith('/')
    ? runtimeConfig.app.baseURL
    : `${runtimeConfig.app.baseURL}/`

  const solvers = ['kissat', 'cadical', 'maplesat', 'glucose', 'minisat']

  for (const solver of solvers) {
    fetch(`${base}libs/${solver}/${solver}.js`, { priority: 'low' }).catch(() => {})
    fetch(`${base}libs/${solver}/${solver}.wasm`, { priority: 'low' }).catch(() => {})
  }
})
</script>

<template>
  <UApp>
    <div
      ref="containerRef"
      :class="[
        'flex flex-col lg:flex-row min-h-dvh lg:h-dvh w-full lg:overflow-hidden bg-default text-default',
        isResizing ? 'select-none cursor-col-resize' : ''
      ]"
    >
      <main
        class="min-w-0 min-h-0 flex flex-col lg:overflow-hidden flex-1 lg:flex-none lg:w-(--left-pane-width)"
        :style="
          !isDimacsRoute
            ? { '--left-pane-width': `${leftWidthPercent}%` }
            : { '--left-pane-width': '100%' }
        "
      >
        <NuxtLayout>
          <NuxtPage />
        </NuxtLayout>
      </main>

      <div
        v-if="!isDimacsRoute"
        role="separator"
        aria-orientation="vertical"
        title="Drag to resize · Double-click to reset"
        class="hidden lg:flex items-start justify-center w-3 -mx-1.5 shrink-0 cursor-col-resize z-60 relative group"
        @pointerdown="startResize"
        @dblclick="resetSplit"
      >
        <div
          :class="[
            'h-full transition-colors',
            isResizing
              ? 'w-0.5 bg-primary'
              : 'w-px bg-slate-300 group-hover:w-0.5 group-hover:bg-primary'
          ]"
        />

        <div
          :class="[
            'absolute top-5 flex items-center justify-center w-3 h-6 rounded-full border shadow-xs transition-all',
            isResizing
              ? 'bg-primary text-white border-primary scale-105'
              : 'bg-slate-50 text-slate-500 border-slate-300 group-hover:border-primary group-hover:text-primary group-hover:bg-white'
          ]"
        >
          <UIcon name="i-lucide-grip-vertical" class="size-2.5" />
        </div>
      </div>

      <aside
        v-if="!isDimacsRoute"
        class="w-full lg:flex-1 lg:h-full min-w-0 min-h-0 border-t lg:border-t-0 border-default flex flex-col lg:overflow-hidden"
      >
        <EditorPane ref="editorPaneRef" v-model:code="sourceCode" />
      </aside>
    </div>
  </UApp>
</template>
