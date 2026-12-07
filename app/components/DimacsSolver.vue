<script setup>
import { useDimacsSolver } from '../composables/useDimacsSolver.js'
import DimacsSolverNotes from './DimacsSolverNotes.vue'
import { WASM_SOLVERS } from '../../shared/domain/solverTypes.js'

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
const fileInputRef = ref(null)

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

function triggerFileUpload() {
  fileInputRef.value?.click()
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
  <div class="flex flex-col gap-5">
    <p class="text-sm text-toned leading-relaxed">
      Solve boolean satisfiability problems in standard DIMACS CNF format directly in your browser
      using WebAssembly SAT solvers.
    </p>
    
    <div class="border border-default rounded-md bg-default overflow-hidden">
      <div
        class="min-h-10 px-3.5 py-1.5 bg-muted/60 border-b border-default flex items-center justify-between gap-2"
      >
        <span class="font-mono text-xs font-bold text-toned">DIMACS CNF Input</span>

        <div>
          <input
            ref="fileInputRef"
            type="file"
            accept=".cnf,.dimacs,.txt"
            hidden
            @change="handleFileUpload"
          />
          <UButton
            color="neutral"
            variant="outline"
            size="xs"
            icon="i-lucide-upload"
            label="Load .cnf File"
            class="font-mono"
            @click="triggerFileUpload"
          />
        </div>
      </div>

      <textarea
        v-model="dimacsInput"
        class="w-full min-h-56 p-3.5 font-mono text-sm leading-relaxed bg-default text-default resize-y border-none outline-none"
        placeholder="p cnf 3 2&#10;1 -2 0&#10;2 3 0"
        spellcheck="false"
      />
    </div>
    
    <div class="flex flex-wrap items-center gap-3">
      <UFieldGroup size="sm">
        <UButton
          v-for="item in WASM_SOLVERS"
          :key="item.id"
          :color="selectedSolver === item.id ? 'primary' : 'neutral'"
          :variant="selectedSolver === item.id ? 'solid' : 'outline'"
          :label="item.label"
          :disabled="isCalculating"
          class="font-mono"
          @click="selectedSolver = item.id"
        />
      </UFieldGroup>

      <UButton
        color="primary"
        variant="solid"
        size="sm"
        icon="i-lucide-play"
        :loading="isCalculating"
        :disabled="isCalculating"
        :label="isCalculating ? 'Solving...' : 'Solve DIMACS'"
        @click="handleSolve"
      />

      <UButton
        v-if="isCalculating"
        color="error"
        variant="solid"
        size="sm"
        icon="i-lucide-square"
        label="Stop"
        @click="stop"
      />
    </div>
    
    <UAlert
      v-if="isCalculating && progressMsg"
      color="neutral"
      variant="subtle"
      icon="i-lucide-loader-circle"
      :ui="{ icon: 'animate-spin', description: 'font-mono text-xs italic' }"
      :description="progressMsg"
    />
    
    <UAlert
      v-if="errorMsg"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      :ui="{ description: 'font-mono text-xs whitespace-pre-wrap' }"
      :description="errorMsg"
    />
    
    <div v-if="solverOutput" class="border border-default rounded-md bg-default overflow-hidden">
      <div
        class="min-h-10 px-3.5 py-1.5 bg-muted/60 border-b border-default flex items-center justify-between gap-2"
      >
        <div class="flex items-center gap-2.5">
          <span class="font-mono text-xs font-bold text-toned">Standard Output</span>
          <UBadge
            v-if="solveDuration !== null"
            color="primary"
            variant="subtle"
            size="xs"
            :label="`${solveDuration} ms`"
            class="font-mono"
          />
        </div>

        <UButton
          color="neutral"
          variant="outline"
          size="xs"
          :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
          :label="copied ? 'Copied!' : 'Copy Output'"
          class="font-mono"
          @click="copyOutput"
        />
      </div>

      <pre
        class="m-0 p-3.5 max-h-72 overflow-auto font-mono text-xs leading-relaxed text-default whitespace-pre-wrap break-all"
        >{{ solverOutput }}</pre>
    </div>

    <DimacsSolverNotes />
  </div>
</template>
