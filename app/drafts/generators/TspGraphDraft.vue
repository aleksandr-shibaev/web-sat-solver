<script setup>
import { useDraftSolver } from '../useDraftSolver.js'
import { useSvgCanvas } from '../useSvgCanvas.js'
import TspResultCard from './TspResultCard.vue'
import { generateTspEdgesCode, decodeTspEdgesSolution } from './tspEdgesCodec.js'

const emit = defineEmits(['copy-code'])

const SVG_WIDTH = 560
const SVG_HEIGHT = 320
const NODE_RADIUS = 17

const PRESETS = [
  {
    label: '5 Cities (Pentagon)',
    nodes: [
      { id: 'v1', x: 280, y: 48 },
      { id: 'v2', x: 455, y: 145 },
      { id: 'v3', x: 390, y: 272 },
      { id: 'v4', x: 170, y: 272 },
      { id: 'v5', x: 105, y: 145 }
    ]
  },
  {
    label: '6 Cities (Clustered)',
    nodes: [
      { id: 'v1', x: 110, y: 80 },
      { id: 'v2', x: 190, y: 65 },
      { id: 'v3', x: 145, y: 235 },
      { id: 'v4', x: 410, y: 75 },
      { id: 'v5', x: 465, y: 195 },
      { id: 'v6', x: 365, y: 255 }
    ]
  }
]

const initialPreset = PRESETS[0]
const nodes = ref(initialPreset.nodes.map((n) => ({ ...n })))
const validationError = ref('')

let nextNodeCounter = initialPreset.nodes.length + 1
let lastVerticesSnapshot = []
let lastWeightsSnapshot = {}

const {
  isCalculating,
  progressMsg,
  solution: solutionResult,
  status: solveStatus,
  stats: solveStats,
  isOutdated,
  clearResult,
  markOutdated,
  runGeneratedCode,
  stop
} = useDraftSolver({
  emit,
  unsatMessage: 'UNSAT — No Hamiltonian tour found.',
  onDecode: (inputVarsResults) =>
    decodeTspEdgesSolution(lastVerticesSnapshot, lastWeightsSnapshot, inputVarsResults)
})

const {
  svgRef,
  startDrag: startNodeDrag,
  handlePointerMove: handleSvgPointerMove,
  stopDrag: stopNodeDrag,
  handleSvgClick
} = useSvgCanvas({
  width: SVG_WIDTH,
  height: SVG_HEIGHT,
  padding: 24,
  isLocked: () => isCalculating.value,
  onCanvasClick: (pt) => {
    if (nodes.value.length >= 10) {
      validationError.value =
        'Maximum 10 cities on the interactive canvas to keep SAT solving fast.'
      return
    }
    nodes.value.push({
      id: `v${nextNodeCounter++}`,
      x: pt.x,
      y: pt.y
    })
    markGraphModified()
  },
  onNodeMove: (idx, pt) => {
    nodes.value[idx].x = pt.x
    nodes.value[idx].y = pt.y
    markGraphModified()
  }
})

const allEdges = computed(() => {
  const list = []
  const arr = nodes.value
  for (let i = 0; i < arr.length; i++) {
    for (let j = i + 1; j < arr.length; j++) {
      const dx = arr[i].x - arr[j].x
      const dy = arr[i].y - arr[j].y
      const dist = Math.max(1, Math.round(Math.hypot(dx, dy) / 10))
      list.push({
        u: arr[i].id,
        v: arr[j].id,
        x1: arr[i].x,
        y1: arr[i].y,
        x2: arr[j].x,
        y2: arr[j].y,
        mx: (arr[i].x + arr[j].x) / 2,
        my: (arr[i].y + arr[j].y) / 2,
        weight: dist
      })
    }
  }
  return list
})

const tourSegments = computed(() => {
  if (!solutionResult.value) return []
  const nodeMap = Object.fromEntries(nodes.value.map((n) => [n.id, n]))
  const segs = []

  for (const step of solutionResult.value.steps) {
    const a = nodeMap[step.from]
    const b = nodeMap[step.to]
    if (!a || !b) return []

    const dx = b.x - a.x
    const dy = b.y - a.y
    const len = Math.hypot(dx, dy) || 1
    const ux = dx / len
    const uy = dy / len
    const liveWeight = Math.max(1, Math.round(len / 10))

    segs.push({
      key: `${step.from}->${step.to}`,
      from: step.from,
      to: step.to,
      weight: isOutdated.value ? String(liveWeight) : step.weight,
      x1: a.x + ux * (NODE_RADIUS + 2),
      y1: a.y + uy * (NODE_RADIUS + 2),
      x2: b.x - ux * (NODE_RADIUS + 6),
      y2: b.y - uy * (NODE_RADIUS + 6),
      mx: (a.x + b.x) / 2,
      my: (a.y + b.y) / 2
    })
  }
  return segs
})

const currentTourCost = computed(() => {
  if (!solutionResult.value) return '0'
  if (!isOutdated.value) return solutionResult.value.minCost
  return String(tourSegments.value.reduce((sum, seg) => sum + Number(seg.weight), 0))
})

function resetAll() {
  validationError.value = ''
  clearResult()
}

