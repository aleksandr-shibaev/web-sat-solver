<script setup>
import { useDraftSolver } from '../useDraftSolver.js'
import {
  parseBinPackingItems,
  generateBinPackingCode,
  decodeBinPackingSolution
} from './binPackingCodec.js'

const emit = defineEmits(['copy-code'])

const ITEM_COLORS = [
  { bg: '#dbeafe', border: '#2563eb', text: '#1e3a8a' },
  { bg: '#dcfce7', border: '#16a34a', text: '#14532d' },
  { bg: '#fef3c7', border: '#d97706', text: '#78350f' },
  { bg: '#f3e8ff', border: '#9333ea', text: '#581c87' },
  { bg: '#ffe4e6', border: '#e11d48', text: '#881337' },
  { bg: '#e0f2fe', border: '#0284c7', text: '#0c4a6e' },
  { bg: '#fae8ff', border: '#c026d3', text: '#701a75' },
  { bg: '#ffedd5', border: '#ea580c', text: '#7c2d12' }
]

const PRESETS = [
  {
    label: 'Cloud Pod Allocation (16 GB RAM nodes, optimal = 3 servers)',
    capacity: '16',
    itemsText: [
      'Service-1: 4',
      'Service-2: 3',
      'Service-3: 8',
      'Service-4: 5',
      'Service-5: 7',
      'Service-6: 2',
      'Service-7: 6',
      'Service-8: 4'
    ].join('\n')
  },
  {
    label: 'Classic 1D Bin Packing (Capacity = 10, optimal = 4 bins)',
    capacity: '10',
    itemsText: '[4, 8, 5, 1, 7, 6, 1, 4, 2, 2]'
  },
  {
    label: 'Pipe Cutting Stock (600 cm stock bars, optimal = 3 bars)',
    capacity: '600',
    itemsText: [
      'Beam-A: 250',
      'Beam-B: 210',
      'Beam-C: 190',
      'Brace-1: 180',
      'Brace-2: 170',
      'Brace-3: 150',
      'Strut-1: 140',
      'Strut-2: 120',
      'Strut-3: 110'
    ].join('\n')
  }
]

const capacityInput = ref(PRESETS[0].capacity)
const itemsInput = ref(PRESETS[0].itemsText)
const validationError = ref('')

let lastCapacitySnapshot = 16
let lastItemsSnapshot = []

const parsedPreview = computed(() => parseBinPackingItems(itemsInput.value))

const totalItemsSize = computed(() =>
  parsedPreview.value.items.reduce((sum, it) => sum + it.size, 0)
)

const {
  isCalculating,
  progressMsg,
  solution: solutionResult,
  status: solveStatus,
  stats: solveStats,
  clearResult,
  runGeneratedCode,
  stop
} = useDraftSolver({
  emit,
  unsatMessage: 'UNSAT — Items cannot fit into the given bin capacity.',
  onDecode: (inputVarsResults) =>
    decodeBinPackingSolution(lastCapacitySnapshot, lastItemsSnapshot, inputVarsResults)
})

function getItemColor(idx) {
  return ITEM_COLORS[idx % ITEM_COLORS.length]
}

function clearState() {
  validationError.value = ''
  clearResult()
}

function applyPreset(preset) {
  capacityInput.value = preset.capacity
  itemsInput.value = preset.itemsText
  clearState()
}

