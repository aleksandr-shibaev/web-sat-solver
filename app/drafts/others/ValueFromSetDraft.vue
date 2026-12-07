<script setup>
import { ref, computed } from 'vue'
import ValueFromSetNotes from './ValueFromSetNotes.vue'

const emit = defineEmits(['copy-code'])

const PENALTY_01 = 0
const PENALTY_NX = 3
const PENALTY_XX = 4

const PRESETS = Array.of(
  {
    label: 'Fibonacci (target penalty = 32)',
    values: '2 3 5 8 13 21 34 55',
    targetPenalty: 32,
    exact: true
  },
  {
    label: 'Fibonacci 10 (penalty <= 51)',
    values: '2 3 5 8 13 21 34 55 89 144',
    targetPenalty: 51
  },
  {
    label: 'Fibo + Squares 14 (penalty <= 65)',
    values: '2 3 5 8 13 21 34 55 89 144 9 16 25 36',
    targetPenalty: 65
  },
  {
    label: 'Fibo + Squares 19 (penalty <= 88)',
    values: '2 3 5 8 13 21 34 55 89 144 9 16 25 36 49 64 81 100 121',
    targetPenalty: 88
  },
  {
    label: 'Catalan Numbers (penalty <= 126)',
    values: '1 2 5 14 42 132 429 1430 4862 16796 58786 208012',
    targetPenalty: 126
  },
  {
    label: 'Primes 131..251 (penalty <= 95)',
    values:
      '131 137 139 149 151 157 163 167 173 179 181 191 193 197 199 211 223 227 229 233 239 241 251',
    targetPenalty: 95
  },
  {
    label: 'Powers of 2 (penalty <= 97)',
    values: '1 2 4 8 16 32 64 128 256 512 1024 2048 4096',
    targetPenalty: 97
  },
  {
    label: 'Squares 1..256 (penalty <= 78)',
    values: '1 4 9 16 25 36 49 64 81 100 121 144 169 196 225 256',
    targetPenalty: 78
  },
  {
    label: 'Lucas Numbers (penalty <= 106)',
    values: '2 1 3 4 7 11 18 29 47 76 123 199 322 521 843 1364',
    targetPenalty: 106
  },
  {
    label: 'Carmichael Numbers (penalty <= 94)',
    values: '561 1105 1729 2465 2821 6601 8911 10585 15841 29341',
    targetPenalty: 94
  }
)

const varNameInput = ref('x')
const valuesInput = ref(PRESETS.at(0).values)
const prefixInput = ref('t')
const startIndexInput = ref('0')

const bitSize = ref(0)
const differBits = ref(0)
const varSymbol = ref('t')
const xSymbol = ref('x')
const varIndex = ref(0)
const totalPenalty = ref(0)

const nodes = ref(Array.of())
const selectedIds = ref(Array.of())
const history = ref(Array.of())
const singleVars = ref(Array.of())
const codeLines = ref(Array.of())

function toTwosComplementBits(num, width) {
  const val = BigInt(num)
  const mod = 1n << BigInt(width)
  const normalized = val < 0n ? mod + val : val
  const bin = normalized.toString(2).padStart(width, '0')
  return bin.slice(-width).split('')
}

function mergeTwoBitVectors(b0, b1) {
  const merged = Array.of()
  let penalty = 0
  for (let i = 0; i < b0.length; i++) {
    const pair = `${b0[i]}${b1[i]}`
    switch (pair) {
      case '00':
        merged.push('0')
        break
      case '11':
        merged.push('1')
        break
      case '01':
      case '10':
        merged.push('x')
        penalty += PENALTY_01
        break
      case 'x0':
      case 'x1':
      case '0x':
      case '1x':
        merged.push('x')
        penalty += PENALTY_NX
        break
      case 'xx':
        merged.push('x')
        penalty += PENALTY_XX
        break
      default:
        merged.push('x')
    }
  }
  return { b: merged, penalty }
}

