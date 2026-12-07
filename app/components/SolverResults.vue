<script setup>
import { highlightCode } from '../utils/highlight.js'

const MAX_DETAIL_LINES = 10000
const IGNORED_RESULT_KEYS = new Set([
  'code',
  'generatorCode',
  'format',
  'generatorFormat',
  '_timing'
])

const props = defineProps({
  data: { type: Object, default: null }
})

const highlight = (text) => highlightCode(String(text ?? ''))

const isExpanded = ref(true)
const showDetails = ref(false)

watch(
  () => props.data,
  (newVal) => {
    if (newVal) {
      isExpanded.value = true
      showDetails.value = false
    }
  }
)

function setExpanded(value) {
  isExpanded.value = Boolean(value)
}

defineExpose({ setExpanded })

function formatEquationLine(lineTokens, results) {
  let substitutedHtml = ''
  let rightSideText = ''

  for (const rawToken of lineTokens) {
    const token = String(rawToken)
    const computedValue = results[token]
    const leftTokenText = computedValue === undefined ? `${token} ` : ` ${computedValue} `

    rightSideText += `${token} `
    substitutedHtml += highlightCode(leftTokenText)
  }

  return {
    substitutedHtml,
    original: rightSideText.replace(/\s+/g, ' ').trim()
  }
}

const formattedEquations = computed(() => {
  const tokensLines = props.data?.tokensLines
  if (!Array.isArray(tokensLines) || tokensLines.length === 0) return []

  const rawLines = toRaw(tokensLines)
  const rawResults = toRaw(props.data.inputVarsResults) || {}

  return rawLines.map((line) => formatEquationLine(toRaw(line) || [], rawResults))
})

function normalizeDetailSection(key, val) {
  if (typeof val === 'string') {
    return {
      key,
      label: `${key}(${val.length === 0 ? 0 : 1})`,
      isPre: true,
      lines: val.length === 0 ? [] : [val]
    }
  }

  if (Array.isArray(val)) {
    const limit = Math.min(val.length, MAX_DETAIL_LINES)
    const lines = []
    for (let i = 0; i < limit; i++) {
      const item = val[i]
      if (Array.isArray(item)) {
        lines.push(item.join(' '))
      } else if (typeof item === 'object' && item !== null) {
        lines.push(JSON.stringify(item))
      } else {
        lines.push(String(item))
      }
    }
    if (val.length > MAX_DETAIL_LINES) lines.push('...')

    return { key, label: `${key}(${val.length})`, isPre: false, lines }
  }

  if (typeof val === 'object') {
    const entries = Object.entries(val)
    const limit = Math.min(entries.length, MAX_DETAIL_LINES)
    const lines = []
    for (let i = 0; i < limit; i++) {
      const [k, v] = entries[i]
      lines.push(`${k}: ${v}`)
    }
    if (entries.length > MAX_DETAIL_LINES) lines.push('...')

    return { key, label: `${key}(${entries.length})`, isPre: false, lines }
  }

  return null
}

const detailSections = computed(() => {
  if (!props.data || typeof props.data !== 'object') return []

  const rawData = toRaw(props.data)
  const sections = []

  for (const key of Object.keys(rawData)) {
    if (IGNORED_RESULT_KEYS.has(key)) continue
    const val = rawData[key]
    if (val === undefined || val === null) continue

    const section = normalizeDetailSection(key, val)
    if (section) sections.push(section)
  }

  return sections
})
</script>

