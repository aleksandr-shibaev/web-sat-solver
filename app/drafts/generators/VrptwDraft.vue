<script setup>
import { useDraftSolver } from '../useDraftSolver.js'
import { useSvgCanvas } from '../useSvgCanvas.js'
import { TRIP_COLORS, buildRouteArcs } from './cvrpCodec.js'
import { generateVrptwCode, decodeVrptwSolution } from './vrptwCodec.js'

const emit = defineEmits(['copy-code'])

const SVG_WIDTH = 560
const SVG_HEIGHT = 330

const PRESETS = [
  {
    label: 'Morning & Afternoon Windows (5 Clients, Cap 10 t)',
    capacity: '10',
    horizon: '120',
    depot: { id: 'D', x: 280, y: 165 },
    clients: [
      { id: 'C1', x: 145, y: 75, demand: 4, winStart: 10, winEnd: 30, service: 4 },
      { id: 'C2', x: 125, y: 240, demand: 3, winStart: 45, winEnd: 75, service: 4 },
      { id: 'C3', x: 265, y: 280, demand: 3, winStart: 20, winEnd: 45, service: 4 },
      { id: 'C4', x: 430, y: 90, demand: 5, winStart: 15, winEnd: 40, service: 5 },
      { id: 'C5', x: 425, y: 245, demand: 4, winStart: 50, winEnd: 85, service: 4 }
    ]
  },
  {
    label: 'Strict Priority Slots (6 Clients, Cap 12 t)',
    capacity: '12',
    horizon: '150',
    depot: { id: 'D', x: 280, y: 165 },
    clients: [
      { id: 'C1', x: 115, y: 70, demand: 4, winStart: 15, winEnd: 35, service: 5 },
      { id: 'C2', x: 195, y: 55, demand: 4, winStart: 60, winEnd: 95, service: 5 },
      { id: 'C3', x: 110, y: 250, demand: 4, winStart: 35, winEnd: 65, service: 5 },
      { id: 'C4', x: 440, y: 65, demand: 5, winStart: 15, winEnd: 40, service: 5 },
      { id: 'C5', x: 470, y: 195, demand: 4, winStart: 45, winEnd: 75, service: 5 },
      { id: 'C6', x: 375, y: 275, demand: 3, winStart: 75, winEnd: 115, service: 5 }
    ]
  }
]

