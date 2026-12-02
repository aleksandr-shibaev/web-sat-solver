<script setup>
import { ref } from 'vue'
import AppHeader from './components/AppHeader.vue'
import SplitLayout from './components/SplitLayout.vue'
import EditorPane from './components/EditorPane.vue'
import ContentView from './views/ContentView.vue'
import { useAppRouting } from './composables/useAppRouting.js'
import { DEFAULT_SOURCE_CODE } from './config/appConfig.js'

const {
  currentTabId,
  currentSectionId,
  currentChunks,
  isSinglePane,
  handleTabChange,
  handleSectionChange
} = useAppRouting()

const sourceCode = ref(DEFAULT_SOURCE_CODE)
const editorPaneRef = ref(null)

function handleCopyCode(newCode) {
  sourceCode.value = newCode
  editorPaneRef.value?.reset()
}
</script>

<template>
  <div class="app-shell">
    <AppHeader />

    <SplitLayout :single-pane="isSinglePane">
      <template #left>
        <ContentView
          :active-tab="currentTabId"
          :active-section="currentSectionId"
          :chunks="currentChunks"
          @update:active-tab="handleTabChange"
          @update:active-section="handleSectionChange"
          @copy-code="handleCopyCode"
        />
      </template>

      <template #right>
        <EditorPane ref="editorPaneRef" v-model:code="sourceCode" />
      </template>
    </SplitLayout>
  </div>
</template>
