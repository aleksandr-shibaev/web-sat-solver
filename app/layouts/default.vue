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

const topTabs = computed(() => [
  { id: 'doc', title: 'Documentation', to: docsItems.value[0]?.path || '/docs/intro' },
  { id: 'examples', title: 'Examples', to: examplesItems.value[0]?.path || '/examples/max-sat' },
  { id: 'drafts', title: 'Drafts', to: `/drafts/${DRAFT_CHUNKS[0]?.id || 'sudoku-visual'}` },
  { id: 'dimacs', title: 'DIMACS Solver', to: '/dimacs' }
])

const activeTab = computed(() => {
  if (route.path.startsWith('/examples')) return 'examples'
  if (route.path.startsWith('/drafts')) return 'drafts'
  if (route.path.startsWith('/dimacs')) return 'dimacs'
  return 'doc'
})

const sidebarItems = computed(() => {
  if (activeTab.value === 'examples') return examplesItems.value
  if (activeTab.value === 'drafts') {
    return DRAFT_CHUNKS.map((d) => ({
      path: `/drafts/${d.id}`,
      title: d.title,
      group: d.group
    }))
  }
  return docsItems.value
})

const activeSidebarPath = computed(() => {
  const clean = route.path.replace(/\/$/, '') || '/'
  if (clean === '/') return docsItems.value[0]?.path || '/docs/intro'
  if (clean === '/drafts') return `/drafts/${DRAFT_CHUNKS[0]?.id || 'sudoku-visual'}`
  return clean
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
  <div class="docs-shell">
    <DocsTopNav
      :tabs="topTabs"
      :active-tab="activeTab"
      :is-mobile-menu-open="isMobileMenuOpen"
      @toggle-mobile-menu="isMobileMenuOpen = !isMobileMenuOpen"
      @navigate="isMobileMenuOpen = false"
    />

    <div class="page-with-sidebar">
      <div :class="['sidebar-wrapper', { 'is-hidden': isSingleToolPage }]">
        <Sidebar
          :items="sidebarItems"
          :active-path="activeSidebarPath"
          :collapsed="isDesktopCollapsed"
          :mobile-open="isMobileMenuOpen"
          @navigate="isMobileMenuOpen = false"
        />
      </div>

      <div :class="['sidebar-divider-line', { 'is-hidden': isSingleToolPage }]">
        <button
          type="button"
          :aria-expanded="!isDesktopCollapsed"
          :aria-label="isDesktopCollapsed ? 'Expand chapters sidebar' : 'Collapse chapters sidebar'"
          :class="['edge-pill', { 'is-collapsed': isDesktopCollapsed }]"
          :title="isDesktopCollapsed ? 'Expand chapters' : 'Collapse chapters'"
          @click="isDesktopCollapsed = !isDesktopCollapsed"
        >
          <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
            <path
              :d="isDesktopCollapsed ? 'M4.5 2.5L8 6L4.5 9.5' : 'M7.5 2.5L4 6L7.5 9.5'"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>

      <section ref="contentAreaRef" class="content-area">
        <slot />
      </section>
    </div>
  </div>
</template>
<style scoped>
.docs-shell {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  width: 100%;
}

.page-with-sidebar {
  display: flex;
  flex: 1;
  min-height: 0;
  width: 100%;
}

.sidebar-wrapper {
  display: flex;
  flex-shrink: 0;
  overflow: hidden;
  max-width: 320px;
  opacity: 1;
  transition:
    max-width 0.24s cubic-bezier(0.22, 1, 0.36, 1),
    opacity 0.18s ease;
}

.sidebar-wrapper.is-hidden {
  max-width: 0;
  opacity: 0;
  pointer-events: none;
}

.sidebar-divider-line {
  position: relative;
  width: 1px;
  background-color: var(--border-color);
  flex-shrink: 0;
  z-index: 15;
  opacity: 1;
  transition:
    opacity 0.18s ease,
    width 0.24s ease;
}

.sidebar-divider-line.is-hidden {
  width: 0;
  opacity: 0;
  pointer-events: none;
}

.edge-pill {
  position: absolute;
  top: 50%;
  left: 0;
  transform: translate(0, -50%);
  width: 14px;
  height: 84px;
  padding: 0;
  border-radius: 0 4px 4px 0;
  background-color: var(--bg-editor);
  border: 1px solid var(--border-color);
  border-left: none;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  box-shadow: 2px 0 4px rgba(0, 0, 0, 0.04);
  transition: all 0.15s ease;
}

.edge-pill:hover,
.edge-pill.is-collapsed {
  border-color: var(--border-strong);
  color: var(--text-main);
  background-color: var(--bg-tertiary);
}

.content-area {
  flex: 1;
  min-width: 0;
  padding: 24px 36px;
  background-color: var(--bg-secondary);
  overflow-y: auto;
  scrollbar-gutter: stable;
}

@media (max-width: 960px) {
  .page-with-sidebar {
    flex-direction: column;
  }
  .sidebar-wrapper {
    max-width: 100%;
  }
  .sidebar-wrapper.is-hidden {
    max-height: 0;
    max-width: 100%;
  }
  .sidebar-divider-line {
    display: none;
  }
  .content-area {
    padding: 20px 16px;
  }
}
</style>
