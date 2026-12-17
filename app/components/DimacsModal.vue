<script setup>
import { parseDimacsModel, decodeDimacsResult } from '../../shared/domain/dimacsCodec.js'
import { dimacsToSubsetSum, parseSubsetSumSolution } from '../../shared/domain/subsetSumCodec.js'

const props = defineProps({
  visible: { type: Boolean, default: false },
  dimacsData: { type: Object, default: null },
  compileError: { type: String, default: '' }
})

const emit = defineEmits(['close'])

const isOpen = computed({
  get: () => props.visible,
  set: (val) => {
    if (!val) emit('close')
  }
})

// 'dimacs' | 'subset'
const exportFormat = ref('dimacs')
const solverOutputText = ref('')
const parseError = ref('')
const copied = ref(false)
const decodedResult = ref(null)

const dimacsText = computed(() => props.dimacsData?.dimacs || '')
const stats = computed(() => props.dimacsData?.stats || { varsCount: 0, clausesCount: 0 })
const status = computed(() => props.dimacsData?.status || 'SAT_NEEDED')

const subsetData = computed(() => {
  if (!dimacsText.value || status.value !== 'SAT_NEEDED') return null
  return dimacsToSubsetSum(dimacsText.value)
})

const activeExportText = computed(() =>
  exportFormat.value === 'subset' ? subsetData.value?.text || '' : dimacsText.value
)

const DIMACS_PLACEHOLDER = `Paste the output from any local or online SAT solver here.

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

const SUBSET_PLACEHOLDER = `Paste the Subset Sum solver output here.

Expected format:

s SATISFIABLE
v 1 0 1 0 0 1

Or if unsatisfiable:

