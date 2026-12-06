<script setup>
const route = useRoute()
const cleanPath = computed(() => {
  const path = route.path.replace(/\/$/, '') || '/'
  return path === '/' ? '/docs/intro' : path
})

const [{ data: page }, { data: surround }, { data: navTree }] = await Promise.all([
  useAsyncData(`page-${cleanPath.value}`, () =>
    queryCollection('content').path(cleanPath.value).first()
  ),
  useAsyncData(`surround-${cleanPath.value}`, () =>
    queryCollectionItemSurroundings('content', cleanPath.value)
  ),
  useContentNav()
])

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

const sectionStats = computed(() => {
  const prefix = cleanPath.value.startsWith('/examples') ? '/examples' : '/docs'
  const list = navTree.value?.find((item) => item.path === prefix)?.children || []
  const index = list.findIndex((item) => item.path === cleanPath.value)
  return { index: index + 1, total: list.length }
})

const prevPage = computed(() => {
  const prev = surround.value?.[0]
  const prefix = cleanPath.value.startsWith('/examples') ? '/examples' : '/docs'
  return prev?.path?.startsWith(prefix) ? prev : null
})

const nextPage = computed(() => {
  const next = surround.value?.[1]
  const prefix = cleanPath.value.startsWith('/examples') ? '/examples' : '/docs'
  return next?.path?.startsWith(prefix) ? next : null
})

const fileSlug = computed(() => cleanPath.value.split('/').pop() || 'example')

useSeoMeta({
  title: page.value.title,
  description: page.value.description
})
</script>

<template>
  <div v-if="page" class="chapter-container">
    <div v-if="sectionStats.index > 0" class="pager-top">
      <ChapterPager :prev="prevPage" :next="nextPage" />
    </div>

    <header class="chapter-header">
      <div v-if="sectionStats.index > 0" class="chapter-meta">
        Section {{ sectionStats.index }} of {{ sectionStats.total }}
      </div>
      <h1 class="chapter-main-title">
        {{ page.title }}
      </h1>
    </header>

    <BaseChunk :file-name="fileSlug" :watch-key="cleanPath">
      <ContentRenderer :value="page" />
    </BaseChunk>

    <div v-if="sectionStats.index > 0" class="pager-bottom">
      <ChapterPager :prev="prevPage" :next="nextPage" />
    </div>

    <div class="content-spacer" />
  </div>
</template>
