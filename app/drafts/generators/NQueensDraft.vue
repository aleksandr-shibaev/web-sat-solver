<script setup>
import { useDraftSolver } from '../useDraftSolver.js'
import { generateNQueensCode, decodeNQueensSolution } from './nQueensCodec.js'

const emit = defineEmits(['copy-code'])

const MIN_BOARD_SIZE = 4
const MAX_BOARD_SIZE = 50
const PRESET_SIZES = [4, 8, 12, 16, 20]

const boardSize = ref(8)
const pinnedSet = ref(new Set())
const validationError = ref('')
let solvedSizeSnapshot = 8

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
  unsatMessage: 'UNSAT — No valid N-Queens arrangement exists with these pinned queens.',
  onDecode: (inputVarsResults) => decodeNQueensSolution(solvedSizeSnapshot, inputVarsResults)
})

const pinnedCoords = computed(() =>
  Array.from(pinnedSet.value).map((key) => {
    const [r, c] = key.split(',').map(Number)
    return { key, r, c }
  })
)

const attackedByCount = computed(() => {
  const n = boardSize.value
  const counts = new Map()
  const pins = pinnedCoords.value
  if (pins.length === 0) return counts

  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      let attackers = 0
      for (const p of pins) {
        if (p.r === r && p.c === c) continue
        if (p.r === r || p.c === c || Math.abs(p.r - r) === Math.abs(p.c - c)) {
          attackers++
        }
      }
      if (attackers > 0) {
        counts.set(`${r},${c}`, attackers)
      }
    }
  }
  return counts
})

const solvedQueensSet = computed(() => {
  if (!solutionResult.value || solutionResult.value.size !== boardSize.value) {
    return new Set()
  }
  return new Set(solutionResult.value.queens.map((q) => `${q.r},${q.c}`))
})

const boardCells = computed(() => {
  const n = boardSize.value
  const list = []
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const key = `${r},${c}`
      const isPinned = pinnedSet.value.has(key)
      const isSolvedQueen = solvedQueensSet.value.has(key)
      const isAttacked = attackedByCount.value.has(key)
      list.push({
        key,
        r,
        c,
        isDark: (r + c) % 2 === 1,
        isPinned,
        isAttacked,
        isConflict: isPinned && isAttacked,
        isSolvedQueen,
        hasQueen: isPinned || isSolvedQueen
      })
    }
  }
  return list
})

function clampSize(val) {
  const num = Math.floor(Number(val) || 8)
  return Math.max(MIN_BOARD_SIZE, Math.min(MAX_BOARD_SIZE, num))
}

function setBoardSize(newSize) {
  boardSize.value = clampSize(newSize)
  pinnedSet.value = new Set()
  validationError.value = ''
  clearResult()
}

function handleSizeInput(event) {
  const raw = Number(event.target.value)
  if (!Number.isFinite(raw)) {
    event.target.value = String(boardSize.value)
    return
  }
  const clamped = clampSize(raw)
  event.target.value = String(clamped)
  setBoardSize(clamped)
}

function toggleCellPin(r, c) {
  if (isCalculating.value) return
  validationError.value = ''
  const key = `${r},${c}`
  const next = new Set(pinnedSet.value)

  if (next.has(key)) {
    next.delete(key)
  } else {
    next.add(key)
  }

  pinnedSet.value = next
  if (solutionResult.value) {
    markOutdated()
  }
}

function clearPins() {
  if (isCalculating.value) return
  pinnedSet.value = new Set()
  validationError.value = ''
  if (solutionResult.value) {
    markOutdated()
  }
}

