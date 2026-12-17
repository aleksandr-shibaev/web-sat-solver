<script setup>
import { useDraftSolver } from '../useDraftSolver.js'
import {
  parseSubsetSumDimacs,
  generateSubsetSumCode,
  decodeSubsetSumSolution
} from './subsetSumCodec.js'

const emit = defineEmits(['copy-code'])

const UNSAT_MESSAGE = 'UNSAT — No valid solution exists.'

const PRESETS = [
  {
    label: 'Positive Set (N = 6, target = 9)',
    dimacsText: ['p subset 6 9', '3 34 4 12 5 2'].join('\n')
  },
  {
    label: 'With Negatives (N = 5, target = 3)',
    dimacsText: ['p subset 5 3', '-7 -3 -2 5 8'].join('\n')
  },
  {
    label: '12 Elements (N = 12, target = 142)',
    dimacsText: ['p subset 12 142', '15 22 14 26 32 9', '16 8 41 19 27 11'].join('\n')
  }
]

const dimacsInput = ref(PRESETS[0].dimacsText)
const validationError = ref('')
const copiedDimacs = ref(false)

let lastNumbersSnapshot = []
let lastTargetSnapshot = '0'

const parsedPreview = computed(() => parseSubsetSumDimacs(dimacsInput.value))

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
  unsatMessage: UNSAT_MESSAGE,
  onDecode: (inputVarsResults) => {
    const decoded = decodeSubsetSumSolution(lastNumbersSnapshot, inputVarsResults)
    if (!decoded) return null
    return {
      target: lastTargetSnapshot,
      allItems: decoded.allItems,
      pickedItems: decoded.pickedItems,
      bitVector: decoded.bitVector,
      dimacsOutput: decoded.dimacsOutput
    }
  }
})

const isUnsat = computed(() => !isCalculating.value && solveStatus.value === UNSAT_MESSAGE)

const solverError = computed(() => {
  if (isCalculating.value || !solveStatus.value) return ''
  if (solveStatus.value === 'SAT' || solveStatus.value === UNSAT_MESSAGE) return ''
  return solveStatus.value
})

function clearState() {
  validationError.value = ''
  copiedDimacs.value = false
  clearResult()
}

function applyPreset(preset) {
  dimacsInput.value = preset.dimacsText
  clearState()
}

async function copyDimacsOutput(text) {
  try {
    await navigator.clipboard.writeText(text)
    copiedDimacs.value = true
    setTimeout(() => {
      copiedDimacs.value = false
    }, 1500)
  } catch {
    // Ignore clipboard errors in restricted contexts
  }
}

