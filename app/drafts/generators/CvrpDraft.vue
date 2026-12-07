<script setup>
import { useDraftSolver } from '../useDraftSolver.js'
import { useSvgCanvas } from '../useSvgCanvas.js'
import { TRIP_COLORS, buildRouteArcs, generateCvrpCode, decodeCvrpSolution } from './cvrpCodec.js'

const emit = defineEmits(['copy-code'])

const SVG_WIDTH = 560
const SVG_HEIGHT = 330

const PRESETS = [
  {
    label: '5 Clients · Truck Capacity 10 t',
    capacity: '10',
    depot: { id: 'D', x: 280, y: 165 },
    clients: [
      { id: 'C1', name: 'Store 1', x: 150, y: 75, demand: 4 },
      { id: 'C2', name: 'Store 2', x: 120, y: 235, demand: 3 },
      { id: 'C3', name: 'Store 3', x: 255, y: 280, demand: 3 },
      { id: 'C4', name: 'Store 4', x: 430, y: 95, demand: 5 },
      { id: 'C5', name: 'Store 5', x: 425, y: 245, demand: 4 }
    ]
  },
  {
    label: '6 Clients · Truck Capacity 12 t (3 Trips)',
    capacity: '12',
    depot: { id: 'D', x: 280, y: 165 },
    clients: [
      { id: 'C1', name: 'Hub A', x: 115, y: 70, demand: 6 },
      { id: 'C2', name: 'Hub B', x: 195, y: 55, demand: 5 },
      { id: 'C3', name: 'Hub C', x: 110, y: 250, demand: 7 },
      { id: 'C4', name: 'Hub D', x: 440, y: 65, demand: 6 },
      { id: 'C5', name: 'Hub E', x: 470, y: 195, demand: 5 },
      { id: 'C6', name: 'Hub F', x: 375, y: 275, demand: 5 }
    ]
  }
]

const initialPreset = PRESETS[0]
const capacityInput = ref(initialPreset.capacity)
const depot = ref({ ...initialPreset.depot })
const clients = ref(initialPreset.clients.map((c) => ({ ...c })))
const validationError = ref('')

let nextClientCounter = initialPreset.clients.length + 1
let lastSnapshot = null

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
  unsatMessage: 'UNSAT — No valid delivery routes exist with these constraints.',
  onDecode: (inputVarsResults) =>
    decodeCvrpSolution(lastSnapshot.meta, lastSnapshot.distances, inputVarsResults)
})

const {
  svgRef,
  startDrag,
  handlePointerMove: handleSvgPointerMove,
  stopDrag,
  handleSvgClick
} = useSvgCanvas({
  width: SVG_WIDTH,
  height: SVG_HEIGHT,
  padding: 26,
  isLocked: () => isCalculating.value,
  onCanvasClick: (pt) => {
    if (clients.value.length >= 9) {
      validationError.value =
        'Maximum 9 delivery points on the interactive map to keep SAT solving fast.'
      return
    }
    const num = nextClientCounter++
    clients.value.push({
      id: `C${num}`,
      name: `Store ${num}`,
      x: pt.x,
      y: pt.y,
      demand: 3
    })
    markModified()
  },
  onNodeMove: (target, pt) => {
    if (target.type === 'depot') {
      depot.value.x = pt.x
      depot.value.y = pt.y
    } else {
      clients.value[target.index].x = pt.x
      clients.value[target.index].y = pt.y
    }
    markModified()
  }
})

const totalDemand = computed(() =>
  clients.value.reduce((sum, c) => sum + (Number(c.demand) || 0), 0)
)

const visualTripArcs = computed(() =>
  buildRouteArcs(depot.value, clients.value, solutionResult.value?.trips)
)

function getTripColor(idx) {
  return TRIP_COLORS[idx % TRIP_COLORS.length]
}

function resetAll() {
  validationError.value = ''
  clearResult()
}

function markModified() {
  validationError.value = ''
  if (solutionResult.value) {
    const existingIds = new Set([depot.value.id, ...clients.value.map((c) => c.id)])
    const valid = solutionResult.value.trips.every((t) => t.path.every((id) => existingIds.has(id)))
    if (!valid) {
      clearResult()
    } else {
      markOutdated()
    }
  }
}

