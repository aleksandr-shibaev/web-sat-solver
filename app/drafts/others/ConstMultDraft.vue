<script setup>
import { MultiplicationByConstant } from './MultiplicationByConstant.min.js'
import { RationalNumber } from './RationalNumber.min.js'
import ConstMultNotes from './ConstMultNotes.vue'

const emit = defineEmits(['copy-code'])

const BENCHMARK_NUMBERS = [
  '25096180',
  '78438221',
  '98917460',
  '49166177',
  '89144082',
  '329109441937',
  '219733635465',
  '5602748214914973',
  '6444661091042628',
  '4049115120024166',
  '2065419584831789',
  '8569749169430443',
  '535930666815995059905042',
  '953024166956485713573359',
  '37708633701793778394607',
  '33665372246378401925350535333907',
  '874886859668289046753183581688097006927026993',
  '43560648553948912840198145489300880646383971942449141604',
  '841214140731698510766020132092473662964959734258415104637935928617287325782828',
  '11841214140731698510766020132092473662456554964959734258415103466434523324463793592861728732578282811',
  '118412141407316985107660245634301320964421473662456554964959734258415103466434523324463793592861728732578282811'
]

const PRESETS = [
  { label: '333', value: '333' },
  { label: '25096180 (4 ops)', value: '25096180' },
  { label: '329109441937 (8 ops)', value: '329109441937' },
  { label: '128-bit Constant (20 ops)', value: '33665372246378401925350535333907' },
  {
    label: '380-bit Constant (60 ops)',
    value:
      '118412141407316985107660245634301320964421473662456554964959734258415103466434523324463793592861728732578282811'
  }
]

const numberInput = ref('333')
const configsInput = ref('5 5 3000')
const varNameInput = ref('x')
const resultVarInput = ref('r')

const outputText = ref('')
const logText = ref('')
const errorText = ref('')
const lastAdditionsCount = ref(null)

