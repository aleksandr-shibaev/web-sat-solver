<script setup>
import { useDraftSolver } from '../useDraftSolver.js'
import TspResultCard from './TspResultCard.vue'
import {
  parseWeightedEdges,
  generateTspEdgesCode,
  decodeTspEdgesSolution
} from './tspEdgesCodec.js'

const emit = defineEmits(['copy-code'])

const PRESETS = [
  {
    label: '4 Cities (Undirected Complete Graph, optimal = 80)',
    edgesText: ['v1 v2 10', 'v1 v3 15', 'v1 v4 20', 'v2 v3 35', 'v2 v4 25', 'v3 v4 30'].join('\n')
  },
  {
    label: '4 Cities (Asymmetric Directed Arcs, optimal = 35)',
    edgesText: [
      'v1 -> v2 10',
      'v1 -> v3 15',
      'v1 -> v4 20',
      'v2 -> v1 5',
      'v2 -> v3 9',
      'v2 -> v4 10',
      'v3 -> v1 6',
      'v3 -> v2 13',
      'v3 -> v4 12',
      'v4 -> v1 8',
      'v4 -> v2 8',
      'v4 -> v3 9'
    ].join('\n')
  },
  {
    label: '6 Cities (Sparse Undirected Graph, optimal = 23)',
    edgesText: [
      'c1 c2 4',
      'c1 c3 2',
      'c1 c6 7',
      'c2 c3 5',
      'c2 c4 3',
      'c3 c5 4',
      'c4 c5 2',
      'c4 c6 6',
      'c5 c6 4'
    ].join('\n')
  }
]

const edgesInput = ref(PRESETS[0].edgesText)
const validationError = ref('')

let lastVerticesSnapshot = []
let lastWeightsSnapshot = {}

const parsedPreview = computed(() => parseWeightedEdges(edgesInput.value))

const vertexCountPreview = computed(() => {
  const set = new Set()
  for (const e of parsedPreview.value.edges) {
    set.add(e.u)
    set.add(e.v)
  }
  return set.size
})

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
  unsatMessage: 'UNSAT — No Hamiltonian cycle exists in this graph.',
  onDecode: (inputVarsResults) =>
    decodeTspEdgesSolution(lastVerticesSnapshot, lastWeightsSnapshot, inputVarsResults)
})

function clearState() {
  validationError.value = ''
  clearResult()
}

function applyPreset(preset) {
  edgesInput.value = preset.edgesText
  clearState()
}

function handleSolveTsp() {
  clearState()

  const { edges, error } = parseWeightedEdges(edgesInput.value)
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
      Find the shortest Hamiltonian cycle using undirected edges (<code>v1 v2 w</code>) or directed
      asymmetric arcs (<code>v1 -> v2 w</code>).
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
          <span
            ><strong class="text-highlighted">{{ vertexCountPreview }}</strong> vertices</span
          >
          <span class="text-muted">·</span>
          <span
            ><strong class="text-highlighted">{{ parsedPreview.edges.length }}</strong> directed
            arcs</span
          >
          <span class="text-muted">(<code>v1 v2 w</code> or <code>v1 -> v2 w</code>)</span>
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
        v-model="edgesInput"
        class="w-full p-3.5 font-mono text-sm leading-relaxed text-default bg-default resize-y border-none outline-none"
        rows="9"
        placeholder="v1 v2 10&#10;v1 -> v3 15&#10;v3 -> v1 6"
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
      :description="progressMsg || 'Running binary search over Hamiltonian cycles...'"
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