const bitIndexes = computed(() => {
  const arr = Array.of()
  for (let i = bitSize.value - 1; i >= 0; i--) {
    arr.push(i)
  }
  return arr
})

const visibleNodes = computed(() => nodes.value.filter((n) => !n.hidden))

const headerExpression = computed(() => {
  const initialTokens = nodes.value.filter((n) => n.prev1 === undefined).map((n) => n.d)
  return `${xSymbol.value} ?= ${initialTokens.join(' ')}`
})

const activeChallenge = computed(() => {
  const normalized = String(valuesInput.value || '')
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
    .join(' ')
  return PRESETS.find((p) => p.values === normalized) || null
})

const completionResult = computed(() => {
  if (visibleNodes.value.length > 0 || nodes.value.length === 0) {
    return null
  }
  const challenge = activeChallenge.value
  if (!challenge) {
    return {
      isWorse: false,
      text: `Tree complete! Final total penalty: ${totalPenalty.value}.`
    }
  }

  const target = challenge.targetPenalty
  const actual = totalPenalty.value

  if (actual > target) {
    return {
      isWorse: true,
      text: `Tree complete, but penalty ${actual} is worse than target (${challenge.exact ? `= ${target}` : `<= ${target}`}). Use Back or Generate to try a better pairing.`
    }
  }

  if (actual < target) {
    return {
      isWorse: false,
      text: `New record! Final penalty ${actual} beats target (${challenge.exact ? `= ${target}` : `<= ${target}`})!`
    }
  }

  return {
    isWorse: false,
    text: `Target achieved! Final total penalty: ${actual} (${challenge.exact ? `= ${target}` : `<= ${target}`}).`
  }
})

const pairPreview = computed(() => {
  if (selectedIds.value.length !== 2) return null
  const n0 = nodes.value.find((n) => n.id === selectedIds.value.at(0))
  const n1 = nodes.value.find((n) => n.id === selectedIds.value.at(1))
  if (!n0 || !n1) return null
  const merged = mergeTwoBitVectors(n0.b, n1.b)
  return {
    n0,
    n1,
    b: merged.b,
    penalty: merged.penalty
  }
})

const singlePreview = computed(() => {
  if (selectedIds.value.length !== 1) return null
  const n0 = nodes.value.find((n) => n.id === selectedIds.value.at(0))
  if (!n0) return null
  let p = differBits.value
  for (let i = 0; i < n0.b.length; i++) {
    if (n0.b[i] === 'x') p++
  }
  if (singleVars.value.length !== 1 && singleVars.value.length !== 2) {
    p += 1
  }
  return {
    n0,
    penalty: p
  }
})

const generatedCode = computed(() => {
  if (nodes.value.length === 0) return ''
  const lines = Array.of(
    `size ${bitSize.value} 0`,
    '',
    `// ${headerExpression.value}`,
    '// begin ?='
  )
  if (singleVars.value.length > 0) {
    lines.push(singleVars.value.join(' || '))
  }
  for (const l of codeLines.value) {
    lines.push(l)
  }
  return lines.join('\n')
})

function initWorkspace() {
  const tokens = String(valuesInput.value || '')
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)

  if (tokens.length === 0) return

  xSymbol.value = String(varNameInput.value || 'x').trim() || 'x'
  varSymbol.value = String(prefixInput.value || 't').trim() || 't'
  const parsedIdx = Number(startIndexInput.value)
  varIndex.value = Number.isNaN(parsedIdx) ? 0 : Math.floor(parsedIdx)

  let maxBits = 1
  let allPositive = true

  for (const tok of tokens) {
    const num = Number(tok)
    if (!Number.isNaN(num)) {
      const len = Math.abs(Math.trunc(num)).toString(2).length
      if (num < 0) allPositive = false
      if (len > maxBits) maxBits = len
    }
  }

  if (!allPositive) {
    maxBits += 1
  }

  bitSize.value = maxBits
  const built = tokens.map((tok, idx) => {
    const num = Number(tok)
    const bits = Number.isNaN(num)
      ? Array(maxBits).fill('x')
      : toTwosComplementBits(Math.trunc(num), maxBits)
    return {
      id: idx,
      d: tok,
      b: bits,
      hidden: false
    }
  })

  let diff = 0
  for (let bitIdx = 0; bitIdx < maxBits; bitIdx++) {
    const firstBit = built.at(0).b[bitIdx]
    for (let j = 1; j < built.length; j++) {
      if (built[j].b[bitIdx] !== firstBit) {
        diff++
        break
      }
    }
  }

  differBits.value = diff
  nodes.value = built
  selectedIds.value = Array.of()
  history.value = Array.of()
  singleVars.value = Array.of()
  codeLines.value = Array.of()
  totalPenalty.value = 0
}

