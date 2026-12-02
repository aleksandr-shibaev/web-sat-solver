<script setup>
import { ref, computed } from 'vue'
import DocsTopNav from '../components/DocsTopNav.vue'
import Sidebar from '../components/Sidebar.vue'
import BaseChunk from '../components/BaseChunk.vue'
import ChapterPager from '../components/ChapterPager.vue'
import { APP_PAGES } from '../config/appConfig.js'

const props = defineProps({
  activeTab: { type: String, default: '' },
  activeSection: { type: String, default: '' },
  chunks: { type: Array, required: true }
})

const emit = defineEmits(['copy-code', 'update:activeTab', 'update:activeSection'])

const contentAreaRef = ref(null)
const isDesktopCollapsed = ref(false)
const isMobileMenuOpen = ref(false)

const activeIndex = computed(() => {
  const idx = props.chunks.findIndex((item) => item.id === props.activeSection)
  return idx >= 0 ? idx : 0
})

const currentChapter = computed(() => props.chunks[activeIndex.value] || null)

const isSingleToolPage = computed(
  () => props.chunks.length === 1 && Boolean(props.chunks[0]?.component)
)

const prevSection = computed(() =>
  activeIndex.value > 0 ? props.chunks[activeIndex.value - 1] : null
)

const nextSection = computed(() =>
  activeIndex.value < props.chunks.length - 1 ? props.chunks[activeIndex.value + 1] : null
)

function handleTabSelect(tabId) {
  isMobileMenuOpen.value = false
  emit('update:activeTab', tabId)
}

function handleSelectChapter(id) {
  isMobileMenuOpen.value = false
  emit('update:activeSection', id)
}

function onAfterChapterLeave() {
  if (!contentAreaRef.value) return

  contentAreaRef.value.scrollTop = 0

  const rect = contentAreaRef.value.getBoundingClientRect()
  if (rect.top < 0) {
    contentAreaRef.value.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function handleContentClick(event) {
  const copyBtn = event.target.closest('[data-action="copy"]')
  const codeElement = copyBtn?.closest('.code-block-wrapper')?.querySelector('pre code')
  if (codeElement) {
    emit('copy-code', codeElement.innerText)
  }
}
</script>

<template>
  <div class="docs-shell">
    <DocsTopNav
      :tabs="APP_PAGES"
      :active-tab="activeTab"
      :is-mobile-menu-open="isMobileMenuOpen"
      @update:active-tab="handleTabSelect"
      @toggle-mobile-menu="isMobileMenuOpen = !isMobileMenuOpen"
    />

    <div class="page-with-sidebar">
      <div :class="['sidebar-wrapper', { 'is-hidden': isSingleToolPage }]">
        <Sidebar
          :items="chunks"
          :active-tab="activeTab"
          :active-id="currentChapter?.id || ''"
          :collapsed="isDesktopCollapsed"
          :mobile-open="isMobileMenuOpen"
          @select="handleSelectChapter"
        />

      </div>

      <!-- Vertical Divider with Collapse Pill (Desktop only) -->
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

      <section ref="contentAreaRef" class="content-area" @click="handleContentClick">
        <Transition name="content-slide" mode="out-in" @after-leave="onAfterChapterLeave">
          <div v-if="currentChapter" :key="currentChapter.id" class="chapter-container">
            <!-- Top Chapter Pagination -->
            <div v-if="!isSingleToolPage" class="pager-top">
              <ChapterPager
                :active-tab="activeTab"
                :prev="prevSection"
                :next="nextSection"
                @select="handleSelectChapter"
              />
            </div>

            <header class="chapter-header">
              <div v-if="!isSingleToolPage" class="chapter-meta">
                Section {{ activeIndex + 1 }} of {{ chunks.length }}
              </div>
              <h1 class="chapter-main-title">
                {{ currentChapter.title || currentChapter.name }}
              </h1>
            </header>

            <!-- Chapter Body -->
            <component
              :is="currentChapter.component"
              v-if="currentChapter.component"
              @copy-code="emit('copy-code', $event)"
            />
            <BaseChunk
              v-else
              :html-content="currentChapter.contentHtml"
              :file-name="currentChapter.id"
            />

            <!-- Bottom Chapter Pagination -->
            <div v-if="!isSingleToolPage" class="pager-bottom">
              <ChapterPager
                :active-tab="activeTab"
                :prev="prevSection"
                :next="nextSection"
                @select="handleSelectChapter"
              />
            </div>

            <div class="content-spacer"></div>
          </div>
        </Transition>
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

.chapter-container {
  max-width: 820px;
}

.pager-top {
  margin-bottom: 20px;
}

.chapter-header {
  margin-bottom: 22px;
  padding-bottom: 14px;
  border-bottom: 1px solid var(--border-color);
}

.chapter-meta {
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--accent-primary);
  margin-bottom: 6px;
}

.chapter-main-title {
  margin: 0;
  font-family: var(--font-sans);
  font-size: 1.65rem;
  font-weight: 700;
  line-height: 1.25;
  color: var(--text-main);
}

.pager-bottom {
  margin-top: 32px;
  padding-top: 20px;
  border-top: 1px solid var(--border-color);
}

.content-spacer {
  height: 80px;
  width: 100%;
}

.content-slide-enter-active,
.content-slide-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.content-slide-enter-from {
  opacity: 0;
  transform: translateX(10px);
}

.content-slide-leave-to {
  opacity: 0;
  transform: translateX(-10px);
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
