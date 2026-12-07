<script setup>
import { useDraftSolver } from '../useDraftSolver.js'
import {
  createKnapsackItem,
  itemsToFormattedText,
  parseRawTextToItems,
  generateKnapsackCode,
  decodeKnapsackSolution
} from './knapsackCodec.js'

const emit = defineEmits(['copy-code'])

const DEFAULT_CAPACITY = 15
const MAX_RANDOM_WEIGHT = 15
const MAX_RANDOM_VALUE = 30

function createDefaultItems() {
  const weights = [4, 3, 7, 2, 5, 6]
  const values = [10, 7, 14, 4, 11, 12]

  return weights.map((weight, idx) => createKnapsackItem(weight, values[idx]))
}

const inputMode = ref('table')
const capacity = ref(DEFAULT_CAPACITY)
const items = ref(createDefaultItems())
const rawTextInput = ref(itemsToFormattedText(items.value))
const textParseError = ref('')

const selectedIds = ref(new Set())
let lastItemsSnapshot = []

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
  unsatMessage: 'UNSAT — No valid combination fits within the capacity.',
  onDecode: (inputVarsResults) => {
    const decoded = decodeKnapsackSolution(lastItemsSnapshot, inputVarsResults)
    if (!decoded) return null
    selectedIds.value = new Set(decoded.pickedItems.map((it) => it.id))
    return decoded
  }
})

const totalAvailableWeight = computed(() =>
  items.value.reduce((sum, item) => sum + (Number(item.weight) || 0), 0)
)

const totalAvailableValue = computed(() =>
  items.value.reduce((sum, item) => sum + (Number(item.value) || 0), 0)
)

function clearResultState() {
  selectedIds.value = new Set()
  textParseError.value = ''
  clearResult()
}

function switchInputMode(nextMode) {
  if (inputMode.value === nextMode) return
  textParseError.value = ''

  if (nextMode === 'text') {
    rawTextInput.value = itemsToFormattedText(items.value)
    inputMode.value = 'text'
    return
  }

  const parsed = parseRawTextToItems(rawTextInput.value)
  if (!parsed) {
    textParseError.value =
      'Expected array of objects like [{w: 3, v: 53, name: "item-123456"}, {w: 7, v: 41}].'
    return
  }

  items.value = parsed
  clearResultState()
  inputMode.value = 'table'
}

function addItem() {
  items.value.push(
    createKnapsackItem(
      Math.floor(Math.random() * MAX_RANDOM_WEIGHT) + 1,
      Math.floor(Math.random() * MAX_RANDOM_VALUE) + 1
    )
  )
  if (inputMode.value === 'text') {
    rawTextInput.value = itemsToFormattedText(items.value)
  }
  clearResultState()
}

function removeItem(id) {
  items.value = items.value.filter((item) => item.id !== id)
  clearResultState()
}

function handleSolveKnapsack() {
  clearResultState()

  if (inputMode.value === 'text') {
    const parsed = parseRawTextToItems(rawTextInput.value)
    if (!parsed) {
      textParseError.value =
        'Invalid format: expected [{w: 3, v: 53, name: "item-123456"}, {w: 7, v: 41}].'
      return
    }
    items.value = parsed
  } else {
    rawTextInput.value = itemsToFormattedText(items.value)
  }

  if (items.value.length === 0) return

  const capNum = Math.max(0, Math.floor(Number(capacity.value) || 0))
  capacity.value = capNum

  lastItemsSnapshot = items.value.map((item) => ({ ...item }))
  runGeneratedCode(generateKnapsackCode(capNum, lastItemsSnapshot))
}
</script>

