<script setup>
import { EXTERNAL_DOCS } from '~/config/appConfig.js'
</script>

<template>
  <header
    class="h-12 px-4 sm:px-5 bg-muted/60 border-b border-default flex items-center justify-between gap-3 shrink-0"
  >
    <div class="flex items-center gap-2.5 min-w-0">
      <UBadge
        color="neutral"
        variant="solid"
        size="xs"
        label="3-SAT"
        class="font-mono font-bold tracking-wider shrink-0"
      />

      <span class="font-bold text-sm sm:text-base text-highlighted whitespace-nowrap">
        Proto Equation Language
      </span>

      <UBadge color="neutral" variant="outline" size="xs" label="v0.1" class="font-mono shrink-0" />

      <span class="hidden xl:inline text-xs text-muted pl-2.5 border-l border-default truncate">
        Educational playground &middot; Provided &ldquo;as is&rdquo; under
        <ULink
          :to="EXTERNAL_DOCS.license.url"
          target="_blank"
          class="underline underline-offset-2 text-toned hover:text-primary"
        >
          {{ EXTERNAL_DOCS.license.title }}
        </ULink>
      </span>
    </div>

    <div class="flex items-center gap-2 shrink-0">
      <UButton
        :to="EXTERNAL_DOCS.source.url"
        target="_blank"
        color="neutral"
        variant="outline"
        size="xs"
        icon="i-simple-icons-github"
        :label="EXTERNAL_DOCS.source.title"
        class="font-mono"
      />

      <UButton
        :to="EXTERNAL_DOCS.docs.url"
        target="_blank"
        color="neutral"
        variant="outline"
        size="xs"
        icon="i-lucide-book-open"
        :label="EXTERNAL_DOCS.docs.title"
        class="font-mono"
      />
    </div>
  </header>
</template>
