<script setup>
import { ref, onMounted } from 'vue'
import { useDraftSolver } from '../useDraftSolver.js'
import { generateSudokuCode, decodeSudokuSolution } from './sudokuCodec.js'

const emit = defineEmits(['copy-code'])

const _ = null

const DEFAULT_SUDOKU_GRID = Array.of(
  Array.of(5, 3, _, _, 7, _, _, _, _),
  Array.of(6, _, _, 1, 9, 5, _, _, _),
  Array.of(_, 9, 8, _, _, _, _, 6, _),
  Array.of(8, _, _, _, 6, _, _, _, 3),
  Array.of(4, _, _, 8, _, 3, _, _, 1),
  Array.of(7, _, _, _, 2, _, _, _, 6),
  Array.of(_, 6, _, _, _, _, 2, 8, _),
  Array.of(_, _, _, 4, 1, 9, _, _, 5),
  Array.of(_, _, _, _, 8, _, _, 7, 9)
)

const TEXT_FORMAT_PLACEHOLDER = `[
  [5, 3, _,  _, 7, _,  _, _, _],
  [6, _, _,  1, 9, 5,  _, _, _],
  [_, 9, 8,  _, _, _,  _, 6, _],
  [8, _, _,  _, 6, _,  _, _, 3],
  [4, _, _,  8, _, 3,  _, _, 1],
  [7, _, _,  _, 2, _,  _, _, 6],
  [_, 6, _,  _, _, _,  2, 8, _],
  [_, _, _,  4, 1, 9,  _, _, 5],
  [_, _, _,  _, 8, _,  _, 7, 9]
]`

function gridToCells(grid) {
  return grid
    .flat()
    .slice(0, 81)
    .map((val) => {
      const num = Number(val)
      return Number.isInteger(num) && num >= 1 && num <= 9
        ? { value: num, isGiven: true }
        : { value: null, isGiven: false }
    })
}

function cellsToFormattedText(cellList) {
  const lines = []
  for (let r = 0; r < 9; r++) {
    const rowTokens = []
    for (let c = 0; c < 9; c++) {
      const val = cellList[r * 9 + c]?.value
      const ch = val >= 1 && val <= 9 ? String(val) : '_'
      rowTokens.push(c === 2 || c === 5 ? `${ch}, ` : `${ch},`)
    }
    const commaSuffix = r < 8 ? ',' : ''
    lines.push(`  [${rowTokens.join(' ').replace(/,\s*$/, '')}]${commaSuffix}`)
  }
  return `[\n${lines.join('\n')}\n]`
}

function parseRawTextToMatrix(rawText) {
  const tokens = String(rawText || '').match(/[1-9_0]/g)
  if (!tokens || tokens.length !== 81) {
    return null
  }

  const matrix = []
  for (let r = 0; r < 9; r++) {
    const row = []
    for (let c = 0; c < 9; c++) {
      const ch = tokens[r * 9 + c]
      const num = Number(ch)
      row.push(num >= 1 && num <= 9 ? num : 0)
    }
    matrix.push(row)
  }
  return matrix
}

const inputMode = ref('grid')
const cells = ref(gridToCells(DEFAULT_SUDOKU_GRID))
const rawTextInput = ref(cellsToFormattedText(cells.value))
const textParseError = ref('')

const selectedIndex = ref(0)
const cellRefs = ref(Array.of())
let lastInputSnapshot = null

const {
  isCalculating,
  progressMsg,
  solution: solvedBoard,
  status: solveStatus,
  stats: solveStats,
  clearResult,
  runGeneratedCode,
  stop
} = useDraftSolver({
  emit,
  unsatMessage: 'UNSAT — No valid Sudoku solution exists for these clues.',
  onDecode: (inputVarsResults) => {
    const decoded = decodeSudokuSolution(lastInputSnapshot, inputVarsResults)
    if (!decoded) return null

    return decoded.map((row, rIdx) =>
      row.map((val, cIdx) => ({
        value: val,
        isGiven: lastInputSnapshot[rIdx][cIdx] !== 0
      }))
    )
  }
})

function switchInputMode(nextMode) {
  if (inputMode.value === nextMode) return
  textParseError.value = ''

  if (nextMode === 'text') {
    rawTextInput.value = cellsToFormattedText(cells.value)
    inputMode.value = 'text'
    return
  }

  const parsedMatrix = parseRawTextToMatrix(rawTextInput.value)
  if (!parsedMatrix) {
    textParseError.value = 'Expected exactly 81 cells (digits 1–9 or "_" / "0" for empty).'
    return
  }

  cells.value = gridToCells(parsedMatrix)
  inputMode.value = 'grid'
}

function setCellRef(el, idx) {
  if (el) cellRefs.value[idx] = el
}

function focusCell(idx) {
  const clamped = Math.max(0, Math.min(80, idx))
  selectedIndex.value = clamped
  cellRefs.value[clamped]?.focus()
}

function setCellValue(idx, digit) {
  if (idx < 0 || idx > 80) return
  cells.value[idx] = { value: digit, isGiven: digit !== null }
}