function buildSettingsObject() {
  const parts = String(configsInput.value || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  return {
    multByConstSubtract: parts[0] !== undefined ? Number(parts[0]) : 5,
    multByConstDivide: parts[1] !== undefined ? Number(parts[1]) : 5,
    multByConstDivideTop: parts[2] !== undefined ? Number(parts[2]) : 3000
  }
}

function handleGenerate() {
  errorText.value = ''
  const rawNum = String(numberInput.value || '').trim()

  if (!rawNum) {
    handleRunBenchmarks()
    return
  }

  try {
    const big = BigInt(rawNum)
    if (big <= 0n) {
      errorText.value = 'Enter a positive integer (or leave empty to run all 21 benchmarks).'
      return
    }

    const size = 2 * big.toString(2).length
    RationalNumber.setBitSizeFraction(0)
    RationalNumber.setBitSizeInteger(size, false)

    const rn = new RationalNumber(rawNum, false)
    const vName = String(varNameInput.value || 'x').trim() || 'x'
    const rName = String(resultVarInput.value || 'r').trim() || 'r'

    let temp = 0
    const getNewVar = () => {
      temp++
      return `t${temp}`
    }

    const mbc = new MultiplicationByConstant(buildSettingsObject())
    const equations = mbc.generateEquations(false, rn, vName, getNewVar, rName)
    const addCount = mbc.countAdditions(equations)

    const lines = [
      '/*',
      '  Equation:',
      `  ${rn} * ${vName} = ${rName}`,
      `  Addition count: ${addCount}`,
      '*/',
      '',
      `size + ${size} 0`,
      ''
    ]

    for (const eq of equations) {
      if (eq[3] === 'true') {
        lines.push(`${eq[0]} ${eq[1]} ${eq[2]} == ${eq[3]}`)
      } else {
        lines.push(`${eq[0]} ${eq[1]} ${eq[2]} = ${eq[3]}`)
      }
    }

    outputText.value = lines.join('\n')
    logText.value = mbc.lastLog || ''
    lastAdditionsCount.value = addCount
  } catch (err) {
    errorText.value = err?.message || 'Error generating equations for this number.'
  }
}

function handleRunBenchmarks() {
  errorText.value = ''
  lastAdditionsCount.value = null

  try {
    RationalNumber.setBitSizeFraction(0)
    RationalNumber.setBitSizeInteger(400, false)

    const settings = buildSettingsObject()
    const rows = ['Addition count : number', '']
    let mbc = null

    for (const numStr of BENCHMARK_NUMBERS) {
      const rn = new RationalNumber(numStr, false)
      let temp = 0
      const getNewVar = () => {
        temp++
        return `t${temp}`
      }

      mbc = new MultiplicationByConstant(settings)
      const equations = mbc.generateEquations(false, rn, 'x', getNewVar, 'r')
      rows.push(`${mbc.countAdditions(equations)} : ${rn}`)
    }

    outputText.value = rows.join('\n')
    logText.value = mbc ? mbc.lastLog : ''
  } catch (err) {
    errorText.value = err?.message || 'Benchmark execution error.'
  }
}

function applyPreset(preset) {
  numberInput.value = preset.value
  handleGenerate()
}

function handleCopyOutput() {
  if (!outputText.value) return
  emit('copy-code', outputText.value)
}

handleGenerate()
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="text-sm text-toned leading-relaxed">
      Decompose multiplication by an arbitrary large constant (<code>N * x = r</code>) into a
      minimal chain of shifts, additions, and subtractions using NAF, repeated bit-pair elimination,
      and divisor factorization.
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
          class="font-mono"
          @click="applyPreset(preset)"
        />
        <UButton
          color="primary"
          variant="soft"
          size="xs"
          icon="i-lucide-gauge"
          label="Run All 21 Benchmarks"
          class="font-mono"
          @click="handleRunBenchmarks"
        />
      </div>
    </div>
    
    <div class="border border-default rounded-md bg-muted/40 p-3.5">
      <div class="flex flex-wrap items-end gap-3">
        <UFormField
          label="Number"
          class="flex-1 min-w-52"
          :ui="{ label: 'font-mono text-xs font-bold' }"
        >
          <UInput
            v-model="numberInput"
            type="text"
            size="sm"
            placeholder="e.g. 333 (leave empty for 21 benchmarks)"
            class="w-full font-mono"
          />
        </UFormField>

        <UFormField
          label="Configs: subtract divide divideTop"
          :ui="{ label: 'font-mono text-xs font-bold' }"
        >
          <UInput v-model="configsInput" type="text" size="sm" class="w-38 font-mono" />
        </UFormField>

        <UFormField label="var" :ui="{ label: 'font-mono text-xs font-bold' }">
          <UInput v-model="varNameInput" type="text" size="sm" class="w-16 font-mono" />
        </UFormField>

        <UFormField label="result" :ui="{ label: 'font-mono text-xs font-bold' }">
          <UInput v-model="resultVarInput" type="text" size="sm" class="w-16 font-mono" />
        </UFormField>

        <UButton
          color="primary"
          variant="solid"
          size="sm"
          icon="i-lucide-sparkles"
          label="Generate"
          @click="handleGenerate"
        />
      </div>
    </div>
    
    <UAlert
      v-if="errorText"
      color="error"
      variant="soft"
      icon="i-lucide-triangle-alert"
      :ui="{ description: 'font-mono text-xs' }"
      :description="errorText"
    />
    
    <div v-if="outputText" class="border border-default rounded-md bg-default overflow-hidden">
      <div
        class="px-3.5 py-2 bg-muted/60 border-b border-default flex flex-wrap items-center justify-between gap-2"
      >
        <div class="flex flex-wrap items-center gap-2.5">
          <span class="font-mono text-xs font-bold text-highlighted">Generated .eproto Code</span>
          <UBadge
            v-if="lastAdditionsCount !== null"
            color="success"
            variant="subtle"
            size="xs"
            class="font-mono"
            :label="`Additions / Subtractions: ${lastAdditionsCount}`"
          />
        </div>

        <UButton
          color="neutral"
          variant="outline"
          size="xs"
          icon="i-lucide-arrow-right"
          label="Copy Code"
          class="font-mono"
          @click="handleCopyOutput"
        />
      </div>

      <pre
        class="m-0 p-3.5 font-mono text-xs leading-relaxed text-default bg-default overflow-x-auto"
        >{{ outputText }}</pre>
    </div>
    
    <div v-if="logText" class="border border-default rounded-md bg-default overflow-hidden">
      <div class="px-3.5 py-2 bg-muted/60 border-b border-default">
        <span class="font-mono text-xs font-bold text-highlighted">Search Candidates Log</span>
      </div>
      <pre
        class="m-0 p-3.5 font-mono text-xs leading-relaxed text-toned bg-muted/30 overflow-x-auto"
        >{{ logText }}</pre>
    </div>

    <ConstMultNotes />
  </div>
</template>