function handleSolveQueens() {
  validationError.value = ''
  const n = clampSize(boardSize.value)
  boardSize.value = n
  solvedSizeSnapshot = n

  runGeneratedCode(
    generateNQueensCode(
      n,
      pinnedCoords.value.map(({ r, c }) => ({ r, c }))
    )
  )
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="text-sm text-toned leading-relaxed">
      Place <strong class="text-highlighted">N queens</strong> on an
      <strong class="text-highlighted">N×N</strong> chessboard (4 to 20) so that no two queens
      attack each other. Click any square to pin/unpin a queen — attacked squares are highlighted
      automatically.
    </p>

    <div class="border border-default rounded-md bg-default overflow-hidden">
      <div
        class="px-3.5 py-2.5 bg-muted/60 border-b border-default flex flex-wrap items-center justify-between gap-3"
      >
        <div class="flex flex-wrap items-center gap-2.5">
          <label class="flex items-center gap-2 font-mono text-xs font-bold text-highlighted">
            <span>Board Size (N):</span>
            <UInput
              :model-value="boardSize"
              type="text"
              inputmode="numeric"
              size="xs"
              :disabled="isCalculating"
              class="w-14 font-mono"
              @change="handleSizeInput"
            />
          </label>

          <UFieldGroup size="xs">
            <UButton
              v-for="sz in PRESET_SIZES"
              :key="sz"
              :color="boardSize === sz ? 'primary' : 'neutral'"
              :variant="boardSize === sz ? 'solid' : 'outline'"
              :label="`${sz}×${sz}`"
              :disabled="isCalculating"
              class="font-mono"
              @click="setBoardSize(sz)"
            />
          </UFieldGroup>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <UButton
            v-if="pinnedSet.size > 0"
            color="neutral"
            variant="outline"
            size="xs"
            icon="i-lucide-pin-off"
            :label="`Clear Pins (${pinnedSet.size})`"
            :disabled="isCalculating"
            class="font-mono"
            @click="clearPins"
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
            :label="`Solve ${boardSize}-Queens`"
            @click="handleSolveQueens"
          />
        </div>
      </div>

      <div class="flex flex-col items-center gap-3 p-4 sm:p-5 bg-default">
        <div
          class="grid w-full border-2 border-slate-800 select-none"
          :style="{
            gridTemplateColumns: `repeat(${boardSize}, 1fr)`,
            maxWidth: `${Math.min(500, boardSize * 44)}px`
          }"
          role="grid"
          :aria-label="`${boardSize} by ${boardSize} chessboard`"
        >
          <button
            v-for="cell in boardCells"
            :key="cell.key"
            type="button"
            :class="[
              'relative aspect-square p-0 border-none flex items-center justify-center cursor-pointer outline-none transition-colors hover:ring-2 hover:ring-inset hover:ring-blue-500',
              cell.isConflict
                ? 'bg-red-100 ring-2 ring-inset ring-red-600 text-red-700'
                : cell.isPinned
                  ? 'bg-indigo-100 ring-2 ring-inset ring-indigo-600 text-indigo-700'
                  : cell.isDark
                    ? 'bg-slate-300'
                    : 'bg-slate-50',
              cell.isSolvedQueen && !cell.isPinned
                ? isOutdated
                  ? 'text-slate-500 opacity-65'
                  : 'text-blue-700'
                : ''
            ]"
            :title="`Row ${cell.r + 1}, Col ${cell.c + 1}`"
            @click="toggleCellPin(cell.r, cell.c)"
          >
            <span
              v-if="cell.isAttacked && !cell.isPinned"
              class="absolute inset-0 bg-sky-100 ring-1 ring-inset ring-sky-200 pointer-events-none"
            />

            <svg
              v-if="cell.hasQueen"
              viewBox="0 0 24 24"
              class="relative z-10 w-[64%] h-[64%] fill-current pointer-events-none"
              aria-hidden="true"
            >
              <path
                d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z"
              />
            </svg>
          </button>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-4 font-mono text-xs text-toned">
          <span>
            Grid: <strong class="text-highlighted">{{ boardSize }}×{{ boardSize }}</strong>
            <span class="text-muted"> ({{ boardSize * boardSize }} cells)</span>
          </span>
          <span class="text-muted">·</span>
          <span class="inline-flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 inline-block bg-indigo-100 border border-indigo-600" />
            Pinned by you
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 inline-block bg-sky-100 border border-sky-300" />
            Attacked square
          </span>
          <span class="inline-flex items-center gap-1.5">
            <span class="w-2.5 h-2.5 inline-block bg-blue-100 border border-blue-600" />
            Found by SAT solver
          </span>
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
      :description="progressMsg || `Compiling ${boardSize}-Queens constraints to CNF...`"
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
          <div class="flex items-center gap-2 font-mono text-xs sm:text-sm">
            <UBadge
              :color="isOutdated ? 'warning' : 'primary'"
              variant="solid"
              size="xs"
              :label="isOutdated ? 'OUTDATED' : 'SAT'"
            />
            <span class="text-highlighted">
              Valid <strong>{{ solutionResult.size }}-Queens</strong> placement found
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
        <div class="font-mono text-xs text-toned leading-relaxed">
          <strong>Coordinates (row, col):</strong>
          <code>
            {{ solutionResult.queens.map((q) => `(${q.r + 1}, ${q.c + 1})`).join(' · ') }}
          </code>
        </div>
      </template>
    </UAlert>
  </div>
</template>