function handleCellKeydown(event, idx) {
  const { key } = event
  const row = Math.floor(idx / 9)
  const col = idx % 9

  if (key >= '1' && key <= '9') {
    event.preventDefault()
    setCellValue(idx, Number(key))
    return
  }

  if (key === 'Backspace' || key === 'Delete' || key === '0' || key === ' ') {
    event.preventDefault()
    setCellValue(idx, null)
    return
  }

  if (key === 'ArrowRight') {
    event.preventDefault()
    focusCell(row * 9 + ((col + 1) % 9))
  } else if (key === 'ArrowLeft') {
    event.preventDefault()
    focusCell(row * 9 + ((col + 8) % 9))
  } else if (key === 'ArrowDown') {
    event.preventDefault()
    focusCell(((row + 1) % 9) * 9 + col)
  } else if (key === 'ArrowUp') {
    event.preventDefault()
    focusCell(((row + 8) % 9) * 9 + col)
  }
}

function handlePadClick(digit) {
  setCellValue(selectedIndex.value, digit)
  cellRefs.value[selectedIndex.value]?.focus()
}

function loadDefaultPuzzle() {
  cells.value = gridToCells(DEFAULT_SUDOKU_GRID)
  rawTextInput.value = cellsToFormattedText(cells.value)
  textParseError.value = ''
  clearResult()
  if (inputMode.value === 'grid') focusCell(0)
}

function clearBoard() {
  cells.value = Array.from({ length: 81 }, () => ({ value: null, isGiven: false }))
  rawTextInput.value = cellsToFormattedText(cells.value)
  textParseError.value = ''
  clearResult()
  if (inputMode.value === 'grid') focusCell(0)
}

function handleSolveSudoku() {
  textParseError.value = ''
  let matrix

  if (inputMode.value === 'text') {
    matrix = parseRawTextToMatrix(rawTextInput.value)
    if (!matrix) {
      textParseError.value =
        'Invalid text format: expected 81 digits (1–9) or "_" / "0" placeholders.'
      return
    }
    cells.value = gridToCells(matrix)
  } else {
    matrix = Array.from({ length: 9 }, (_, r) =>
      Array.from({ length: 9 }, (_, c) => cells.value[r * 9 + c].value ?? 0)
    )
    rawTextInput.value = cellsToFormattedText(cells.value)
  }

  lastInputSnapshot = matrix
  runGeneratedCode(generateSudokuCode(matrix))
}

function isPeerCell(idx) {
  const sel = selectedIndex.value
  if (sel === null || sel === idx) return false

  const r1 = Math.floor(sel / 9)
  const c1 = sel % 9
  const r2 = Math.floor(idx / 9)
  const c2 = idx % 9

  return (
    r1 === r2 ||
    c1 === c2 ||
    (Math.floor(r1 / 3) === Math.floor(r2 / 3) && Math.floor(c1 / 3) === Math.floor(c2 / 3))
  )
}

function isSameNumber(idx) {
  const selVal = cells.value[selectedIndex.value]?.value
  return Boolean(selVal && idx !== selectedIndex.value && cells.value[idx]?.value === selVal)
}

function getCellClasses(idx, cell, isStatic = false) {
  const row = Math.floor(idx / 9)
  const col = idx % 9
  const isSelected = !isStatic && selectedIndex.value === idx

  return [
    'w-[34px] h-[34px] sm:w-[42px] sm:h-[42px] p-0 flex items-center justify-center font-mono text-base sm:text-lg outline-none transition-colors',
    isStatic ? 'cursor-default' : 'cursor-pointer',
    col < 8
      ? col === 2 || col === 5
        ? 'border-r-2 border-r-slate-800'
        : 'border-r border-r-slate-300'
      : '',
    row < 8
      ? row === 2 || row === 5
        ? 'border-b-2 border-b-slate-800'
        : 'border-b border-b-slate-300'
      : '',
    cell.isGiven ? 'font-bold text-slate-900' : isStatic ? 'font-bold text-primary' : '',
    isSelected
      ? 'bg-blue-200 ring-2 ring-inset ring-primary'
      : !isStatic && isSameNumber(idx)
        ? 'bg-blue-100'
        : !isStatic && isPeerCell(idx)
          ? 'bg-slate-100'
          : isStatic && !cell.isGiven
            ? 'bg-slate-50'
            : 'bg-default'
  ]
}

onMounted(() => {
  selectedIndex.value = 0
})
</script>

