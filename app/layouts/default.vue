<script setup>
import { DRAFT_CHUNKS } from '~/drafts/index.js'

const route = useRoute()
const contentAreaRef = ref(null)
const isDesktopCollapsed = ref(false)
const isMobileMenuOpen = ref(false)

const { data: navTree } = await useContentNav()

function getSectionItems(prefix) {
  const root = navTree.value?.find((item) => item.path === prefix)
  return root?.children || []
}

const docsItems = computed(() => getSectionItems('/docs'))
const examplesItems = computed(() => getSectionItems('/examples'))

const activeTab = computed(() => {
  if (route.path.startsWith('/examples')) return 'examples'
  if (route.path.startsWith('/drafts')) return 'drafts'
  if (route.path.startsWith('/dimacs')) return 'dimacs'
  return 'doc'
})

const topNavItems = computed(() => [
  {
    label: 'Documentation',
    icon: 'i-lucide-book-open',
    to: docsItems.value[0]?.path || '/docs/intro',
    active: activeTab.value === 'doc'
  },
  {
    label: 'Examples',
    icon: 'i-lucide-code-2',
    to: examplesItems.value[0]?.path || '/examples/max-sat',
    active: activeTab.value === 'examples'
  },
  {
    label: 'Drafts',
    icon: 'i-lucide-layout-grid',
    to: `/drafts/${DRAFT_CHUNKS[0]?.id || 'sudoku-visual'}`,
    active: activeTab.value === 'drafts'
  },
  {
    label: 'DIMACS Solver',
    icon: 'i-lucide-binary',
    to: '/dimacs',
    active: activeTab.value === 'dimacs'
  }
])

const sidebarNavItems = computed(() => {
  const currentClean = route.path.replace(/\/$/, '') || '/'
  const isRoot = currentClean === '/'

  if (activeTab.value === 'examples') {
    return examplesItems.value.map((item) => ({
      label: item.title,
      to: item.path
    }))
  }

  if (activeTab.value === 'drafts') {
    const groups = {}
    for (const d of DRAFT_CHUNKS) {
      const groupName = d.group || 'Generators'
      if (!groups[groupName]) groups[groupName] = []
      const itemPath = `/drafts/${d.id}`
      groups[groupName].push({
        label: d.title,
        to: itemPath,
        active:
          currentClean === itemPath || (currentClean === '/drafts' && d.id === DRAFT_CHUNKS[0]?.id)
            ? true
            : undefined
      })
    }
    return Object.entries(groups).map(([label, children]) => ({
      label,
      defaultOpen: true,
      children
    }))
  }

  return docsItems.value.map((item, idx) => ({
    label: item.title,
    to: item.path,
    active: isRoot && idx === 0 ? true : undefined
  }))
})

const isSingleToolPage = computed(() => activeTab.value === 'dimacs')

watch(
  () => route.path,
  () => {
    isMobileMenuOpen.value = false
    if (contentAreaRef.value) {
      contentAreaRef.value.scrollTop = 0
    }
  }
)
</script>
<template>
  <div class="flex flex-col flex-1 min-h-0 w-full">
    
    <UHeader
      v-model:open="isMobileMenuOpen"
      :ui="{
        container: 'max-w-none w-full mx-0 px-4!',
        left: 'flex-none gap-6',
        right: 'flex-none'
      }"
    >
      <template #left>
        <NuxtLink
          to="/"
          class="flex items-center gap-2 font-mono font-bold text-sm tracking-tight shrink-0"
        >
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="size-5 shrink-0">
            <path
              d="M12 15 L33 32 L12 49 M33 32 L52 32"
              stroke="#334155"
              stroke-width="6.5"
              stroke-linecap="round"
              stroke-linejoin="round"
              fill="none"
            />
            <circle cx="12" cy="15" r="7" fill="#0f172a" />
            <circle cx="12" cy="49" r="7" fill="#64748b" />
            <circle cx="52" cy="32" r="8" fill="#2563eb" />
          </svg>
          <span>Proto EL <span class="font-normal text-muted">v0.1</span></span>
        </NuxtLink>

        <UNavigationMenu :items="topNavItems" variant="pill" class="hidden lg:flex" />
      </template>

      <template #right>
        <UButton
          to="https://github.com/aleksandr-shibaev/web-sat-solver"
          target="_blank"
          icon="i-simple-icons-github"
          color="neutral"
          variant="ghost"
          size="sm"
          class="ml-10"
          aria-label="GitHub repository"
        />
      </template>

      <template #body>
        <div class="flex flex-col gap-4">
          <UNavigationMenu :items="topNavItems" orientation="vertical" />
          <USeparator v-if="!isSingleToolPage" />
          <UNavigationMenu
            v-if="!isSingleToolPage"
            :key="activeTab"
            :items="sidebarNavItems"
            orientation="vertical"
          />
        </div>
      </template>
    </UHeader>
    
    <div class="flex flex-1 min-h-0 w-full">
      
      <aside
        v-if="!isSingleToolPage"
        :class="[
          'hidden lg:flex flex-col shrink-0 border-r border-default bg-elevated/40 transition-all duration-200 overflow-hidden',
          isDesktopCollapsed ? 'w-11' : 'w-48 min-[1600px]:w-68'
        ]"
      >
        <div v-show="!isDesktopCollapsed" class="flex-1 overflow-y-auto pt-5 px-2.5 pb-2.5">
          <UNavigationMenu
            :key="activeTab"
            :items="sidebarNavItems"
            orientation="vertical"
            :ui="{
              link: 'text-[13px] py-1.5 items-start',
              linkLabel: 'whitespace-normal leading-snug break-words'
            }"
          />
        </div>

        <div
          :class="[
            'mt-auto flex items-center p-2 border-t border-default/60',
            isDesktopCollapsed ? 'justify-center' : 'justify-end'
          ]"
        >
          <UButton
            :icon="isDesktopCollapsed ? 'i-lucide-panel-left-open' : 'i-lucide-panel-left-close'"
            color="neutral"
            variant="ghost"
            size="xs"
            class="cursor-pointer"
            :aria-label="isDesktopCollapsed ? 'Expand sidebar' : 'Collapse sidebar'"
            @click="isDesktopCollapsed = !isDesktopCollapsed"
          />
        </div>
      </aside>


      <section
        ref="contentAreaRef"
        class="flex-1 min-w-0 bg-muted/30 lg:overflow-y-auto pt-6 pb-6 px-6 lg:px-9"
      >
        <slot />
      </section>
    </div>
  </div>
</template>
