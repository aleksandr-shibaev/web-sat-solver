<script setup>
import { DRAFT_CHUNKS } from '~/drafts/index.js'

const route = useRoute()

const currentIndex = computed(() => {
  const id = route.params.id
  if (!id) return 0
  const idx = DRAFT_CHUNKS.findIndex((d) => d.id === id)
  return idx >= 0 ? idx : 0
})

const currentDraft = computed(() => DRAFT_CHUNKS[currentIndex.value])

const prevDraft = computed(() => {
  const prev = DRAFT_CHUNKS[currentIndex.value - 1]
  return prev ? { path: `/drafts/${prev.id}`, title: prev.title } : null
})

const nextDraft = computed(() => {
  const next = DRAFT_CHUNKS[currentIndex.value + 1]
  return next ? { path: `/drafts/${next.id}`, title: next.title } : null
})

useSeoMeta({
  title: () => `${currentDraft.value?.title} — Drafts`
})
</script>

<template>
  <div v-if="currentDraft" class="chapter-container">
    <div class="pager-top">
      <ChapterPager :prev="prevDraft" :next="nextDraft" />
    </div>

    <header class="chapter-header">
      <div class="chapter-meta">Section {{ currentIndex + 1 }} of {{ DRAFT_CHUNKS.length }}</div>
      <h1 class="chapter-main-title">{{ currentDraft.title }}</h1>
    </header>

    <ClientOnly>
      <component :is="currentDraft.component" @copy-code="copyCodeToPlayground" />
    </ClientOnly>

    <div class="pager-bottom">
      <ChapterPager :prev="prevDraft" :next="nextDraft" />
    </div>

    <div class="content-spacer" />
  </div>
</template>