<template>
  <div class="flex flex-col gap-4">
    
    <div class="flex flex-col gap-2">
      <div>
        <UFieldGroup size="xs">
          <UButton
            :color="inputMode === 'grid' ? 'primary' : 'neutral'"
            :variant="inputMode === 'grid' ? 'solid' : 'outline'"
            label="Interactive Grid"
            :disabled="isCalculating"
            class="font-mono"
            @click="switchInputMode('grid')"
          />
          <UButton
            :color="inputMode === 'text' ? 'primary' : 'neutral'"
            :variant="inputMode === 'text' ? 'solid' : 'outline'"
            label="Text / 2D Array"
            :disabled="isCalculating"
            class="font-mono"
            @click="switchInputMode('text')"
          />
        </UFieldGroup>
      </div>

      <p class="text-xs sm:text-sm text-toned">
        {{
          inputMode === 'grid'
            ? 'Click a cell and type 1–9, use Arrow keys to navigate, Backspace/0 to clear.'
            : 'Paste a 9×9 array or plain text using 1–9 for clues and "_" or "0" for empty cells.'
        }}
      </p>
    </div>

    
    <div class="flex flex-wrap items-start gap-6">
      <!-- Mode 1: Interactive 9x9 Grid -->
      <div
        v-if="inputMode === 'grid'"
        class="grid grid-cols-9 border-2 border-slate-800 bg-default shrink-0"
        role="grid"
        aria-label="Sudoku input 9 by 9 grid"
      >
        <button
          v-for="(cell, idx) in cells"
          :key="idx"
          :ref="(el) => setCellRef(el, idx)"
          type="button"
          role="gridcell"
          :aria-selected="selectedIndex === idx"
          :class="getCellClasses(idx, cell, false)"
          @focus="selectedIndex = idx"
          @click="focusCell(idx)"
          @keydown="handleCellKeydown($event, idx)"
        >
          {{ cell.value ?? '' }}
        </button>
      </div>

      <!-- Mode 2: Text / 2D Array Input -->
      <div
        v-else
        class="flex flex-col w-96 max-w-full border border-default rounded-md bg-default overflow-hidden"
      >
        <div
          class="px-3 py-2 font-mono text-xs text-toned bg-muted/60 border-b border-default leading-relaxed"
        >
          Format: 81 tokens (<code>1–9</code> = clue, <code>_</code> or <code>0</code> = empty;
          brackets &amp; commas optional)
        </div>
        <textarea
          v-model="rawTextInput"
          class="w-full h-76 p-3.5 font-mono text-sm leading-relaxed text-default bg-default resize-y border-none outline-none"
          :placeholder="TEXT_FORMAT_PLACEHOLDER"
          :disabled="isCalculating"
          spellcheck="false"
        />
      </div>
      
      <div class="flex flex-col gap-3 min-w-48">
        <UButton
          v-if="isCalculating"
          color="error"
          variant="solid"
          icon="i-lucide-square"
          label="Stop Solving"
          block
          @click="stop"
        />
        <UButton
          v-else
          color="primary"
          variant="solid"
          icon="i-lucide-play"
          label="Solve Sudoku"
          block
          @click="handleSolveSudoku"
        />

        <template v-if="inputMode === 'grid'">
          <div class="mt-1 font-mono text-xs font-bold uppercase tracking-wider text-muted">
            Quick Input Pad
          </div>
          <div class="grid grid-cols-3 gap-1.5">
            <UButton
              v-for="n in 9"
              :key="n"
              color="neutral"
              variant="outline"
              :label="String(n)"
              :disabled="isCalculating"
              class="justify-center font-mono font-bold text-base h-10"
              @click="handlePadClick(n)"
            />
            <UButton
              color="neutral"
              variant="soft"
              size="sm"
              label="Clear Cell"
              :disabled="isCalculating"
              class="col-span-3 justify-center font-mono"
              @click="handlePadClick(null)"
            />
          </div>
        </template>

        <div class="flex flex-col gap-1.5 pt-3 border-t border-default">
          <UButton
            color="neutral"
            variant="outline"
            size="sm"
            icon="i-lucide-rotate-ccw"
            label="Load Default"
            :disabled="isCalculating"
            block
            class="font-mono"
            @click="loadDefaultPuzzle"
          />
          <UButton
            color="neutral"
            variant="ghost"
            size="sm"
            icon="i-lucide-trash-2"
            label="Clear All"
            :disabled="isCalculating"
            block
            class="font-mono"
            @click="clearBoard"
          />
        </div>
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
      :description="progressMsg || 'Compiling Sudoku constraints to 3-CNF and solving...'"
    />

    <UAlert
      v-else-if="solveStatus && solveStatus !== 'SAT'"
      color="error"
      variant="soft"
      icon="i-lucide-x-circle"
      :ui="{ description: 'font-mono text-xs' }"
      :description="solveStatus"
    />
    
    <div v-if="solvedBoard" class="flex flex-col items-start gap-3.5 pt-5 border-t border-default">
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-bold text-base text-highlighted">Solved Sudoku</span>
        <UBadge
          v-if="solveStats"
          color="neutral"
          variant="subtle"
          class="font-mono"
          :label="`${solveStats.duration} ms · ${solveStats.vars} vars · ${solveStats.clauses} clauses`"
        />
      </div>

      <div
        class="grid grid-cols-9 border-2 border-slate-800 bg-default"
        aria-label="Solved Sudoku 9 by 9 grid"
      >
        <template v-for="(row, rIdx) in solvedBoard" :key="rIdx">
          <div
            v-for="(cell, cIdx) in row"
            :key="`${rIdx}-${cIdx}`"
            :class="getCellClasses(rIdx * 9 + cIdx, cell, true)"
          >
            {{ cell.value }}
          </div>
        </template>
      </div>
    </div>
  </div>
</template>