<template>
  <div class="flex flex-col gap-3">
    
    <div class="border border-default rounded-md bg-default overflow-hidden">
      <div class="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3.5">
          <UFieldGroup size="xs">
            <UButton
              :color="inputMode === 'table' ? 'primary' : 'neutral'"
              :variant="inputMode === 'table' ? 'solid' : 'outline'"
              label="Table"
              :disabled="isCalculating"
              class="font-mono"
              @click="switchInputMode('table')"
            />
            <UButton
              :color="inputMode === 'text' ? 'primary' : 'neutral'"
              :variant="inputMode === 'text' ? 'solid' : 'outline'"
              label="Text / Array"
              :disabled="isCalculating"
              class="font-mono"
              @click="switchInputMode('text')"
            />
          </UFieldGroup>

          <label class="flex items-center gap-2 font-mono text-xs font-bold text-highlighted">
            <span class="whitespace-nowrap">Max Capacity</span>
            <UInput
              v-model.number="capacity"
              type="text"
              inputmode="numeric"
              size="xs"
              :disabled="isCalculating"
              class="w-20 font-mono"
            />
          </label>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <UButton
            color="neutral"
            variant="outline"
            size="xs"
            icon="i-lucide-plus"
            label="Add random item"
            :disabled="isCalculating"
            class="font-mono"
            @click="addItem"
          />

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
            label="Maximize Value"
            :disabled="inputMode === 'table' && items.length === 0"
            @click="handleSolveKnapsack"
          />
        </div>
      </div>

      <div
        class="px-3.5 py-1.5 bg-muted/50 border-t border-default flex flex-wrap items-center gap-2 font-mono text-xs text-toned"
      >
        <span
          ><strong class="text-highlighted">{{ items.length }}</strong> items</span
        >
        <span class="text-muted">·</span>
        <span
          >Weight sum: <strong class="text-highlighted">{{ totalAvailableWeight }}</strong></span
        >
        <span class="text-muted">·</span>
        <span
          >Value sum: <strong class="text-highlighted">{{ totalAvailableValue }}</strong></span
        >
      </div>
    </div>

    
    <UAlert
      v-if="textParseError"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      :ui="{ description: 'font-mono text-xs' }"
      :description="textParseError"
    />

    <UAlert
      v-if="isCalculating"
      color="neutral"
      variant="subtle"
      icon="i-lucide-loader-circle"
      :ui="{ icon: 'animate-spin', description: 'font-mono text-xs' }"
      :description="progressMsg || 'Running binary search over 3-SAT...'"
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
              Max Value: <strong>{{ solutionResult.maxValue }}</strong>
            </span>
            <span class="text-xs text-toned">
              (Weight: <strong>{{ solutionResult.totalWeight }}</strong> / {{ capacity }})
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
        <div v-if="solutionResult.pickedItems.length > 0" class="space-y-2">
          <div class="flex flex-col gap-1">
            <div
              v-for="picked in solutionResult.pickedItems"
              :key="picked.id"
              class="flex flex-wrap items-center gap-2 px-2.5 py-1 font-mono text-xs text-highlighted bg-default border border-slate-300 rounded"
            >
              <code class="text-primary font-bold">{{ picked.varName }}</code>
              <span class="font-semibold">{{ picked.name }}</span>
              <span class="text-toned"
                >— weight: <strong>{{ picked.weight }}</strong>, value:
                <strong>{{ picked.value }}</strong></span
              >
            </div>
          </div>

          <div class="pt-1.5 border-t border-slate-200 font-mono text-xs text-toned space-y-0.5">
            <div>
              <strong>Weight:</strong>
              {{ solutionResult.totalWeight }} =
              {{ solutionResult.pickedItems.map((it) => it.weight).join(' + ') }}
            </div>
            <div>
              <strong>Value:</strong>
              {{ solutionResult.maxValue }} =
              {{ solutionResult.pickedItems.map((it) => it.value).join(' + ') }}
            </div>
          </div>
        </div>

        <div v-else class="font-mono text-xs text-toned">
          No items fit within capacity {{ capacity }} (optimal value = 0).
        </div>
      </template>
    </UAlert>

    <!-- Mode 1: Interactive Table -->
    <div
      v-if="inputMode === 'table'"
      class="border border-default rounded-md bg-default overflow-x-auto"
    >
      <table class="w-full border-collapse font-mono text-xs">
        <thead>
          <tr class="bg-muted/50 border-b border-default text-toned uppercase">
            <th class="w-12 py-2 px-2.5 text-left font-bold">Var</th>
            <th class="min-w-32 py-2 px-2.5 text-left font-bold">Name</th>
            <th class="w-24 py-2 px-2.5 text-left font-bold">Weight</th>
            <th class="w-24 py-2 px-2.5 text-left font-bold">Value</th>
            <th class="w-10 py-2 px-2.5 text-right" />
          </tr>
        </thead>
        <tbody class="divide-y divide-default">
          <tr v-if="items.length === 0">
            <td colspan="5" class="py-4 px-3 text-center text-muted">
              No items in the list. Click <strong>+ Add random item</strong> to add one.
            </td>
          </tr>
          <tr
            v-for="(item, idx) in items"
            :key="item.id"
            :class="selectedIds.has(item.id) ? 'bg-blue-50/80' : ''"
          >
            <td class="py-1.5 px-2.5 text-primary font-bold">
              <code>x{{ idx + 1 }}</code>
            </td>
            <td class="py-1.5 px-2.5">
              <UInput
                v-model="item.name"
                type="text"
                size="xs"
                :placeholder="`Item ${idx + 1}`"
                :disabled="isCalculating"
                class="w-full font-mono"
              />
            </td>
            <td class="py-1.5 px-2.5">
              <UInput
                v-model.number="item.weight"
                type="text"
                inputmode="numeric"
                size="xs"
                :disabled="isCalculating"
                class="w-full font-mono"
              />
            </td>
            <td class="py-1.5 px-2.5">
              <UInput
                v-model.number="item.value"
                type="text"
                inputmode="numeric"
                size="xs"
                :disabled="isCalculating"
                class="w-full font-mono"
              />
            </td>
            <td class="py-1.5 px-2.5 text-right">
              <UButton
                color="error"
                variant="ghost"
                size="xs"
                icon="i-lucide-x"
                aria-label="Remove item"
                :disabled="isCalculating"
                @click="removeItem(item.id)"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Mode 2: Text / Array Input -->
    <div v-else class="border border-default rounded-md bg-default overflow-hidden">
      <div class="px-3 py-1.5 font-mono text-xs text-toned bg-muted/50 border-b border-default">
        Format: <code>[{w: 3, v: 53, name: "Item 1"}, {w: 7, v: 41}, ...]</code> (<code>name</code>
        is optional)
      </div>
      <textarea
        v-model="rawTextInput"
        class="w-full min-h-56 p-3.5 font-mono text-sm leading-relaxed text-default bg-default resize-y border-none outline-none"
        placeholder='[&#10;  {w: 3, v: 53, name: "Item 1"},&#10;  {w: 7, v: 41}&#10;]'
        :disabled="isCalculating"
        spellcheck="false"
      />
    </div>
  </div>
</template>
