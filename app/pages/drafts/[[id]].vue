<script setup>
import { DRAFT_CHUNKS } from '~/drafts/index.js'

const route = useRoute()
const sourceCode = usePlaygroundCode()
const resetTrigger = usePlaygroundResetTrigger()

function copyCodeToPlayground(code) {
  sourceCode.value = code
  resetTrigger.value++
}

const currentIndex = computed(() => {
  const id = route.params.id
  if (!id) return 0
  const idx = DRAFT_CHUNKS.findIndex((d) => d.id === id)
  return idx >= 0 ? idx : 0
})

const currentDraft = computed(() => DRAFT_CHUNKS[currentIndex.value])

const surround = computed(() => {
  const prev = DRAFT_CHUNKS[currentIndex.value - 1]
  const next = DRAFT_CHUNKS[currentIndex.value + 1]
  return [
    prev ? { path: `/drafts/${prev.id}`, title: prev.title } : null,
    next ? { path: `/drafts/${next.id}`, title: next.title } : null
  ]
})

useSeoMeta({
  title: () => `${currentDraft.value?.title} — Drafts`
})
</script>

<template>
  <div v-if="currentDraft" class="max-w-3xl pb-16 space-y-6">
    <UPageHeader
      :title="currentDraft.title"
      :ui="{
        root: 'pt-0 pb-4',
        headline: 'w-full',
        title: 'text-2xl sm:text-3xl font-bold'
      }"
    >
      <template #headline>
        <div class="flex items-center justify-between gap-4 w-full">
          <span>Section {{ currentIndex + 1 }} of {{ DRAFT_CHUNKS.length }}</span>
          <CompactSurround :surround="surround" class="-mr-2" />
        </div>
      </template>
    </UPageHeader>

    <ClientOnly>
      <component :is="currentDraft.component" @copy-code="copyCodeToPlayground" />
    </ClientOnly>

    <USeparator />
    <UContentSurround :surround="surround" />
  </div>
</template>
