<script setup>
import { EXTERNAL_DOCS } from '../config/appConfig.js'
</script>

<template>
  <header class="topbar">
    <div class="topbar-left">
      <span class="brand-badge">3-SAT</span>
      <span class="brand-title">Proto Equation Language</span>
      <span class="brand-version">v0.1</span>
      <span class="brand-disclaimer">
        Educational playground &middot; Provided &ldquo;as is&rdquo; under
        <a
          :href="EXTERNAL_DOCS.license.url"
          target="_blank"
          rel="noopener noreferrer"
          class="disclaimer-link"
        >
          {{ EXTERNAL_DOCS.license.title }}
        </a>
      </span>
    </div>

    <div class="topbar-right">
      <a
        :href="EXTERNAL_DOCS.source.url"
        target="_blank"
        rel="noopener noreferrer"
        class="top-link"
      >
        {{ EXTERNAL_DOCS.source.title }}
      </a>
      <a
        :href="EXTERNAL_DOCS.docs.url"
        target="_blank"
        rel="noopener noreferrer"
        class="top-link"
      >
        {{ EXTERNAL_DOCS.docs.title }}
      </a>
    </div>
  </header>
</template>

<style scoped>
.topbar {
  height: var(--topbar-height);
  background-color: var(--bg-toolbar);
  border-bottom: 1px solid var(--border-color);
  padding: 0 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-shrink: 0;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.brand-badge {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  color: #ffffff;
  background-color: #334155;
  padding: 2px 7px;
  letter-spacing: 0.04em;
  flex-shrink: 0;
}

.brand-title {
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--text-main);
  white-space: nowrap;
}

.brand-version {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: var(--text-muted);
  background: rgba(0, 0, 0, 0.05);
  padding: 1px 6px;
  border: 1px solid var(--border-color);
  flex-shrink: 0;
}

.brand-disclaimer {
  font-size: 0.76rem;
  color: var(--text-muted);
  padding-left: 10px;
  border-left: 1px solid var(--border-color);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.disclaimer-link {
  color: var(--text-secondary);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.disclaimer-link:hover {
  color: var(--accent-primary);
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.top-link {
  font-family: var(--font-mono);
  font-size: 0.8rem;
  color: var(--text-secondary);
  text-decoration: none;
  padding: 5px 12px;
  background-color: var(--bg-secondary);
  border: 1px solid var(--border-color);
  transition: all 0.15s ease;
}

.top-link:hover {
  color: var(--text-main);
  border-color: var(--border-strong);
}

@media (max-width: 1100px) {
  .brand-disclaimer {
    display: none;
  }
}
</style>
