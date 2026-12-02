<script setup>
import { ref } from 'vue'
import { useDimacsSolver } from '../composables/useDimacsSolver.js'
import DimacsSolverNotes from './DimacsSolverNotes.vue'
import { WASM_SOLVERS } from '../domain/solverTypes.js'

const DEFAULT_DIMACS = `p cnf 3 3
1 -2 3 0
-1 2 0
2 3 0`

const dimacsInput = ref(DEFAULT_DIMACS)
const solverOutput = ref('')
const selectedSolver = ref(WASM_SOLVERS[0].id)
const solveDuration = ref(null)
const errorMsg = ref('')
const copied = ref(false)

const { isCalculating, progressMsg, solve, stop } = useDimacsSolver({
  onSuccess: ({ output, duration }) => {
    solveDuration.value = duration
    solverOutput.value = String(output || '').trim()
  },
  onError: (msg) => {
    errorMsg.value = msg
  }
})

function handleSolve() {
  errorMsg.value = ''
  solverOutput.value = ''
  solveDuration.value = null

  solve(dimacsInput.value.trim(), selectedSolver.value)
}

function handleFileUpload(event) {
  const file = event.target.files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = () => {
    dimacsInput.value = String(reader.result || '')
    solverOutput.value = ''
    errorMsg.value = ''
    solveDuration.value = null
  }
  reader.readAsText(file)
  event.target.value = ''
}

async function copyOutput() {
  if (!solverOutput.value) return
  try {
    await navigator.clipboard.writeText(solverOutput.value)
    copied.value = true
    setTimeout(() => {
      copied.value = false
    }, 1500)
  } catch {
    // ignore clipboard errors
  }
}
</script>

<template>
  <div class="dimacs-solver">
    <p class="solver-description">
      Solve boolean satisfiability problems in standard DIMACS CNF format directly in your browser
      using WebAssembly SAT solvers.
    </p>

    <div class="editor-box">
      <div class="box-header">
        <span>DIMACS CNF Input</span>
        <div class="header-actions">
          <label class="mini-btn file-label">
            Load .cnf File
            <input type="file" accept=".cnf,.dimacs,.txt" hidden @change="handleFileUpload" />
          </label>
        </div>
      </div>

      <textarea
        v-model="dimacsInput"
        class="dimacs-textarea"
        placeholder="p cnf 3 2&#10;1 -2 0&#10;2 3 0"
        spellcheck="false"
      ></textarea>
    </div>

    <div class="run-bar">
      <div class="solver-switch" role="group" aria-label="Select SAT solver">
        <button
          v-for="item in WASM_SOLVERS"
          :key="item.id"
          type="button"
          :class="['switch-option', { 'is-active': selectedSolver === item.id }]"
          :disabled="isCalculating"
          @click="selectedSolver = item.id"
        >
          {{ item.label }}
        </button>
      </div>

      <button type="button" class="solve-btn" :disabled="isCalculating" @click="handleSolve">
        {{ isCalculating ? 'Solving...' : 'Solve DIMACS' }}
      </button>

      <button v-if="isCalculating" type="button" class="stop-btn" @click="stop">Stop</button>
    </div>

    <div v-if="isCalculating && progressMsg" class="progress-banner">
      {{ progressMsg }}
    </div>

    <div v-if="errorMsg" class="error-banner">
      {{ errorMsg }}
    </div>

    <div v-if="solverOutput" class="output-box">
      <div class="box-header">
        <div class="output-title-group">
          <span>Standard Output</span>
          <span v-if="solveDuration !== null" class="time-badge">{{ solveDuration }} ms</span>
        </div>
        <button type="button" class="mini-btn" @click="copyOutput">
          {{ copied ? 'Copied!' : 'Copy Output' }}
        </button>
      </div>

      <pre class="output-pre">{{ solverOutput }}</pre>
    </div>
    <DimacsSolverNotes />
  </div>
</template>

<style scoped>
.dimacs-solver {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.solver-description {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.55;
  color: var(--text-secondary);
}

.solver-description strong {
  color: var(--text-main);
}

.editor-box,
.output-box {
  border: 1px solid var(--border-color);
  background-color: var(--bg-editor);
  display: flex;
  flex-direction: column;
}

.box-header {
  min-height: 38px;
  padding: 4px 12px;
  background-color: var(--bg-tertiary);
  border-bottom: 1px solid var(--border-color);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 700;
  color: var(--text-secondary);
}

.header-actions,
.output-title-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.time-badge {
  padding: 2px 7px;
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--accent-primary);
  background-color: var(--bg-editor);
  border: 1px solid var(--border-color);
}

.mini-btn {
  padding: 4px 10px;
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-main);
  background-color: var(--bg-editor);
  border: 1px solid var(--border-color);
  cursor: pointer;
}

.mini-btn:hover {
  border-color: var(--border-strong);
  background-color: var(--bg-secondary);
}

.file-label {
  display: inline-flex;
  align-items: center;
}

.dimacs-textarea {
  width: 100%;
  min-height: 220px;
  padding: 12px 14px;
  border: none;
  outline: none;
  resize: vertical;
  font-family: var(--font-mono);
  font-size: 0.85rem;
  line-height: 1.55;
  color: var(--text-main);
  background-color: var(--bg-editor);
  box-sizing: border-box;
}

.run-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.solve-btn {
  padding: 8px 20px;
  font-family: var(--font-sans);
  font-size: 0.88rem;
  font-weight: 700;
  color: #ffffff;
  background-color: var(--accent-primary);
  border: none;
  cursor: pointer;
}

.solve-btn:hover:not(:disabled) {
  background-color: var(--accent-hover);
}

.solve-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.error-banner {
  padding: 12px 14px;
  font-family: var(--font-mono);
  font-size: 0.83rem;
  color: var(--status-error);
  background-color: #fef2f2;
  border: 1px solid #fecaca;
}

.output-pre {
  margin: 0;
  padding: 14px;
  max-height: 280px;
  overflow: auto;
  font-family: var(--font-mono);
  font-size: 0.84rem;
  line-height: 1.55;
  color: var(--text-main);
  background-color: var(--bg-editor);
  white-space: pre-wrap;
  word-break: break-all;
}

.solver-switch {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  padding: 2px;
  gap: 2px;
  border: 1px solid var(--border-color);
  background-color: #f1f5f9;
}

.switch-option {
  display: inline-flex;
  align-items: center;
  padding: 5px 10px;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--text-secondary);
  background: transparent;
  border: 1px solid transparent;
  cursor: pointer;
  transition: all 0.15s ease;
}

.switch-option:hover:not(:disabled):not(.is-active) {
  color: var(--text-main);
  background-color: rgba(255, 255, 255, 0.6);
}

.switch-option.is-active {
  background-color: #ffffff;
  color: #1d4ed8;
  border-color: #cbd5e1;
  box-shadow: inset 0 -1px 0 #2563eb;
}

.switch-option:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.stop-btn {
  padding: 8px 16px;
  font-family: var(--font-sans);
  font-size: 0.88rem;
  font-weight: 700;
  color: #ffffff;
  background-color: var(--status-error);
  border: none;
  cursor: pointer;
  transition: background-color 0.15s ease;
}

.stop-btn:hover {
  background-color: var(--status-error-hover);
}

.progress-banner {
  padding: 10px 14px;
  font-family: var(--font-mono);
  font-size: 0.8rem;
  font-style: italic;
  color: var(--text-secondary);
  background-color: var(--bg-secondary);
  border: 1px solid var(--border-color);
}
</style>