function applyPreset(preset) {
  capacityInput.value = preset.capacity
  depot.value = { ...preset.depot }
  clients.value = preset.clients.map((c) => ({ ...c }))
  nextClientCounter = clients.value.length + 1
  resetAll()
}

function removeClient(idx) {
  if (isCalculating.value) return
  clients.value.splice(idx, 1)
  markModified()
}

function handleSolveCvrp() {
  resetAll()

  const cap = Math.floor(Number(capacityInput.value) || 0)
  if (cap <= 0) {
    validationError.value = 'Truck Capacity must be a positive integer.'
    return
  }

  if (clients.value.length === 0) {
    validationError.value = 'Add at least 1 client on the map.'
    return
  }

  for (const c of clients.value) {
    const d = Math.floor(Number(c.demand) || 0)
    if (d <= 0) {
      validationError.value = `Client ${c.id} demand must be >= 1.`
      return
    }
    if (d > cap) {
      validationError.value = `Client ${c.id} demand (${d}) exceeds truck capacity (${cap}).`
      return
    }
    c.demand = d
  }

  try {
    const { code, distances } = generateCvrpCode({
      depot: depot.value,
      clients: clients.value,
      capacity: cap
    })

    lastSnapshot = {
      meta: {
        depot: { ...depot.value },
        clients: clients.value.map((c) => ({ ...c })),
        capacity: cap
      },
      distances
    }

    runGeneratedCode(code)
  } catch (err) {
    validationError.value = err.message
  }
}
</script>
<template>
  <div class="flex flex-col gap-4">
    <p class="text-sm text-toned leading-relaxed">
      Plan multi-stop delivery trips from central
      <strong class="text-highlighted">Depot (D)</strong> with limited
      <strong class="text-highlighted">Truck Capacity</strong>. Click empty map space to add a
      client, drag points to move, or double-click a client to remove.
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
        <div class="flex flex-wrap items-center gap-3">
          <label class="flex items-center gap-1.5 font-mono text-xs font-bold text-highlighted">
            <span>Truck Capacity:</span>
            <UInput
              v-model="capacityInput"
              type="text"
              inputmode="numeric"
              size="xs"
              :disabled="isCalculating"
              class="w-14 font-mono"
              @input="markModified"
            />
          </label>

          <span class="font-mono text-xs text-toned">
            <strong class="text-highlighted">{{ clients.length }}</strong> clients · Total demand:
            <strong class="text-highlighted">{{ totalDemand }}</strong>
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
          label="Optimize Routes"
          @click="handleSolveCvrp"
        />
      </div>

      <svg
        ref="svgRef"
        :viewBox="`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`"
        class="interactive-svg"
        @click="handleSvgClick"
        @pointermove="handleSvgPointerMove"
        @pointerup="stopDrag"
        @pointerleave="stopDrag"
      >
        <defs>
          <marker
            v-for="(color, idx) in TRIP_COLORS"
            :id="`cvrp-arrow-${idx}`"
            :key="color"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 9 5 L 0 8.5 z" :fill="isOutdated ? '#d97706' : color" />
          </marker>
        </defs>

        <!-- Faint spokes from depot when not yet solved -->
        <g v-if="!solutionResult">
          <line
            v-for="c in clients"
            :key="`spoke-${c.id}`"
            :x1="depot.x"
            :y1="depot.y"
            :x2="c.x"
            :y2="c.y"
            class="stroke-slate-200 stroke-[1.25] [stroke-dasharray:4_4]"
          />
        </g>

        <!-- Solved colored trip routes -->
        <g v-else>
          <template v-for="arc in visualTripArcs" :key="arc.key">
            <line
              :x1="arc.x1"
              :y1="arc.y1"
              :x2="arc.x2"
              :y2="arc.y2"
              :stroke="isOutdated ? '#d97706' : arc.color"
              :stroke-dasharray="isOutdated ? '5 3' : undefined"
              stroke-width="2.5"
              :marker-end="`url(#cvrp-arrow-${arc.colorIndex})`"
            />
            <rect
              :x="arc.mx - 11"
              :y="arc.my - 8"
              width="22"
              height="15"
              rx="3"
              class="svg-weight-bg"
            />
            <text :x="arc.mx" :y="arc.my + 3" class="svg-weight-text">
              {{ arc.dist }}
            </text>
          </template>
        </g>

        <!-- Central Depot (Square) -->
        <g class="svg-draggable" @pointerdown.stop="startDrag({ type: 'depot' })">
          <rect
            :x="depot.x - 16"
            :y="depot.y - 16"
            width="32"
            height="32"
            rx="4"
            class="fill-slate-800 stroke-slate-900 stroke-2"
          />
          <text
            :x="depot.x"
            :y="depot.y + 4"
            class="font-mono text-xs font-extrabold fill-white [text-anchor:middle] pointer-events-none"
          >
            {{ depot.id }}
          </text>
        </g>

        <!-- Client Nodes (Circles with demand badge) -->
        <g
          v-for="(c, idx) in clients"
          :key="c.id"
          class="svg-draggable"
          @pointerdown.stop="startDrag({ type: 'client', index: idx })"
          @dblclick.stop="removeClient(idx)"
        >
          <circle :cx="c.x" :cy="c.y" r="16" class="fill-white stroke-slate-800 stroke-2" />
          <text
            :x="c.x"
            :y="c.y + 4"
            class="font-mono text-[11px] font-bold fill-slate-900 [text-anchor:middle] pointer-events-none"
          >
            {{ c.id }}
          </text>
          <rect
            :x="c.x + 8"
            :y="c.y - 21"
            width="22"
            height="14"
            rx="3"
            class="fill-blue-50 stroke-blue-300 stroke-1"
          />
          <text
            :x="c.x + 19"
            :y="c.y - 11"
            class="font-mono text-[9px] font-bold fill-blue-700 [text-anchor:middle] pointer-events-none"
          >
            {{ c.demand }}t
          </text>
        </g>
      </svg>
      <!-- Compact Demand Editor Bar -->
      <div
        class="px-3.5 py-2 bg-muted/50 border-t border-default flex flex-wrap items-center gap-2"
      >
        <span class="font-mono text-xs font-bold text-toned">Client Demands:</span>
        <div class="flex flex-wrap gap-1.5">
          <label
            v-for="c in clients"
            :key="`dem-${c.id}`"
            class="inline-flex items-center gap-1.5 px-2 py-0.5 bg-default border border-default rounded font-mono text-xs font-semibold"
          >
            <span>{{ c.id }}:</span>
            <input
              v-model.number="c.demand"
              type="text"
              inputmode="numeric"
              class="w-7 p-0.5 border-b border-slate-400 font-mono text-xs font-bold text-center text-primary bg-transparent outline-none"
              :disabled="isCalculating"
              @input="markModified"
            />
          </label>
        </div>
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
      :description="progressMsg || 'Optimizing multi-trip vehicle routes...'"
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
      :color="isOutdated ? 'warning' : 'primary'"
      variant="subtle"
      :ui="{ description: 'space-y-2' }"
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
              Total Fleet Distance: <strong>{{ solutionResult.totalDistance }}</strong> ({{
                solutionResult.tripsCount
              }}
              trips)
            </span>
          </div>

          <UBadge
            v-if="solveStats && !isOutdated"
            color="neutral"
            variant="outline"
            size="xs"
            class="font-mono"
            :label="`${solveStats.duration} ms · ${solveStats.vars} vars · ${solveStats.clauses} clauses`"
          />
        </div>
      </template>

      <template #description>
        <div class="flex flex-col gap-1.5">
          <div
            v-for="(trip, idx) in solutionResult.trips"
            :key="trip.tripNumber"
            class="flex flex-col gap-1 p-2.5 bg-default border border-slate-300 border-l-4 rounded"
            :style="{ borderLeftColor: getTripColor(idx) }"
          >
            <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span class="font-bold" :style="{ color: getTripColor(idx) }">
                Trip #{{ trip.tripNumber }}
              </span>
              <span class="text-toned">
                Load: <strong>{{ trip.load }} / {{ trip.capacity }}</strong> · Dist:
                <strong>{{ trip.distance }}</strong>
              </span>
            </div>
            <div class="font-mono text-xs text-highlighted">
              <code>{{ trip.path.join(' → ') }}</code>
            </div>
          </div>
        </div>
      </template>
    </UAlert>
  </div>
</template>
