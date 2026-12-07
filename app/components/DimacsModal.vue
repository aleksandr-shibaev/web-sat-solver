<script setup>
import { parseDimacsSolution } from '../../shared/domain/dimacsCodec.js'

const props = defineProps({
  visible: { type: Boolean, default: false },
  dimacs: { type: String, default: '' },
  varMap: { type: Object, default: () => ({}) },
  stats: { type: Object, default: () => ({ varsCount: 0, clausesCount: 0 }) },
  compileError: { type: String, default: '' }
})

const emit = defineEmits(['close', 'apply'])

const isOpen = computed({
  get: () => props.visible,
  set: (val) => {
    if (!val) emit('close')
  }
})

const solverOutputText = ref('')
const parseError = ref('')
const copied = ref(false)

const OUTPUT_PLACEHOLDER = `Paste the output from any local or online SAT solver here.

Supported formats:

1) Online / MiniSat solver:
CPU time: 1.682s
SAT -1 -2 -3 4 -5 -6 -7 -8 -9 0

2) SAT Competition (CaDiCaL / Kissat / CryptoMiniSat):
s SATISFIABLE
v 1 -2 3 -4 0

3) Z3 (-dimacs):
sat
1 -2 3 -4`

watch(
  () => props.visible,
  (open) => {
    if (open) {
      solverOutputText.value = ''
      parseError.value = ''
      copied.value = false
    }
  }
)

async function handleCopyDimacs() {
  if (!props.dimacs) return
  await navigator.clipboard.writeText(props.dimacs)
  copied.value = true
  setTimeout(() => {
    copied.value = false
  }, 1500)
}

function handleDownloadDimacs() {
  if (!props.dimacs) return
  const blob = new Blob([props.dimacs], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'problem.cnf'
  link.click()
  URL.revokeObjectURL(url)
}

function handleApplyResult() {
  parseError.value = ''

  if (!solverOutputText.value.trim()) {
    parseError.value = 'Paste the solver output into the right panel first.'
    return
  }

  const assignment = parseDimacsSolution(solverOutputText.value, props.varMap)
  emit('apply', assignment)
}
</script>

<template>
  <UModal
    v-model:open="isOpen"
    :ui="{
      content: 'max-w-6xl w-[94vw] h-[88vh] flex flex-col',
      body: 'flex-1 min-h-0 flex flex-col gap-4 overflow-hidden p-4 sm:p-5',
      footer: 'justify-between gap-4'
    }"
  >
    <template #header>
      <div class="flex flex-wrap items-center gap-3">
        <span class="font-bold text-base text-highlighted">
          DIMACS CNF Export &amp; Solver Import
        </span>
        <UBadge
          v-if="!compileError"
          color="neutral"
          variant="subtle"
          class="font-mono"
          :label="`${stats.varsCount} vars · ${stats.clausesCount} clauses`"
        />
      </div>
    </template>

    <template #body>
      
      <UAlert
        color="neutral"
        variant="subtle"
        icon="i-lucide-info"
        title="What is DIMACS CNF?"
        :ui="{ description: 'text-xs leading-relaxed space-y-1' }"
      >
        <template #description>
          <p>
            Universal plain-text format understood by almost all SAT solvers (Z3, CaDiCaL, MiniSat,
            and online solvers). Variable names are stored automatically so results decode back.
          </p>
          <div class="flex flex-wrap gap-x-4 gap-y-1 text-highlighted pt-1">
            <span><strong>1.</strong> Copy or download CNF from the left panel.</span>
            <span><strong>2.</strong> Run it in any external SAT solver.</span>
            <span
              ><strong>3.</strong> Paste output on the right and click
              <strong>Show Result</strong>.</span
            >
          </div>
        </template>
      </UAlert>
      
      <UAlert
        v-if="compileError"
        color="error"
        variant="soft"
        icon="i-lucide-triangle-alert"
        title="Compilation Error"
        :ui="{ description: 'font-mono text-xs whitespace-pre-wrap' }"
        :description="compileError"
      />

      
      <div v-else class="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-4">
        
        <div
          class="flex flex-col min-h-0 border border-default rounded-md overflow-hidden bg-default"
        >
          <div
            class="h-10 px-3 bg-muted/60 border-b border-default flex items-center justify-between gap-2 shrink-0"
          >
            <span class="font-mono text-xs font-bold text-toned truncate">
              1. Generated DIMACS CNF
            </span>
            <div class="flex items-center gap-1.5">
              <UButton
                color="neutral"
                variant="outline"
                size="xs"
                :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
                :label="copied ? 'Copied!' : 'Copy'"
                class="font-mono"
                @click="handleCopyDimacs"
              />
              <UButton
                color="neutral"
                variant="outline"
                size="xs"
                icon="i-lucide-download"
                label="Download .cnf"
                class="font-mono"
                @click="handleDownloadDimacs"
              />
            </div>
          </div>

          <textarea
            :value="dimacs"
            readonly
            spellcheck="false"
            class="flex-1 w-full p-3.5 font-mono text-xs leading-relaxed bg-default text-default resize-none border-none outline-none"
          />
        </div>
        
        <div
          class="flex flex-col min-h-0 border border-default rounded-md overflow-hidden bg-default"
        >
          <div
            class="h-10 px-3 bg-muted/60 border-b border-default flex items-center justify-between shrink-0"
          >
            <span class="font-mono text-xs font-bold text-toned truncate">
              2. External Solver Output (Paste here)
            </span>
          </div>

          <textarea
            v-model="solverOutputText"
            :placeholder="OUTPUT_PLACEHOLDER"
            spellcheck="false"
            class="flex-1 w-full p-3.5 font-mono text-xs leading-relaxed bg-default text-default resize-none border-none outline-none"
          />
        </div>
      </div>
    </template>

    <template #footer>
      <span class="font-mono text-xs font-semibold text-error">
        {{ parseError }}
      </span>

      <div class="flex items-center gap-2 ml-auto">
        <UButton color="neutral" variant="outline" label="Cancel" @click="emit('close')" />
        <UButton
          color="primary"
          variant="solid"
          icon="i-lucide-check"
          label="Show Result"
          :disabled="Boolean(compileError)"
          @click="handleApplyResult"
        />
      </div>
    </template>
  </UModal>
</template>