const initialPreset = PRESETS[0]
const capacityInput = ref(initialPreset.capacity)
const horizonInput = ref(initialPreset.horizon)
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
  unsatMessage: 'UNSAT — Impossible to satisfy all time windows and truck capacity.',
  onDecode: (inputVarsResults) =>
    decodeVrptwSolution(lastSnapshot.meta, lastSnapshot.distances, inputVarsResults)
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
  padding: 28,
  isLocked: () => isCalculating.value,
  onCanvasClick: (pt) => {
    if (clients.value.length >= 8) {
      validationError.value = 'Maximum 8 delivery points on the VRPTW map to keep SAT solving fast.'
      return
    }
    const num = nextClientCounter++
    clients.value.push({
      id: `C${num}`,
      x: pt.x,
      y: pt.y,
      demand: 3,
      winStart: 15,
      winEnd: 90,
      service: 4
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
  horizonInput.value = preset.horizon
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

function handleSolveVrptw() {
  resetAll()

  const cap = Math.floor(Number(capacityInput.value) || 0)
  const hor = Math.floor(Number(horizonInput.value) || 0)

  if (cap <= 0 || hor <= 0) {
    validationError.value = 'Truck Capacity and Shift Horizon must be positive integers.'
    return
  }

  if (clients.value.length === 0) {
    validationError.value = 'Add at least 1 client on the map.'
    return
  }

  for (const c of clients.value) {
    const d = Math.floor(Number(c.demand) || 0)
    const ws = Math.floor(Number(c.winStart) || 0)
    const we = Math.floor(Number(c.winEnd) || 0)
    const srv = Math.floor(Number(c.service) || 0)

    if (d <= 0 || d > cap) {
      validationError.value = `Client ${c.id}: demand (${d}) must be between 1 and ${cap}.`
      return
    }
    if (ws < 0 || we < ws || we + srv > hor) {
      validationError.value = `Client ${c.id}: invalid time window [${ws}..${we}] + service (${srv}) within shift horizon ${hor}.`
      return
    }

    c.demand = d
    c.winStart = ws
    c.winEnd = we
    c.service = srv
  }

  try {
    const { code, distances } = generateVrptwCode({
      depot: depot.value,
      clients: clients.value,
      capacity: cap,
      horizon: hor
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
      Vehicle Routing with <strong class="text-highlighted">Time Windows (VRPTW)</strong>: optimize
      multi-stop delivery routes respecting both
      <strong class="text-highlighted">Truck Capacity</strong> and each client's acceptance window
      <code>[start..end]</code>.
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
            <span>Truck Cap:</span>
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

          <label class="flex items-center gap-1.5 font-mono text-xs font-bold text-highlighted">
            <span>Shift Horizon:</span>
            <UInput
              v-model="horizonInput"
              type="text"
              inputmode="numeric"
              size="xs"
              :disabled="isCalculating"
              class="w-16 font-mono"
              @input="markModified"
            />
          </label>

          <span class="font-mono text-xs text-toned">
            <strong class="text-highlighted">{{ clients.length }}</strong> clients · Demand:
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
          label="Optimize VRPTW"
          @click="handleSolveVrptw"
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
            :id="`vrptw-arrow-${idx}`"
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

        <!-- Faint spokes when unsolved -->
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
              :marker-end="`url(#vrptw-arrow-${arc.colorIndex})`"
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

        <!-- Central Depot -->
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

        <!-- Client Nodes with Demand & Time Window badges -->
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
            :x="c.x - 28"
            :y="c.y + 18"
            width="56"
            height="14"
            rx="3"
            class="fill-slate-50 stroke-slate-400 stroke-1"
          />
          <text
            :x="c.x"
            :y="c.y + 28"
            class="font-mono text-[8.5px] font-bold fill-slate-800 [text-anchor:middle] pointer-events-none"
          >
            {{ c.demand }}t [{{ c.winStart }}..{{ c.winEnd }}]
          </text>
        </g>
      </svg>
      <!-- Compact Client Constraints Table -->
      <div class="border-t border-default overflow-x-auto">
        <table class="w-full border-collapse font-mono text-xs">
          <thead>
            <tr class="bg-muted/50 border-b border-default text-toned">
              <th class="py-1.5 px-2.5 text-center font-bold">Client</th>
              <th class="py-1.5 px-2.5 text-center font-bold">Demand</th>
              <th class="py-1.5 px-2.5 text-center font-bold">Window Start</th>
              <th class="py-1.5 px-2.5 text-center font-bold">Window End</th>
              <th class="py-1.5 px-2.5 text-center font-bold">Unload Time</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-default">
            <tr v-for="c in clients" :key="`row-${c.id}`">
              <td class="py-1.5 px-2.5 text-center font-bold text-highlighted">{{ c.id }}</td>
              <td class="py-1.5 px-2.5 text-center">
                <UInput
                  v-model.number="c.demand"
                  type="text"
                  inputmode="numeric"
                  size="xs"
                  :disabled="isCalculating"
                  class="w-14 mx-auto font-mono"
                  @input="markModified"
                />
              </td>
              <td class="py-1.5 px-2.5 text-center">
                <UInput
                  v-model.number="c.winStart"
                  type="text"
                  inputmode="numeric"
                  size="xs"
                  :disabled="isCalculating"
                  class="w-14 mx-auto font-mono"
                  @input="markModified"
                />
              </td>
              <td class="py-1.5 px-2.5 text-center">
                <UInput
                  v-model.number="c.winEnd"
                  type="text"
                  inputmode="numeric"
                  size="xs"
                  :disabled="isCalculating"
                  class="w-14 mx-auto font-mono"
                  @input="markModified"
                />
              </td>
              <td class="py-1.5 px-2.5 text-center">
                <UInput
                  v-model.number="c.service"
                  type="text"
                  inputmode="numeric"
                  size="xs"
                  :disabled="isCalculating"
                  class="w-14 mx-auto font-mono"
                  @input="markModified"
                />
              </td>
            </tr>
          </tbody>
        </table>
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
      :description="progressMsg || 'Solving VRPTW routes and time schedules...'"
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
        <div class="flex flex-col gap-2">
          <div
            v-for="(trip, idx) in solutionResult.trips"
            :key="trip.tripNumber"
            class="flex flex-col gap-1.5 p-2.5 bg-default border border-slate-300 border-l-4 rounded"
            :style="{ borderLeftColor: getTripColor(idx) }"
          >
            <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span class="font-bold" :style="{ color: getTripColor(idx) }">
                Trip #{{ trip.tripNumber }}
              </span>
              <span class="text-toned">
                Load: <strong>{{ trip.load }} / {{ trip.capacity }}</strong> · Dist:
                <strong>{{ trip.distance }}</strong> · Return at:
                <strong>t={{ trip.depotReturnTime }}</strong>
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 font-mono text-xs">
              <span
                class="px-1.5 py-0.5 bg-slate-100 border border-slate-300 font-bold text-highlighted rounded"
              >
                D (t=0)
              </span>
              <template v-for="routeStop in trip.timeline" :key="routeStop.id">
                <span class="text-muted">→</span>
                <span
                  class="px-1.5 py-0.5 bg-slate-50 border border-slate-300 text-highlighted rounded"
                >
                  <strong>{{ routeStop.id }}</strong>
                  [{{ routeStop.winStart }}..{{ routeStop.winEnd }}] · start
                  <strong>t={{ routeStop.serviceStart }}</strong>
                  <span v-if="routeStop.waitTime > 0" class="text-amber-700 font-semibold">
                    (wait {{ routeStop.waitTime }})
                  </span>
                </span>
              </template>
              <span class="text-muted">→</span>
              <span
                class="px-1.5 py-0.5 bg-slate-100 border border-slate-300 font-bold text-highlighted rounded"
              >
                D (t={{ trip.depotReturnTime }})
              </span>
            </div>
          </div>
        </div>
      </template>
    </UAlert>
  </div>
</template>
