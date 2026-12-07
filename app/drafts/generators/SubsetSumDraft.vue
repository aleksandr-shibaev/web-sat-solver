<script setup>
import { useDraftSolver } from '../useDraftSolver.js'
import {
  parseNumbersList,
  generateSubsetSumCode,
  decodeSubsetSumSolution
} from './subsetSumCodec.js'

const emit = defineEmits(['copy-code'])

const PRESETS = [
  {
    label: 'Positive Set (target = 9)',
    target: '9',
    numbersText: '[3, 34, 4, 12, 5, 2]'
  },
  {
    label: 'With Negatives (target = 0)',
    target: '0',
    numbersText: '[-7, -3, -2, 5, 8]'
  },
  {
    label: '10 elements (target = 100)',
    target: '100',
    numbersText: '[15, 22, 14, 26, 32, 9, 16, 8, 41, 19]'
  }
]

const targetSumInput = ref(PRESETS[0].target)
const numbersInput = ref(PRESETS[0].numbersText)
const validationError = ref('')

let lastNumbersSnapshot = []
let lastTargetSnapshot = '0'

const parsedPreviewNumbers = computed(() => parseNumbersList(numbersInput.value) || [])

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
  onDecode: (inputVarsResults) => {
    const decoded = decodeSubsetSumSolution(lastNumbersSnapshot, inputVarsResults)
    if (!decoded) return null
    return {
      target: lastTargetSnapshot,
      pickedItems: decoded.pickedItems,
      bitVector: decoded.bitVector
    }
  }
})

const displayStatus = computed(() => {
  if (solveStatus.value === 'UNSAT — No valid solution exists.') {
    return `UNSAT — No subset sums to ${lastTargetSnapshot}.`
  }
  return solveStatus.value
})

function clearState() {
  validationError.value = ''
  clearResult()
}

function applyPreset(preset) {
  targetSumInput.value = preset.target
  numbersInput.value = preset.numbersText
  clearState()
}

function handleSolveSubsetSum() {
  clearState()

  const trimmedTarget = String(targetSumInput.value ?? '').trim()
  if (!/^-?\d+$/.test(trimmedTarget)) {
    validationError.value = 'Target sum must be a valid integer.'
    return
  }

  const parsedNums = parseNumbersList(numbersInput.value)
  if (!parsedNums || parsedNums.length === 0) {
    validationError.value = 'Enter at least one integer in the set.'
    return
  }

  const targetBig = BigInt(trimmedTarget)
  lastNumbersSnapshot = parsedNums
  lastTargetSnapshot = targetBig.toString()

  runGeneratedCode(generateSubsetSumCode(targetBig, parsedNums))
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="text-sm text-toned leading-relaxed">
      Find a subset of integers whose sum equals
      <strong class="text-highlighted">Target Sum</strong>. Supports both positive and negative
      numbers.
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
      <div class="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <label class="flex items-center gap-2.5 font-mono text-xs font-bold text-highlighted">
          <span>Target Sum (S)</span>
          <UInput
            v-model="targetSumInput"
            type="text"
            inputmode="numeric"
            size="sm"
            :disabled="isCalculating"
            class="w-28 font-mono"
          />
        </label>

        <div class="flex flex-wrap items-center gap-2">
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
            label="Find Subset"
            @click="handleSolveSubsetSum"
          />
        </div>
      </div>

      <div class="flex flex-col border-t border-default">
        <div
          class="px-3.5 py-1.5 bg-muted/50 border-b border-default flex flex-wrap items-center justify-between gap-2 font-mono text-xs font-bold text-toned"
        >
          <span>Numbers Set ({{ parsedPreviewNumbers.length }} elements)</span>
          <span class="font-normal text-muted">
            Format: [3, -7, 12, 5] or space/comma separated
          </span>
        </div>
        <textarea
          v-model="numbersInput"
          class="w-full p-3.5 font-mono text-sm leading-relaxed text-default bg-default resize-y border-none outline-none"
          rows="3"
          placeholder="[3, 34, 4, 12, 5, 2]"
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
      :description="progressMsg || 'Compiling Subset Sum to 3-CNF and solving...'"
    />

    <UAlert
      v-else-if="displayStatus && displayStatus !== 'SAT'"
      color="error"
      variant="soft"
      icon="i-lucide-x-circle"
      :ui="{ description: 'font-mono text-xs' }"
      :description="displayStatus"
    />
    
    <UAlert
      v-if="solutionResult"
      color="primary"
      variant="subtle"
      :ui="{ description: 'space-y-2' }"
    >
      <template #title>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 font-mono text-xs sm:text-sm">
            <UBadge color="primary" variant="solid" size="xs" label="SAT" />
            <span class="text-highlighted">
              Subset found ({{ solutionResult.pickedItems.length }} elements)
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
        <div class="flex flex-col gap-1">
          <div
            v-for="item in solutionResult.pickedItems"
            :key="item.varName"
            class="flex items-center gap-2.5 px-2.5 py-1 font-mono text-xs text-highlighted bg-default border border-slate-300 rounded"
          >
            <code class="text-primary font-bold">{{ item.varName }}</code>
            <span class="font-bold">{{ item.value }}</span>
          </div>
        </div>

        <div class="pt-1.5 border-t border-slate-200 font-mono text-xs text-toned space-y-1">
          <div>
            <strong>Sum:</strong>
            {{ solutionResult.target }} =
            {{
              solutionResult.pickedItems.length > 0
                ? solutionResult.pickedItems.map((it) => it.value).join(' + ')
                : '0 (empty subset)'
            }}
          </div>
          <div>
            <strong>X vector:</strong> <code>{{ solutionResult.bitVector }}</code>
          </div>
        </div>
      </template>
    </UAlert>
  </div>
</template>
