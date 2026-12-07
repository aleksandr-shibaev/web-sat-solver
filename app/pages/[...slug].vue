<script setup>
const route = useRoute()

const cleanPath = computed(() => {
  const path = route.path.replace(/\/$/, '') || '/'
  return path === '/' ? '/docs/intro' : path
})

const { data: page } = await useAsyncData(`page-${cleanPath.value}`, () =>
  queryCollection('content').path(cleanPath.value).first()
)

if (!page.value) {
  throw createError({ statusCode: 404, statusMessage: 'Page not found', fatal: true })
}

const { data: surround } = await useAsyncData(`surround-${cleanPath.value}`, () =>
  queryCollectionItemSurroundings('content', cleanPath.value, {
    fields: ['title', 'description']
  })
)

const { data: navTree } = await useContentNav()
const sectionMeta = computed(() => {
  const prefix = cleanPath.value.startsWith('/examples') ? '/examples' : '/docs'
  const items = navTree.value?.find((i) => i.path === prefix)?.children || []
  const idx = items.findIndex((i) => i.path === cleanPath.value)
  return idx >= 0 ? `Section ${idx + 1} of ${items.length}` : ''
})

useSeoMeta({
  title: () => `${page.value?.title} — Proto Equation Language`,
  description: () => page.value?.description
})
</script>

<template>
  <div v-if="page" class="max-w-3xl pb-16 space-y-6">
    <UPageHeader
      :title="page.title"
      :ui="{
        root: 'pt-0 pb-4',
        headline: 'w-full',
        title: 'text-2xl sm:text-3xl font-bold'
      }"
    >
      <template #headline>
        <div class="flex items-center justify-between gap-4 w-full">
          <span v-if="sectionMeta">{{ sectionMeta }}</span>
          <span v-else />
          <CompactSurround :surround="surround" class="-mr-2" />
        </div>
      </template>
    </UPageHeader>
    
    <article class="prose prose-slate max-w-none">
      <ContentRenderer :value="page" />
    </article>
    
    <USeparator />
    <UContentSurround v-if="surround" :surround="surround" />
  </div>
</template>