function applyPreset(preset) {
  valuesInput.value = preset.values
  initWorkspace()
}

function toggleSelectNode(id) {
  const idx = selectedIds.value.indexOf(id)
  if (idx >= 0) {
    selectedIds.value.splice(idx, 1)
  } else if (selectedIds.value.length < 2) {
    selectedIds.value.push(id)
  }
}

function handleAddPair() {
  if (!pairPreview.value) return
  const { n0, n1, b, penalty } = pairPreview.value

  varIndex.value += 1
  const bv = `${varSymbol.value}${varIndex.value}`

  varIndex.value += 1
  let nv = `${varSymbol.value}${varIndex.value}`

  const isLast = visibleNodes.value.length === 2 && singleVars.value.length === 0
  if (isLast) {
    nv = xSymbol.value
  }

  totalPenalty.value += penalty
  let line = `${bv} ? ${n0.d} : ${n1.d} = ${nv}`
  if (isLast) {
    line += `\n// penalty: ${totalPenalty.value}\n// end ?=`
  }

  n0.hidden = true
  n1.hidden = true

  const newNodeId = nodes.value.length
  nodes.value.push({
    id: newNodeId,
    d: nv,
    b,
    prev1: n0.d,
    prev2: n1.d,
    hidden: isLast
  })

  codeLines.value.push(line)
  history.value.push({
    type: 'pair',
    id0: n0.id,
    id1: n1.id,
    createdId: newNodeId,
    penalty
  })
  selectedIds.value = Array.of()
}

function handleAddSingle() {
  if (!singlePreview.value) return
  const { n0, penalty } = singlePreview.value

  varIndex.value += 1
  const bv = `${varSymbol.value}${varIndex.value}`

  const isLast = visibleNodes.value.length === 1
  totalPenalty.value += penalty

  let line = `${bv} ? ${n0.d} = ${xSymbol.value}`
  if (isLast) {
    line += `\n// penalty: ${totalPenalty.value}\n// end ?=`
  }

  n0.hidden = true
  singleVars.value.push(bv)
  codeLines.value.push(line)
  history.value.push({
    type: 'single',
    id0: n0.id,
    penalty
  })
  selectedIds.value = Array.of()
}

function handleBack() {
  if (history.value.length === 0) return
  const step = history.value.pop()

  totalPenalty.value -= step.penalty
  codeLines.value.pop()

  if (step.type === 'single') {
    const n0 = nodes.value.find((n) => n.id === step.id0)
    if (n0) n0.hidden = false
    singleVars.value.pop()
    varIndex.value -= 1
  } else {
    const n0 = nodes.value.find((n) => n.id === step.id0)
    const n1 = nodes.value.find((n) => n.id === step.id1)
    if (n0) n0.hidden = false
    if (n1) n1.hidden = false
    nodes.value.pop()
    varIndex.value -= 2
  }

  selectedIds.value = Array.of()
}

function handleCopyGenerated() {
  if (!generatedCode.value) return
  emit('copy-code', generatedCode.value)
}