function handleSolvePacking() {
  clearState()

  const trimmedCap = String(capacityInput.value ?? '').trim()
  if (!/^\d+$/.test(trimmedCap) || Number(trimmedCap) <= 0) {
    validationError.value = 'Bin capacity must be a positive integer.'
    return
  }

  const cap = Number(trimmedCap)
  const { items, error } = parseBinPackingItems(itemsInput.value)
  if (error) {
    validationError.value = error
    return
  }

  if (items.length > 14) {
    validationError.value = 'Please use at most 14 items to keep SAT bin-packing fast.'
    return
  }

  const oversized = items.find((it) => it.size > cap)
  if (oversized) {
    validationError.value = `"${oversized.name}" (size ${oversized.size}) exceeds bin capacity (${cap}).`
    return
  }

  lastCapacitySnapshot = cap
  lastItemsSnapshot = items

  runGeneratedCode(generateBinPackingCode(cap, items))
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="text-sm text-toned leading-relaxed">
      Pack items or cloud containers of varying sizes into the
      <strong class="text-highlighted">minimum number of bins/servers</strong> of fixed capacity.
    </p>
    
    <div class="flex flex-col items-start gap-1.5">
      <span class="font-mono text-xs font-bold text-muted">Presets:</span>
      <div class="flex flex-wrap gap-1.5">
        <UButton
          v-for="preset in PRESETS"
          :key="preset.label"
          color="neutral"
          variant="outline"
          size="xs"
          :label="preset.label"
          :disabled="isCalculating"
          class="font-mono"
          @click="applyPreset(preset)"
        />
      </div>
    </div>
    
    <div class="border border-default rounded-md bg-default overflow-hidden">
      <div
        class="px-3.5 py-2 bg-muted/60 border-b border-default flex flex-wrap items-center justify-between gap-3"
      >
        <div class="flex flex-wrap items-center gap-3.5">
          <label class="flex items-center gap-2 font-mono text-xs font-bold text-highlighted">
            <span>Bin / Server Capacity:</span>
            <UInput
              v-model="capacityInput"
              type="text"
              inputmode="numeric"
              size="xs"
              :disabled="isCalculating"
              class="w-20 font-mono"
            />
          </label>

          <div class="flex items-center gap-2 font-mono text-xs text-toned">
            <span
              ><strong class="text-highlighted">{{ parsedPreview.items.length }}</strong>
              items</span
            >
            <span class="text-muted">·</span>
            <span
              >Total size: <strong class="text-highlighted">{{ totalItemsSize }}</strong></span
            >
          </div>
        </div>

        <UButton
          v-if="isCalculating"
          color="error"
          variant="solid"
          size="sm"
          icon="i-lucide-square"
          label="Stop Solving"
          @click="stop"
        />
        <UButton
          v-else
          color="primary"
          variant="solid"
          size="sm"
          icon="i-lucide-play"
          label="Minimize Bins"
          @click="handleSolvePacking"
        />
      </div>

      <div class="flex flex-col">
        <div
          class="px-3.5 py-1.5 bg-muted/30 border-b border-default flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold text-toned"
        >
          <span>Items List</span>
          <span class="font-normal text-muted">
            Format: "ServiceName: 4" per line, or "[4, 8, 5, 1]"
          </span>
        </div>
        <textarea
          v-model="itemsInput"
          class="w-full p-3.5 font-mono text-sm leading-relaxed text-default bg-default resize-y border-none outline-none"
          rows="6"
          placeholder="API-Gateway: 4&#10;Auth-Service: 3&#10;Postgres: 8"
          :disabled="isCalculating"
          spellcheck="false"
        />
      </div>
    </div>
    
    <UAlert
      v-if="validationError"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      :ui="{ description: 'font-mono text-xs' }"
      :description="validationError"
    />

    <UAlert
      v-if="isCalculating"
      color="neutral"
      variant="subtle"
      icon="i-lucide-loader-circle"
      :ui="{ icon: 'animate-spin', description: 'font-mono text-xs' }"
      :description="progressMsg || 'Searching for minimum number of bins...'"
    />

    <UAlert
      v-else-if="solveStatus && solveStatus !== 'SAT'"
      color="error"
      variant="soft"
      icon="i-lucide-x-circle"
      :ui="{ description: 'font-mono text-xs' }"
      :description="solveStatus"
    />
    
    <UAlert
      v-if="solutionResult"
      color="primary"
      variant="subtle"
      :ui="{ description: 'space-y-2.5' }"
    >
      <template #title>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex flex-wrap items-center gap-2 font-mono text-xs sm:text-sm">
            <UBadge color="primary" variant="solid" size="xs" label="OPTIMAL" />
            <span class="text-highlighted">
              Minimum Bins Used: <strong>{{ solutionResult.binsCount }}</strong>
            </span>
            <span class="text-xs text-toned">
              (avg utilization: <strong>{{ solutionResult.totalUtilizationPct }}%</strong>)
            </span>
          </div>

          <UBadge
            v-if="solveStats"
            color="neutral"
            variant="outline"
            size="xs"
            class="font-mono"
            :label="`${solveStats.duration} ms · ${solveStats.vars} vars · ${solveStats.clauses} clauses`"
          />
        </div>
      </template>

      <template #description>
        <div class="flex flex-col gap-2.5">
          <div
            v-for="bin in solutionResult.bins"
            :key="bin.binIndex"
            class="flex flex-col gap-1 p-2.5 bg-default border border-slate-300 rounded"
          >
            <div class="flex items-center justify-between font-mono text-xs">
              <span class="font-bold text-highlighted">Bin #{{ bin.binIndex }}</span>
              <span class="text-toned">
                {{ bin.usedLoad }} / {{ solutionResult.capacity }} ({{ bin.utilizationPct }}%)
              </span>
            </div>

            <div class="flex w-full h-7.5 bg-slate-100 border border-slate-300 overflow-hidden">
              <div
                v-for="it in bin.items"
                :key="it.id"
                class="flex items-center justify-center gap-1 px-1.5 border-r-[1.5px] last:border-r-0 font-mono text-xs font-bold overflow-hidden whitespace-nowrap"
                :title="`${it.name}: ${it.size}`"
                :style="{
                  width: `${(it.size / solutionResult.capacity) * 100}%`,
                  backgroundColor: getItemColor(it.itemIndex).bg,
                  borderColor: getItemColor(it.itemIndex).border,
                  color: getItemColor(it.itemIndex).text
                }"
              >
                <span>{{ it.name }}</span>
                <span class="font-medium opacity-85">({{ it.size }})</span>
              </div>

              <div
                v-if="bin.freeSpace > 0"
                class="flex items-center justify-center font-mono text-[11px] text-muted overflow-hidden whitespace-nowrap"
                :style="{ width: `${(bin.freeSpace / solutionResult.capacity) * 100}%` }"
                :title="`Free space: ${bin.freeSpace}`"
              >
                free: {{ bin.freeSpace }}
              </div>
            </div>
          </div>
        </div>
      </template>
    </UAlert>
  </div>
</template>