<template>
  <div
    v-if="data && isExpanded"
    id="results"
    class="mx-4 sm:mx-6 mt-4 mb-10 space-y-4 scroll-mt-14"
  >
    <!-- Execution Timing Bar -->
    <UAlert
      v-if="data._timing"
      :color="data.isCrashError ? 'error' : 'neutral'"
      variant="subtle"
      icon="i-lucide-clock"
      :ui="{ description: 'font-mono text-xs' }"
      :description="`Started at ${data._timing.startedAt}; ended at ${data._timing.endedAt}; duration: ${data._timing.duration}ms`"
    />

    <!-- Compilation or Solver Error -->
    <UAlert
      v-if="data.isCrashError"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      title="Solver / Compilation Error"
      :ui="{ description: 'font-mono text-xs whitespace-pre-wrap' }"
      :description="data.message"
    />

    <!-- Standard Solver Output -->
    <div v-else class="space-y-4">
      <!-- Generator Mode -->
      <div v-if="data.generatorCode || data.code" class="space-y-3 pb-4 border-b border-default">
        <template v-if="data.generatorFormat">
          <div class="text-sm font-semibold text-highlighted">Result:</div>
          <pre
            class="p-3 bg-muted/60 border border-default rounded-md overflow-x-auto font-mono text-sm font-bold text-primary"
          ><code>{{ data.generatorFormat }}</code></pre>
        </template>

        <template v-if="data.generatorCode || data.code">
          <div class="text-sm font-semibold text-highlighted">Code:</div>
          <pre
            class="p-3.5 bg-muted/60 border border-default rounded-md overflow-x-auto font-mono text-sm leading-relaxed"
          ><code v-html="highlight(data.generatorCode || data.code)" /></pre>
        </template>

        <div class="text-sm font-semibold text-highlighted pt-2 border-t border-default">
          Equation solver result:
        </div>
      </div>

      <!-- Execution Status Badge -->
      <div>
        <UBadge
          v-if="data.results === false"
          color="error"
          variant="subtle"
          size="lg"
          icon="i-lucide-x-circle"
          label="Result: False"
          class="font-mono font-bold"
        />
        <UBadge
          v-else-if="data.isSolve === false"
          color="info"
          variant="subtle"
          size="lg"
          icon="i-lucide-info"
          label="Result is not computed"
          class="font-mono font-bold"
        />
        <UBadge
          v-else
          color="success"
          variant="subtle"
          size="lg"
          icon="i-lucide-check-circle-2"
          label="Result: True"
          class="font-mono font-bold"
        />
      </div>

      <!-- 3-SAT Metrics -->
      <div v-if="data.sat3Stats" class="space-y-1.5">
        <div class="text-xs font-semibold uppercase tracking-wider text-muted">3-SAT</div>
        <div
          class="bg-muted/50 border border-default rounded-md px-3.5 py-2.5 font-mono text-sm space-y-1"
        >
          <div>
            <span class="text-variable font-bold mr-2">vars:</span>
            <span class="font-semibold">{{ data.sat3Stats.varsCount ?? '(empty)' }}</span>
          </div>
          <div>
            <span class="text-variable font-bold mr-2">clauses:</span>
            <span class="font-semibold">{{ data.sat3Stats.clausesCount ?? '(empty)' }}</span>
          </div>
        </div>
      </div>

      <!-- Format Output -->
      <div v-if="Array.isArray(data.format) && data.format.length > 0" class="space-y-1.5">
        <div class="text-xs font-semibold uppercase tracking-wider text-muted">Format</div>
        <pre
          class="p-3 bg-muted/50 border border-default rounded-md overflow-x-auto font-mono text-sm font-bold text-primary"
        ><code>{{ data.format.join('\n') }}</code></pre>
      </div>

      <!-- Binary Search Steps -->
      <div v-if="data.binarySearchSteps?.length > 0" class="space-y-1.5">
        <div class="text-xs font-semibold uppercase tracking-wider text-muted">
          binarySearchSteps
        </div>
        <div class="bg-muted/50 border border-default rounded-md p-3 font-mono text-sm space-y-1.5">
          <div v-for="(step, idx) in data.binarySearchSteps" :key="idx">
            <code class="whitespace-pre-wrap" v-html="highlight(step)" />
          </div>
        </div>
      </div>

      <!-- Computed Variables (Results) -->
      <div v-if="data.results === false || data.inputVarsResults" class="space-y-1.5">
        <div class="text-xs font-semibold uppercase tracking-wider text-muted">Results</div>
        <div
          class="bg-muted/50 border border-default rounded-md px-3.5 py-2.5 font-mono text-sm space-y-1"
        >
          <div v-if="data.results === false">False</div>
          <template v-else>
            <div v-if="Object.keys(data.inputVarsResults).length === 0" class="text-muted">
              (empty)
            </div>
            <div v-for="(val, varName) in data.inputVarsResults" :key="varName">
              <span class="text-variable font-bold mr-2">{{ varName }}:</span>
              <span class="font-semibold" v-html="highlight(val)" />
            </div>
          </template>
        </div>
      </div>

      <!-- Substituted Equations -->
      <div v-if="data.inputVarsResults && formattedEquations.length > 0" class="space-y-1.5">
        <div class="text-xs font-semibold uppercase tracking-wider text-muted">Equations</div>
        <div
          class="bg-muted/50 border border-default rounded-md p-3.5 font-mono text-sm divide-y divide-default overflow-x-auto"
        >
          <div
            v-for="(eq, idx) in formattedEquations"
            :key="idx"
            class="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0"
          >
            <code class="text-comment italic whitespace-pre-wrap">// {{ eq.original }}</code>
            <code class="text-default whitespace-pre-wrap" v-html="eq.substitutedHtml" />
          </div>
        </div>
      </div>

      <!-- Diagnostic Details Accordion -->
      <div class="pt-3 border-t border-default space-y-3">
        <UButton
          color="neutral"
          variant="outline"
          size="sm"
          :trailing-icon="showDetails ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
          label="Details"
          class="font-mono"
          @click="showDetails = !showDetails"
        />

        <UAccordion
          v-if="showDetails"
          :items="detailSections"
          type="multiple"
          :ui="{ trigger: 'font-mono text-xs py-2', content: 'font-mono text-xs' }"
        >
          <template #body="{ item }">
            <div class="max-h-80 overflow-y-auto p-2 bg-muted/40 rounded border border-default">
              <div v-if="item.lines.length === 0" class="text-muted italic">(empty)</div>
              <pre v-else-if="item.isPre" class="whitespace-pre-wrap m-0">{{ item.lines[0] }}</pre>
              <div
                v-for="(line, lIdx) in item.lines"
                v-else
                :key="lIdx"
                class="whitespace-pre-wrap break-all"
              >
                {{ line }}
              </div>
            </div>
          </template>
        </UAccordion>
      </div>
    </div>
  </div>
</template>
