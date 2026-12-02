<script setup>
import SplitResizer from './SplitResizer.vue'
import { useSplitPane } from '../composables/useSplitPane.js'

defineProps({
  singlePane: {
    type: Boolean,
    default: false
  }
})

const {
  containerRef,
  leftWidthPercent,
  isResizing,
  startResize,
  resetSplit
} = useSplitPane({ initialPercent: 60, minPercent: 20, maxPercent: 80 })
</script>

<template>
  <div
    ref="containerRef"
    :class="['split-workspace', { 'is-single-pane': singlePane }]"
    :style="!singlePane ? { '--left-pane-width': `${leftWidthPercent}%` } : undefined"
  >
    <div class="pane-left">
      <slot name="left" />
    </div>

    <SplitResizer
      :is-active="isResizing"
      @start-resize="startResize"
      @reset="resetSplit"
    />

    <slot name="right" />
  </div>
</template>


<style scoped>
.split-workspace {
  flex: 1;
  display: grid;
  grid-template-columns: var(--left-pane-width, 60%) 1px minmax(0, 1fr);
  min-height: 0;
}

.pane-left {
  display: flex;
  background-color: var(--bg-secondary);
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}

.split-workspace.is-single-pane {
  grid-template-columns: 1fr;
}

@media (max-width: 960px) {
  .split-workspace {
    grid-template-columns: 1fr;
  }
  .pane-left {
    border-bottom: 1px solid var(--border-strong);
  }
}

.split-workspace.is-single-pane {
  grid-template-columns: 1fr;
}

.split-workspace.is-single-pane > :not(.pane-left) {
  display: none;
}
</style>