s UNSATISFIABLE`

const activePlaceholder = computed(() =>
  exportFormat.value === 'subset' ? SUBSET_PLACEHOLDER : DIMACS_PLACEHOLDER
)

function switchFormat(nextFormat) {
  if (exportFormat.value === nextFormat) return
  exportFormat.value = nextFormat
  solverOutputText.value = ''
  parseError.value = ''
  copied.value = false
  decodedResult.value = null
}

watch(
  () => [props.visible, props.dimacsData],
  ([open, data]) => {
    if (!open) return

    exportFormat.value = 'dimacs'
    solverOutputText.value = ''
    parseError.value = ''
    copied.value = false
    decodedResult.value = null

    if (data?.status === 'UNSAT') {
      decodedResult.value = decodeDimacsResult(data, false)
    } else if (data?.status === 'SOLVED_STATICALLY') {
      decodedResult.value = decodeDimacsResult(data, [])
    }
  },
  { immediate: true }
)

async function handleCopyExport() {
  if (!activeExportText.value) return
  await navigator.clipboard.writeText(activeExportText.value)
  copied.value = true
  setTimeout(() => {
    copied.value = false
  }, 1500)
}

function handleDownloadExport() {
  if (!activeExportText.value) return
  const blob = new Blob([activeExportText.value], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = exportFormat.value === 'subset' ? 'problem.subset' : 'problem.cnf'
  link.click()
  URL.revokeObjectURL(url)
}

function handleShowResult() {
  parseError.value = ''

  if (!solverOutputText.value.trim()) {
    parseError.value = 'Paste the solver output into the right panel first.'
    return
  }

  let parsedModel = null

  if (exportFormat.value === 'subset') {
    const varsCount = subsetData.value?.varsCount ?? stats.value.varsCount
    parsedModel = parseSubsetSumSolution(solverOutputText.value, varsCount)
  } else {
    parsedModel = parseDimacsModel(solverOutputText.value)
  }

  if (parsedModel === null) {
    parseError.value =
      exportFormat.value === 'subset'
        ? 'Could not parse Subset Sum output (expected "s SATISFIABLE" + "v 1 0 1..." or "s UNSATISFIABLE").'
        : 'Could not find any variable assignments (literals) or UNSAT status in output.'
    return
  }

  decodedResult.value = decodeDimacsResult(props.dimacsData, parsedModel)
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
          {{
            exportFormat === 'subset'
              ? 'Subset Sum Reduction & Solver Import'
              : 'DIMACS CNF Export & Solver Import'
          }}
        </span>
        <UBadge
          v-if="!compileError && dimacsData && exportFormat === 'dimacs'"
          color="neutral"
          variant="subtle"
          class="font-mono"
          :label="`${stats.varsCount} vars · ${stats.clausesCount} clauses`"
        />
        <UBadge
          v-else-if="!compileError && subsetData && exportFormat === 'subset'"
          color="neutral"
          variant="subtle"
          class="font-mono"
          :label="`${subsetData.itemsCount} items (${subsetData.varsCount} vars)`"
        />
      </div>
    </template>

    <template #body>
      <UAlert
        v-if="compileError"
        color="error"
        variant="soft"
        icon="i-lucide-triangle-alert"
        title="Compilation Error"
        :ui="{ description: 'font-mono text-xs whitespace-pre-wrap' }"
        :description="compileError"
      />

      <template v-else>
        <UAlert
          v-if="status === 'SAT_NEEDED' && exportFormat === 'dimacs'"
          color="neutral"
          variant="subtle"
          icon="i-lucide-info"
          title="What is DIMACS CNF?"
          :ui="{ description: 'text-xs leading-relaxed space-y-1' }"
        >
          <template #description>
            <p>
              Universal plain-text format understood by almost all SAT solvers (Z3, CaDiCaL,
              MiniSat, and online solvers). Variable names are stored automatically so results
              decode back.
            </p>
            <div class="flex flex-wrap gap-x-4 gap-y-1 text-highlighted pt-1">
              <span><strong>1.</strong> Copy or download CNF from the left panel.</span>
              <span><strong>2.</strong> Run it in any external SAT solver.</span>
              <span>
                <strong>3.</strong> Paste output on the right and click
                <strong>Show Result</strong>.
              </span>
            </div>
          </template>
        </UAlert>

        <UAlert
          v-else-if="status === 'SAT_NEEDED' && exportFormat === 'subset'"
          color="neutral"
          variant="subtle"
          icon="i-lucide-info"
          title="Polynomial Reduction: 3-SAT → Subset Sum"
          :ui="{ description: 'text-xs leading-relaxed space-y-1' }"
        >
          <template #description>
            <p>
              Educational Karp reduction converting CNF clauses into a single Subset Sum instance
              (<code>p subset N Target</code> followed by <code>N</code> integer weights).
            </p>
            <div class="flex flex-wrap gap-x-4 gap-y-1 text-highlighted pt-1">
              <span><strong>1.</strong> Copy or download the Subset Sum instance on the left.</span>
              <span
                ><strong>2.</strong> Solve it externally (returns bitmask
                <code>v 1 0 1...</code>).</span
              >
              <span>
                <strong>3.</strong> Paste the output on the right and click
                <strong>Show Result</strong>.
              </span>
            </div>
          </template>
        </UAlert>

        <UAlert
          v-else-if="status === 'SOLVED_STATICALLY'"
          color="success"
          variant="subtle"
          icon="i-lucide-sparkles"
          title="Solved Statically During Compilation"
          description="All equations were resolved during reduction (0 clauses generated). No external SAT solver run is needed."
        />

        <div
          v-if="status !== 'SAT_NEEDED' && decodedResult"
          class="flex-1 min-h-0 flex flex-col border border-default rounded-md overflow-hidden bg-default"
        >
          <div
            class="h-10 px-3 bg-muted/60 border-b border-default flex items-center justify-between shrink-0"
          >
            <span class="font-mono text-xs font-bold text-toned"> Decoded Result </span>
          </div>

          <div class="flex-1 overflow-y-auto p-4 font-mono text-sm">
            <div v-if="!decodedResult.isSat" class="text-error font-semibold">
              false (UNSATISFIABLE)
            </div>

            <div v-else class="space-y-3">
              <ul v-if="decodedResult.formatted.length" class="space-y-1 text-highlighted">
                <li v-for="(line, idx) in decodedResult.formatted" :key="idx">
                  {{ line }}
                </li>
              </ul>

              <ul v-if="Object.keys(decodedResult.vars).length" class="space-y-1 text-default">
                <li v-for="item in decodedResult.entries" :key="item.name">
                  <span class="text-toned">{{ item.name }}</span> {{ item.operator }}
                  <span class="font-semibold text-highlighted">{{ item.value }}</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div
          v-else-if="status === 'SAT_NEEDED'"
          class="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div
            class="flex flex-col min-h-0 border border-default rounded-md overflow-hidden bg-default"
          >
            <div
              class="h-10 px-3 bg-muted/60 border-b border-default flex items-center justify-between gap-2 shrink-0"
            >
              <div class="flex items-center gap-1 min-w-0">
                <UButton
                  :color="exportFormat === 'dimacs' ? 'primary' : 'neutral'"
                  :variant="exportFormat === 'dimacs' ? 'soft' : 'ghost'"
                  size="xs"
                  label="DIMACS CNF"
                  class="font-mono"
                  @click="switchFormat('dimacs')"
                />
                <UButton
                  :color="exportFormat === 'subset' ? 'primary' : 'neutral'"
                  :variant="exportFormat === 'subset' ? 'soft' : 'ghost'"
                  size="xs"
                  label="To SubsetSum"
                  class="font-mono"
                  @click="switchFormat('subset')"
                />
              </div>

              <div class="flex items-center gap-1.5 shrink-0">
                <UButton
                  color="neutral"
                  variant="outline"
                  size="xs"
                  :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
                  :label="copied ? 'Copied!' : 'Copy'"
                  class="font-mono"
                  @click="handleCopyExport"
                />
                <UButton
                  color="neutral"
                  variant="outline"
                  size="xs"
                  icon="i-lucide-download"
                  :label="exportFormat === 'subset' ? 'Download .subset' : 'Download .cnf'"
                  class="font-mono"
                  @click="handleDownloadExport"
                />
              </div>
            </div>

            <textarea
              :value="activeExportText"
              readonly
              spellcheck="false"
              class="flex-1 w-full p-3.5 font-mono text-xs leading-relaxed bg-default text-default resize-none border-none outline-none"
            />
          </div>

          <div
            class="flex flex-col min-h-0 border border-default rounded-md overflow-hidden bg-default"
          >
            <div
              class="h-10 px-3 bg-muted/60 border-b border-default flex items-center justify-between gap-2 shrink-0"
            >
              <span class="font-mono text-xs font-bold text-toned truncate">
                {{
                  decodedResult
                    ? '2. Decoded Result'
                    : exportFormat === 'subset'
                      ? '2. Subset Sum Solver Output (Paste here)'
                      : '2. External Solver Output (Paste here)'
                }}
              </span>

              <UButton
                v-if="decodedResult"
                color="neutral"
                variant="outline"
                size="xs"
                icon="i-lucide-arrow-left"
                label="Back to Output"
                class="font-mono"
                @click="decodedResult = null"
              />
            </div>

            <textarea
              v-if="!decodedResult"
              v-model="solverOutputText"
              :placeholder="activePlaceholder"
              spellcheck="false"
              class="flex-1 w-full p-3.5 font-mono text-xs leading-relaxed bg-default text-default resize-none border-none outline-none"
            />

            <div v-else class="flex-1 overflow-y-auto p-4 font-mono text-sm">
              <div v-if="!decodedResult.isSat" class="text-error font-semibold">
                false (UNSATISFIABLE)
              </div>

              <div v-else class="space-y-4">
                <ul v-if="decodedResult.formatted.length" class="space-y-1 text-highlighted">
                  <li v-for="(line, idx) in decodedResult.formatted" :key="idx">
                    {{ line }}
                  </li>
                </ul>

                <ul v-if="Object.keys(decodedResult.vars).length" class="space-y-1 text-default">
                  <li v-for="item in decodedResult.entries" :key="item.name">
                    <span class="text-toned">{{ item.name }}</span> {{ item.operator }}
                    <span class="font-semibold text-highlighted">{{ item.value }}</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </template>
    </template>

    <template #footer>
      <span class="font-mono text-xs font-semibold text-error">
        {{ parseError }}
      </span>

      <div class="flex items-center gap-2 ml-auto">
        <UButton
          color="neutral"
          variant="outline"
          :label="status === 'SAT_NEEDED' && !decodedResult ? 'Cancel' : 'Close'"
          @click="emit('close')"
        />
        <UButton
          v-if="status === 'SAT_NEEDED' && !decodedResult"
          color="primary"
          variant="solid"
          icon="i-lucide-check"
          label="Show Result"
          :disabled="Boolean(compileError)"
          @click="handleShowResult"
        />
      </div>
    </template>
  </UModal>
</template>