function handleSolveSubsetSum() {
  clearState()

  const { target, numbers, error } = parseSubsetSumDimacs(dimacsInput.value)
  if (error) {
    validationError.value = error
    return
  }

  lastNumbersSnapshot = numbers
  lastTargetSnapshot = target.toString()

  runGeneratedCode(generateSubsetSumCode(target, numbers))
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="text-sm text-toned leading-relaxed">
      Find a subset of integers whose sum equals TARGET. Format:
      <code>p subset &lt;N&gt; &lt;TARGET&gt;</code> followed by <code>N</code> integers,
      <code>c</code> for comments. Supports both positive and negative numbers.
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
        class="px-3.5 py-2 bg-muted/60 border-b border-default flex flex-wrap items-center justify-between gap-2"
      >
        <div class="flex flex-wrap items-center gap-2 font-mono text-xs text-toned">
          <template v-if="!parsedPreview.error">
            <span
              >N = <strong class="text-highlighted">{{ parsedPreview.count }}</strong></span
            >
            <span class="text-muted">·</span>
            <span
              >Target =
              <strong class="text-highlighted">{{ parsedPreview.target.toString() }}</strong></span
            >
          </template>
          <span v-else class="text-muted">
            Format: <code>p subset &lt;N&gt; &lt;TARGET&gt;</code>
          </span>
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
          label="Find Subset"
          @click="handleSolveSubsetSum"
        />
      </div>

      <textarea
        v-model="dimacsInput"
        class="w-full p-3.5 font-mono text-sm leading-relaxed text-default bg-default resize-y border-none outline-none"
        rows="6"
        placeholder="c Comment line&#10;p subset 6 9&#10;3 34 4 12 5 2"
        :disabled="isCalculating"
        spellcheck="false"
      />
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
      :description="progressMsg || 'Compiling Subset Sum to CNF and solving...'"
    />

    <!-- Solver / Compilation Error -->
    <UAlert
      v-else-if="solverError"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      title="Solver Error"
      :ui="{ description: 'font-mono text-xs whitespace-pre-wrap' }"
      :description="solverError"
    />

    <!-- Standard DIMACS UNSAT output -->
    <UAlert
      v-else-if="isUnsat"
      color="error"
      variant="soft"
      icon="i-lucide-x-circle"
      :ui="{ description: 'space-y-1.5' }"
    >
      <template #title>
        <span class="font-mono text-xs sm:text-sm font-bold">
          UNSAT — No subset sums to {{ lastTargetSnapshot }}
        </span>
      </template>
      <template #description>
        <pre
          class="p-2.5 rounded bg-default border border-default font-mono text-xs text-highlighted overflow-x-auto"
        >
s UNSATISFIABLE</pre>
      </template>
    </UAlert>
    <!-- Solution: 1) Standard DIMACS output, 2) Visual highlighted breakdown -->
    <UAlert
      v-if="solutionResult"
      color="primary"
      variant="subtle"
      :ui="{ description: 'space-y-3' }"
    >
      <template #title>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 font-mono text-xs sm:text-sm">
            <UBadge color="primary" variant="solid" size="xs" label="SAT" />
            <span class="text-highlighted">
              Subset found ({{ solutionResult.pickedItems.length }} of
              {{ solutionResult.allItems.length }} elements)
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
        <!-- 1. Standard DIMACS Output -->
        <div class="space-y-1">
          <div class="flex items-center justify-between font-mono text-xs text-toned">
            <span class="font-bold">Output:</span>
            <UButton
              color="neutral"
              variant="ghost"
              size="xs"
              :icon="copiedDimacs ? 'i-lucide-check' : 'i-lucide-copy'"
              :label="copiedDimacs ? 'Copied' : 'Copy'"
              class="font-mono"
              @click="copyDimacsOutput(solutionResult.dimacsOutput)"
            />
          </div>
          <pre
            class="p-2.5 rounded bg-default border border-slate-300 font-mono text-xs text-highlighted overflow-x-auto leading-relaxed"
            >{{ solutionResult.dimacsOutput }}</pre>
        </div>

        <!-- 2. Visual Highlighted Breakdown -->
        <div class="space-y-2 pt-2 border-t border-slate-200">
          <div class="font-mono text-xs font-bold text-toned">Selected Elements:</div>

          <div class="flex flex-wrap gap-1.5">
            <div
              v-for="item in solutionResult.allItems"
              :key="item.varName"
              :class="[
                'inline-flex items-center gap-1.5 px-2.5 py-1 rounded border font-mono text-xs transition-colors',
                item.picked
                  ? 'bg-blue-50 border-blue-500 text-blue-900 font-bold shadow-2xs'
                  : 'bg-default border-slate-200 text-muted opacity-55'
              ]"
            >
              <span :class="item.picked ? 'text-blue-600' : 'text-muted'">
                {{ item.varName }}:
              </span>
              <span>{{ item.value }}</span>
            </div>
          </div>

          <div class="font-mono text-xs text-highlighted pt-1">
            <strong>Sum check: </strong>
            <code>
              {{ solutionResult.target }} =
              {{
                solutionResult.pickedItems.length > 0
                  ? solutionResult.pickedItems
                      .map((it) => (it.value.startsWith('-') ? `(${it.value})` : it.value))
                      .join(' + ')
                  : '0 (empty subset)'
              }}
            </code>
          </div>
        </div>
      </template>
    </UAlert>
  </div>
</template>
