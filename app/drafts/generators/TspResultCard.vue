<script setup>
const props = defineProps({
  solution: {
    type: Object,
    required: true
  },
  stats: {
    type: Object,
    default: null
  },
  isOutdated: {
    type: Boolean,
    default: false
  },
  liveCost: {
    type: String,
    default: null
  },
  liveSteps: {
    type: Array,
    default: null
  },
  showSteps: {
    type: Boolean,
    default: true
  }
})

const displayCost = computed(() =>
  props.isOutdated && props.liveCost !== null ? props.liveCost : props.solution.minCost
)

const displaySteps = computed(() =>
  props.isOutdated && props.liveSteps ? props.liveSteps : props.solution.steps
)
</script>

<template>
  <UAlert
    :color="isOutdated ? 'warning' : 'primary'"
    variant="subtle"
    :ui="{ description: 'space-y-2.5' }"
  >
    <template #title>
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2 font-mono text-xs sm:text-sm">
          <UBadge
            :color="isOutdated ? 'warning' : 'primary'"
            variant="solid"
            size="xs"
            :label="isOutdated ? 'OUTDATED' : 'OPTIMAL'"
          />
          <span class="text-highlighted">
            {{ isOutdated ? 'Previous Tour Cost:' : 'Min Tour Cost:' }}
            <strong>{{ displayCost }}</strong>
          </span>
          <span v-if="isOutdated" class="text-xs text-warning">
            (graph modified — click Find Shortest Tour to re-optimize)
          </span>
        </div>

        <UBadge
          v-if="stats && !isOutdated"
          color="neutral"
          variant="outline"
          size="xs"
          class="font-mono"
          :label="`${stats.duration} ms · ${stats.vars} vars · ${stats.clauses} clauses`"
        />
      </div>
    </template>

    <template #description>
      <div
        class="px-2.5 py-1.5 font-mono text-xs sm:text-sm text-highlighted bg-default border border-slate-300 rounded"
      >
        <strong>Tour:</strong> <code>{{ solution.path.join(' → ') }}</code>
      </div>

      <div v-if="showSteps" class="flex flex-col gap-1">
        <div
          v-for="(step, idx) in displaySteps"
          :key="`${step.from}-${step.to}-${idx}`"
          class="flex items-center justify-between gap-2.5 px-2.5 py-1 font-mono text-xs text-highlighted bg-default border border-slate-200 rounded"
        >
          <span class="text-muted min-w-6">{{ idx + 1 }}.</span>
          <span class="flex-1">
            <strong>{{ step.from }}</strong> → <strong>{{ step.to }}</strong>
          </span>
          <span class="text-toned">
            weight: <strong class="text-primary">{{ step.weight }}</strong>
          </span>
        </div>
      </div>

      <div class="pt-1.5 border-t border-slate-200 font-mono text-xs text-toned">
        <strong>Sum:</strong>
        {{ displayCost }} =
        {{ displaySteps.map((s) => s.weight).join(' + ') }}
      </div>
    </template>
  </UAlert>
</template>
