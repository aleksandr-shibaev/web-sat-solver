<script setup>
import { useDraftSolver } from '../useDraftSolver.js'
import TspResultCard from './TspResultCard.vue'
import {
  parseDistanceMatrix,
  generateTspEdgesCode,
  decodeTspEdgesSolution
} from './tspEdgesCodec.js'

const emit = defineEmits(['copy-code'])

const PRESETS = [
  {
    label: '4×4 Symmetric Matrix (optimal = 80)',
    matrixText: ['0  10 15 20', '10 0  35 25', '15 35 0  30', '20 25 30 0'].join('\n')
  },
  {
    label: '4×4 Asymmetric TSP — Textbook Example (optimal = 35)',
    matrixText: ['0  10 15 20', '5  0  9  10', '6  13 0  12', '8  8  9  0'].join('\n')
  },
  {
    label: '5×5 Sparse Asymmetric Matrix with "_" (optimal = 19)',
    matrixText: ['0 3 _ 8 _', '_ 0 4 2 7', '6 _ 0 _ 3', '5 _ 9 0 4', '2 6 _ _ 0'].join('\n')
  }
]

const matrixInput = ref(PRESETS[0].matrixText)
const validationError = ref('')

let lastVerticesSnapshot = []
let lastWeightsSnapshot = {}

const parsedPreview = computed(() => parseDistanceMatrix(matrixInput.value))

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
  unsatMessage: 'UNSAT — No Hamiltonian cycle exists in this distance matrix.',
  onDecode: (inputVarsResults) =>
    decodeTspEdgesSolution(lastVerticesSnapshot, lastWeightsSnapshot, inputVarsResults)
})

function clearState() {
  validationError.value = ''
  clearResult()
}

function applyPreset(preset) {
  matrixInput.value = preset.matrixText
  clearState()
}

function handleSolveTsp() {
  clearState()

  const { edges, error } = parseDistanceMatrix(matrixInput.value)
  if (error) {
    validationError.value = error
    return
  }

  try {
    const generated = generateTspEdgesCode(edges)
    lastVerticesSnapshot = generated.vertices
    lastWeightsSnapshot = generated.edgeWeights

    runGeneratedCode(generated.code)
  } catch (err) {
    validationError.value = err.message
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="text-sm text-toned leading-relaxed">
      <strong class="text-highlighted">Note:</strong> Pure SAT solvers are a poor choice for solving
      the Traveling Salesman Problem — specialized graph algorithms, dynamic programming, or MILP
      approaches handle it much better. This demo is purely an educational example showing how TSP,
      Hamiltonian cycle constraints, and cost minimization can be expressed in Proto Equation
      Language and compiled into CNF-SAT.
    </p>

    <p class="text-sm text-toned leading-relaxed">
      Find the shortest Hamiltonian tour from a symmetric or asymmetric
      <strong class="text-highlighted">N×N distance matrix</strong> (use <code>_</code> or
      <code>0</code> off-diagonal for missing arcs).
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
        <div class="flex items-center gap-2 font-mono text-xs text-toned">
          <span
            ><strong class="text-highlighted"
              >{{ parsedPreview.size }}×{{ parsedPreview.size }}</strong
            >
            matrix</span
          >
          <span class="text-muted">·</span>
          <span
            ><strong class="text-highlighted">{{ parsedPreview.edges.length }}</strong> directed
            arcs</span
          >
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
          label="Find Shortest Tour"
          @click="handleSolveTsp"
        />
      </div>

      <textarea
        v-model="matrixInput"
        class="w-full p-3.5 font-mono text-sm leading-relaxed text-default bg-default resize-y border-none outline-none"
        rows="7"
        placeholder="0  10 15 20&#10;5  0  9  10&#10;6  13 0  12&#10;8  8  9  0"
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
      :description="progressMsg || 'Converting matrix to directed arc constraints and solving...'"
    />

    <UAlert
      v-else-if="solveStatus && solveStatus !== 'SAT'"
      color="error"
      variant="soft"
      icon="i-lucide-x-circle"
      :ui="{ description: 'font-mono text-xs' }"
      :description="solveStatus"
    />

    <TspResultCard v-if="solutionResult" :solution="solutionResult" :stats="solveStats" />
  </div>
</template>
