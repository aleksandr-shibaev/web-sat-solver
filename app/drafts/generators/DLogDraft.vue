<script setup>
import { useDraftSolver } from '../useDraftSolver.js'
import { generateDLogCode, decodeDLogSolution } from './dlogCodec.js'

const emit = defineEmits(['copy-code'])

const PRESETS = [
  { label: '5-bit Prime (3^x ≡ 13 mod 17)', a: '3', b: '13', m: '17' },
  { label: '8-bit Prime (6^x ≡ 104 mod 251)', a: '6', b: '104', m: '251' },
  { label: '10-bit Prime (2^x ≡ 1015 mod 1021)', a: '2', b: '1015', m: '1021' }
]

const baseA = ref(PRESETS[0].a)
const targetB = ref(PRESETS[0].b)
const modulusM = ref(PRESETS[0].m)

const validationError = ref('')
let lastParamsSnapshot = null

const {
  isCalculating,
  progressMsg,
  solution: solutionResult,
  status: solveStatus,
  stats: solveStats,
  clearResult,
  runGeneratedCode,
  stop
} = useDraftSolver({
  emit,
  unsatMessage: 'UNSAT — No discrete logarithm x exists for these parameters.',
  onDecode: (inputVarsResults) => {
    const decoded = decodeDLogSolution(inputVarsResults)
    if (!decoded) return null
    return {
      x: decoded.x,
      a: lastParamsSnapshot.a,
      b: lastParamsSnapshot.b,
      m: lastParamsSnapshot.m
    }
  }
})

function clearState() {
  validationError.value = ''
  clearResult()
}

function applyPreset(preset) {
  baseA.value = preset.a
  targetB.value = preset.b
  modulusM.value = preset.m
  clearState()
}

function parseBigIntField(raw, label) {
  const trimmed = String(raw ?? '').trim()
  if (!/^-?\d+$/.test(trimmed)) {
    throw new Error(`Invalid integer for "${label}".`)
  }
  return BigInt(trimmed)
}

function handleSolveDLog() {
  clearState()

  let aBig
  let bBig
  let mBig

  try {
    aBig = parseBigIntField(baseA.value, 'a (base)')
    bBig = parseBigIntField(targetB.value, 'b (target)')
    mBig = parseBigIntField(modulusM.value, 'm (modulus)')

    if (mBig < 2n) {
      throw new Error('Modulus m must be >= 2.')
    }
  } catch (err) {
    validationError.value = err.message
    return
  }

  const normalizedA = ((aBig % mBig) + mBig) % mBig
  const normalizedB = ((bBig % mBig) + mBig) % mBig

  lastParamsSnapshot = {
    a: normalizedA.toString(),
    b: normalizedB.toString(),
    m: mBig.toString()
  }

  runGeneratedCode(generateDLogCode(normalizedA, normalizedB, mBig))
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="text-sm text-toned leading-relaxed">
      Solve the discrete logarithm problem
      <strong class="text-highlighted">a<sup>x</sup> ≡ b (mod m)</strong> by bit-blasting binary
      modular exponentiation into 3-CNF-SAT.
    </p>

    <UAlert
      color="warning"
      variant="subtle"
      icon="i-lucide-triangle-alert"
      title="Note on SAT Hardness"
      :ui="{ description: 'text-xs leading-relaxed' }"
      description="Discrete logarithm is extremely hard for SAT solvers — bit-blasting repeated modular multiplications produces dense 3-CNF circuits (one-way function hardness), so moduli above 10–12 bits can take significant time."
    />
    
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
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5 p-3.5">
        <UFormField label="a (Base)" :ui="{ label: 'font-mono text-xs font-bold' }">
          <UInput
            v-model="baseA"
            type="text"
            inputmode="numeric"
            size="sm"
            :disabled="isCalculating"
            class="w-full font-mono"
          />
        </UFormField>

        <UFormField label="b (Target)" :ui="{ label: 'font-mono text-xs font-bold' }">
          <UInput
            v-model="targetB"
            type="text"
            inputmode="numeric"
            size="sm"
            :disabled="isCalculating"
            class="w-full font-mono"
          />
        </UFormField>

        <UFormField label="m (Modulus)" :ui="{ label: 'font-mono text-xs font-bold' }">
          <UInput
            v-model="modulusM"
            type="text"
            inputmode="numeric"
            size="sm"
            :disabled="isCalculating"
            class="w-full font-mono"
          />
        </UFormField>
      </div>

      <div
        class="px-3.5 py-2 bg-muted/60 border-t border-default flex flex-wrap items-center justify-between gap-2.5"
      >
        <code class="font-mono text-xs sm:text-sm text-highlighted">
          {{ baseA || 'a' }}^x ≡ {{ targetB || 'b' }} (mod {{ modulusM || 'm' }})
        </code>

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
          label="Find x"
          @click="handleSolveDLog"
        />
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
      :description="progressMsg || 'Compiling modular exponentiation to 3-CNF and solving...'"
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
      color="primary"
      variant="subtle"
      :ui="{ description: 'space-y-1.5' }"
    >
      <template #title>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 font-mono text-xs sm:text-sm">
            <UBadge color="primary" variant="solid" size="xs" label="SAT" />
            <span class="text-highlighted">
              x = <strong>{{ solutionResult.x }}</strong>
            </span>
          </div>

          <UBadge
            v-if="solveStats"
            color="neutral"
            variant="outline"
            size="xs"
            class="font-mono"
            :label="`${solveStats.duration} ms · ${solveStats.vars} vars · ${solveStats.clauses} clauses`"
          />
        </div>
      </template>

      <template #description>
        <code class="font-mono text-xs text-toned">
          {{ solutionResult.a }}^{{ solutionResult.x }} ≡ {{ solutionResult.b }} (mod
          {{ solutionResult.m }})
        </code>
      </template>
    </UAlert>
  </div>
</template>