function markGraphModified() {
  validationError.value = ''
  if (solutionResult.value) {
    const existingIds = new Set(nodes.value.map((n) => n.id))
    const stillValid = solutionResult.value.path.every((id) => existingIds.has(id))
    if (!stillValid) {
      clearResult()
    } else {
      markOutdated()
    }
  }
}

function applyPreset(preset) {
  nodes.value = preset.nodes.map((n) => ({ ...n }))
  nextNodeCounter = nodes.value.length + 1
  resetAll()
}

function removeNode(idx) {
  if (isCalculating.value) return
  nodes.value.splice(idx, 1)
  markGraphModified()
}

function handleSolveGraph() {
  resetAll()
  if (nodes.value.length < 3) {
    validationError.value = 'Place at least 3 cities on the canvas.'
    return
  }

  const directedArcs = []
  for (const edge of allEdges.value) {
    const w = BigInt(edge.weight)
    directedArcs.push({ u: edge.u, v: edge.v, weight: w })
    directedArcs.push({ u: edge.v, v: edge.u, weight: w })
  }

  try {
    const generated = generateTspEdgesCode(directedArcs)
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
      <strong class="text-highlighted">Click</strong> empty space to add a city,
      <strong class="text-highlighted">drag</strong> cities to move them (edge weights update
      automatically), or <strong class="text-highlighted">double-click</strong> a city to remove it.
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
            ><strong class="text-highlighted">{{ nodes.length }}</strong> cities</span
          >
          <span class="text-muted">·</span>
          <span
            ><strong class="text-highlighted">{{ allEdges.length }}</strong> undirected edges</span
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
          :disabled="nodes.length < 3"
          @click="handleSolveGraph"
        />
      </div>

      <svg
        ref="svgRef"
        :viewBox="`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`"
        class="interactive-svg"
        @click="handleSvgClick"
        @pointermove="handleSvgPointerMove"
        @pointerup="stopNodeDrag"
        @pointerleave="stopNodeDrag"
      >
        <defs>
          <marker
            id="tsp-arrow"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" :fill="isOutdated ? '#d97706' : '#2563eb'" />
          </marker>
        </defs>

        <!-- All background edges -->
        <g v-if="!solutionResult">
          <template v-for="edge in allEdges" :key="`${edge.u}-${edge.v}`">
            <line
              :x1="edge.x1"
              :y1="edge.y1"
              :x2="edge.x2"
              :y2="edge.y2"
              class="stroke-slate-300 stroke-[1.25]"
            />
            <text
              :x="edge.mx"
              :y="edge.my - 3"
              class="font-mono text-[10px] fill-slate-500 [text-anchor:middle] pointer-events-none"
            >
              {{ edge.weight }}
            </text>
          </template>
        </g>

        <!-- Faint edges + highlighted tour -->
        <g v-else>
          <line
            v-for="edge in allEdges"
            :key="`faint-${edge.u}-${edge.v}`"
            :x1="edge.x1"
            :y1="edge.y1"
            :x2="edge.x2"
            :y2="edge.y2"
            class="stroke-slate-200 stroke-1 [stroke-dasharray:3_3]"
          />

          <template v-for="seg in tourSegments" :key="seg.key">
            <line
              :x1="seg.x1"
              :y1="seg.y1"
              :x2="seg.x2"
              :y2="seg.y2"
              :class="
                isOutdated
                  ? 'stroke-amber-600 stroke-[2.5] [stroke-dasharray:5_3]'
                  : 'stroke-blue-600 stroke-[2.5]'
              "
              marker-end="url(#tsp-arrow)"
            />
            <rect
              :x="seg.mx - 12"
              :y="seg.my - 9"
              width="24"
              height="16"
              rx="3"
              :class="
                isOutdated
                  ? 'fill-amber-50 stroke-amber-300 stroke-1'
                  : 'fill-blue-50 stroke-blue-300 stroke-1'
              "
            />
            <text
              :x="seg.mx"
              :y="seg.my + 3"
              :class="[
                'font-mono text-[10px] font-bold [text-anchor:middle] pointer-events-none',
                isOutdated ? 'fill-amber-800' : 'fill-blue-700'
              ]"
            >
              {{ seg.weight }}
            </text>
          </template>
        </g>

        <!-- City nodes -->
        <g
          v-for="(node, idx) in nodes"
          :key="node.id"
          class="svg-draggable"
          @pointerdown.stop="startNodeDrag(idx)"
          @dblclick.stop="removeNode(idx)"
        >
          <circle
            :cx="node.x"
            :cy="node.y"
            :r="NODE_RADIUS"
            :class="
              idx === 0
                ? 'fill-blue-100 stroke-blue-600 stroke-[2.5]'
                : 'fill-white stroke-slate-800 stroke-2'
            "
          />
          <text
            :x="node.x"
            :y="node.y + 4"
            class="font-mono text-[11px] font-bold fill-slate-900 [text-anchor:middle] pointer-events-none"
          >
            {{ node.id }}
          </text>
        </g>
      </svg>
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

    <TspResultCard
      v-if="solutionResult"
      :solution="solutionResult"
      :stats="solveStats"
      :is-outdated="isOutdated"
      :live-cost="currentTourCost"
      :live-steps="tourSegments"
      :show-steps="false"
    />
  </div>
</template>
