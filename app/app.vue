<script setup>
const route = useRoute()
const sourceCode = usePlaygroundCode()
const resetTrigger = usePlaygroundResetTrigger()
const editorPaneRef = ref(null)

const isSinglePane = computed(() => route.path.startsWith('/dimacs'))

watch(resetTrigger, () => {
  editorPaneRef.value?.reset?.()
})
</script>

<template>
  <div class="app-shell">
    <AppHeader />

    <SplitLayout :single-pane="isSinglePane">
      <template #left>
        <NuxtLayout>
          <NuxtPage />
        </NuxtLayout>
      </template>

      <template #right>
        <ClientOnly>
          <EditorPane ref="editorPaneRef" v-model:code="sourceCode" />
          <template #fallback>
            <div style="padding: 16px; font-size: 0.9rem; color: var(--text-muted)">
              Loading editor...
            </div>
          </template>
        </ClientOnly>
      </template>
    </SplitLayout>
  </div>
</template>