initWorkspace()
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="text-sm text-toned leading-relaxed">
      Build a compact ternary condition tree for <code>x ?= values</code> by pairing numbers that
      share the most identical bits. Each bit position adds a clause penalty: <code>0</code> for two
      constants (<code>0</code> or <code>1</code>), <code>3</code> when pairing a constant with
      <code>x</code>, and <code>4</code> for <code>x</code> with <code>x</code>.
    </p>
    
    <div class="flex flex-col items-start gap-1.5">
      <span class="font-mono text-xs font-bold text-muted">Challenges:</span>
      <div class="flex flex-wrap gap-1.5">
        <UButton
          v-for="preset in PRESETS"
          :key="preset.label"
          color="neutral"
          variant="outline"
          size="xs"
          :label="preset.label"
          class="font-mono"
          @click="applyPreset(preset)"
        />
      </div>
    </div>
    
    <div class="border border-default rounded-md bg-default overflow-hidden">
      <div
        class="px-3.5 py-2.5 bg-muted/60 border-b border-default flex flex-wrap items-end justify-between gap-3"
      >
        <div class="flex flex-wrap items-end gap-2.5 flex-1">
          <UFormField label="var name" :ui="{ label: 'font-mono text-xs font-bold' }">
            <UInput v-model="varNameInput" type="text" size="xs" class="w-16 font-mono" />
          </UFormField>

          <UFormField
            label="values"
            class="flex-1 min-w-52"
            :ui="{ label: 'font-mono text-xs font-bold' }"
          >
            <UInput v-model="valuesInput" type="text" size="xs" class="w-full font-mono" />
          </UFormField>

          <UFormField label="prefix" :ui="{ label: 'font-mono text-xs font-bold' }">
            <UInput v-model="prefixInput" type="text" size="xs" class="w-16 font-mono" />
          </UFormField>

          <UFormField label="index start" :ui="{ label: 'font-mono text-xs font-bold' }">
            <UInput
              v-model="startIndexInput"
              type="text"
              inputmode="numeric"
              size="xs"
              class="w-16 font-mono"
            />
          </UFormField>
        </div>

        <UButton
          color="primary"
          variant="solid"
          size="sm"
          icon="i-lucide-sparkles"
          label="Generate"
          @click="initWorkspace"
        />
      </div>
      
      <div class="flex flex-col gap-3 p-3.5 sm:p-4 bg-default">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-default">
          <code class="font-mono text-xs sm:text-sm text-highlighted">{{ headerExpression }}</code>
          <UBadge
            color="primary"
            variant="subtle"
            size="sm"
            class="font-mono"
            :label="`Total penalty: ${totalPenalty}`"
          />
        </div>
        
        <div v-if="bitIndexes.length > 0" class="flex items-center gap-3.5 px-1.5 font-mono">
          <div class="inline-flex gap-0.5">
            <span
              v-for="bIdx in bitIndexes"
              :key="`idx-${bIdx}`"
              class="w-5.5 h-5.5 inline-flex items-center justify-center text-[11px] font-bold text-muted"
            >
              {{ bIdx }}
            </span>
          </div>
          <span class="text-xs text-muted">bit index</span>
        </div>
        
        <div class="flex flex-col gap-1 overflow-x-auto">
          <button
            v-for="node in visibleNodes"
            :key="node.id"
            type="button"
            :class="[
              'flex items-center gap-3.5 px-1.5 py-1 rounded border text-left font-mono text-xs cursor-pointer transition-colors',
              selectedIds.includes(node.id)
                ? 'bg-sky-100 border-sky-400'
                : 'bg-transparent border-transparent hover:bg-slate-50 hover:border-slate-300'
            ]"
            @click="toggleSelectNode(node.id)"
          >
            <div class="inline-flex gap-0.5 shrink-0">
              <span
                v-for="(bit, bPos) in node.b"
                :key="`${node.id}-${bPos}`"
                :class="[
                  'w-5.5 h-5.5 inline-flex items-center justify-center border font-bold text-xs',
                  bit === 'x'
                    ? 'bg-amber-100 text-amber-700 border-amber-300'
                    : bit === '1'
                      ? 'bg-blue-50 text-blue-700 border-slate-300'
                      : 'bg-slate-50 text-slate-600 border-slate-300'
                ]"
              >
                {{ bit }}
              </span>
            </div>

            <span class="text-highlighted whitespace-nowrap">
              <strong>{{ node.d }}</strong>
              <span v-if="node.prev1 !== undefined" class="text-toned ml-1.5">
                ({{ node.prev1 }}, {{ node.prev2 }})
              </span>
            </span>
          </button>

          <UAlert
            v-if="completionResult"
            :color="completionResult.isWorse ? 'warning' : 'success'"
            variant="subtle"
            :icon="completionResult.isWorse ? 'i-lucide-triangle-alert' : 'i-lucide-check-circle-2'"
            :ui="{ description: 'font-mono text-xs' }"
            :description="completionResult.text"
          />
        </div>
        
        <div
          class="flex flex-wrap items-center justify-between gap-3 p-3 bg-muted/50 border border-default rounded-md"
        >
          <div class="flex flex-col gap-1 font-mono text-xs text-highlighted">
            <template v-if="pairPreview">
              <div>
                <span class="text-toned mr-1.5">Pair:</span>
                <code>{{ pairPreview.n0.b.join('') }}</code> ({{ pairPreview.n0.d }}) +
                <code>{{ pairPreview.n1.b.join('') }}</code> ({{ pairPreview.n1.d }})
              </div>
              <div>
                <span class="text-toned mr-1.5">Merged:</span>
                <code class="font-bold text-primary">{{ pairPreview.b.join('') }}</code>
                · Step penalty: <strong>+{{ pairPreview.penalty }}</strong>
              </div>
            </template>

            <template v-else-if="singlePreview">
              <div>
                <span class="text-toned mr-1.5">Single:</span>
                <code>{{ singlePreview.n0.b.join('') }}</code> ({{ singlePreview.n0.d }})
              </div>
              <div>
                <span class="text-toned mr-1.5">Step penalty:</span>
                <strong>+{{ singlePreview.penalty }}</strong>
              </div>
            </template>

            <div v-else class="text-muted">
              Click <strong>1</strong> or <strong>2</strong> bit rows above to preview merge &amp;
              clause penalty.
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <UButton
              color="neutral"
              variant="outline"
              size="xs"
              icon="i-lucide-undo-2"
              label="Back"
              :disabled="history.length === 0"
              class="font-mono"
              @click="handleBack"
            />
            <UButton
              color="primary"
              :variant="selectedIds.length === 2 ? 'soft' : 'outline'"
              size="xs"
              icon="i-lucide-git-merge"
              label="Add pair"
              :disabled="selectedIds.length !== 2"
              class="font-mono"
              @click="handleAddPair"
            />
            <UButton
              color="primary"
              :variant="selectedIds.length === 1 ? 'soft' : 'outline'"
              size="xs"
              icon="i-lucide-corner-down-right"
              label="Add single"
              :disabled="selectedIds.length !== 1"
              class="font-mono"
              @click="handleAddSingle"
            />
          </div>
        </div>
      </div>
    </div>
    
    <div v-if="generatedCode" class="border border-default rounded-md bg-default overflow-hidden">
      <div
        class="px-3.5 py-2 bg-muted/60 border-b border-default flex items-center justify-between gap-2"
      >
        <span class="font-mono text-xs font-bold text-highlighted">Generated .eproto Code</span>
        <UButton
          color="neutral"
          variant="outline"
          size="xs"
          icon="i-lucide-arrow-right"
          label="Copy Code"
          class="font-mono"
          @click="handleCopyGenerated"
        />
      </div>

      <pre
        class="m-0 p-3.5 font-mono text-xs leading-relaxed text-default bg-default overflow-x-auto"
        >{{ generatedCode }}</pre>
    </div>

    <ValueFromSetNotes />
  </div>
</template>
