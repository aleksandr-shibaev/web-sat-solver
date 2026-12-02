<script setup>
defineProps({
  isActive: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['start-resize', 'reset'])
</script>

<template>
  <div
    :class="['split-resizer', { 'is-active': isActive }]"
    title="Drag to resize (double-click to reset 60/40)"
    @mousedown.prevent="emit('start-resize', $event)"
    @dblclick="emit('reset')"
  >
    <div class="resizer-handle" aria-hidden="true">
      <svg width="10" height="14" viewBox="0 0 10 14" fill="currentColor">
        <circle cx="3" cy="3" r="1.1" />
        <circle cx="7" cy="3" r="1.1" />
        <circle cx="3" cy="7" r="1.1" />
        <circle cx="7" cy="7" r="1.1" />
        <circle cx="3" cy="11" r="1.1" />
        <circle cx="7" cy="11" r="1.1" />
      </svg>
    </div>
  </div>
</template>

<style scoped>
.split-resizer {
  width: 1px;
  background-color: var(--border-color);
  cursor: col-resize;
  position: relative;
  transition: background-color 0.15s ease;
  z-index: 20;
}

.split-resizer::before {
  content: '';
  position: absolute;
  top: 0;
  bottom: 0;
  left: -4px;
  right: -4px;
}

.split-resizer:hover,
.split-resizer.is-active {
  background-color: var(--border-strong);
}

.resizer-handle {
  position: absolute;
  top: calc(var(--subbar-height) / 2);
  left: 50%;
  transform: translate(-50%, -50%);
  width: 14px;
  height: 24px;
  border-radius: 3px;
  background-color: var(--bg-editor);
  border: 1px solid var(--border-color);
  color: var(--text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
  transition: all 0.15s ease;
}

.split-resizer:hover .resizer-handle,
.split-resizer.is-active .resizer-handle {
  border-color: var(--border-strong);
  color: var(--text-main);
  background-color: var(--bg-secondary);
}

@media (max-width: 960px) {
  .split-resizer {
    display: none;
  }
}
</style>
