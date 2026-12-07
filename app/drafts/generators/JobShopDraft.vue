<script setup>
import { useDraftSolver } from '../useDraftSolver.js'
import { parseJobShopText, generateJobShopCode, decodeJobShopSolution } from './jobShopCodec.js'

const emit = defineEmits(['copy-code'])

const JOB_COLORS = [
  { bg: '#dbeafe', border: '#2563eb', text: '#1e3a8a' },
  { bg: '#dcfce7', border: '#16a34a', text: '#14532d' },
  { bg: '#fef3c7', border: '#d97706', text: '#78350f' },
  { bg: '#f3e8ff', border: '#9333ea', text: '#581c87' },
  { bg: '#ffe4e6', border: '#e11d48', text: '#881337' },
  { bg: '#e0f2fe', border: '#0284c7', text: '#0c4a6e' }
]

const PRESETS = [
  {
    label: '3 Jobs × 3 Machines (Classic Example, optimal = 12)',
    scheduleText: [
      'j0: (m0 4) (m1 2) (m2 2)',
      'j1: (m0 2) (m2 1) (m1 5)',
      'j2: (m1 5) (m2 2)'
    ].join('\n')
  },
  {
    label: '4 Jobs × 3 Machines (Production Line, optimal = 13)',
    scheduleText: [
      'Job1: (M0 3) (M1 4) (M2 2)',
      'Job2: (M1 3) (M0 2) (M2 4)',
      'Job3: (M2 3) (M1 2) (M0 3)',
      'Job4: (M0 2) (M2 3) (M1 2)'
    ].join('\n')
  },
  {
    label: 'CI/CD Pipeline (Build → Test → Deploy, optimal = 12)',
    scheduleText: [
      'ServiceA: (Build 3) (Test 2) (Deploy 1)',
      'ServiceB: (Build 2) (Test 4) (Deploy 2)',
      'ServiceC: (Build 4) (Test 1) (Deploy 2)'
    ].join('\n')
  },
  {
    label: '6 Jobs × 6 Machines (36 Operations)',
    scheduleText: [
      'Job1: (M0 3) (M1 6) (M2 5) (M3 7) (M4 4) (M5 6)',
      'Job2: (M1 5) (M2 4) (M4 6) (M0 4) (M5 5) (M3 3)',
      'Job3: (M2 6) (M3 5) (M5 4) (M1 6) (M0 5) (M4 3)',
      'Job4: (M3 4) (M0 6) (M1 5) (M5 7) (M2 4) (M4 5)',
      'Job5: (M4 7) (M5 4) (M0 5) (M2 6) (M3 4) (M1 5)',
      'Job6: (M5 5) (M4 6) (M3 4) (M1 5) (M0 6) (M2 4)'
    ].join('\n')
  }
]

const scheduleInput = ref(PRESETS[0].scheduleText)
const validationError = ref('')

let lastJobsSnapshot = []
let lastMachinesSnapshot = []

const parsedPreview = computed(() => parseJobShopText(scheduleInput.value))

const totalOperationsCount = computed(() =>
  parsedPreview.value.jobs.reduce((sum, job) => sum + job.ops.length, 0)
)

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
  unsatMessage: 'UNSAT — No valid schedule found.',
  onDecode: (inputVarsResults) =>
    decodeJobShopSolution(lastJobsSnapshot, lastMachinesSnapshot, inputVarsResults)
})

const timeTicks = computed(() => {
  if (!solutionResult.value) return []
  const maxT = solutionResult.value.makespan
  return Array.from({ length: maxT + 1 }, (_, i) => i)
})

function getJobColor(jobIdx) {
  return JOB_COLORS[jobIdx % JOB_COLORS.length]
}

function clearState() {
  validationError.value = ''
  clearResult()
}

function applyPreset(preset) {
  scheduleInput.value = preset.scheduleText
  clearState()
}

function handleSolveJobShop() {
  clearState()

  const { jobs, machines, totalDuration, error } = parseJobShopText(scheduleInput.value)
  if (error) {
    validationError.value = error
    return
  }

  lastJobsSnapshot = jobs
  lastMachinesSnapshot = machines

  runGeneratedCode(generateJobShopCode(jobs, totalDuration))
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <p class="text-sm text-toned leading-relaxed">
      Schedule sequences of operations across shared machines to minimize total completion time
      (<strong class="text-highlighted">Makespan</strong>). Format per line:
      <code>jobName: (machine duration) ...</code>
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
          :disabled="isCalculating"
          class="font-mono"
          @click="applyPreset(preset)"
        />
      </div>
    </div>
    
    <div class="border border-default rounded-md bg-default overflow-hidden">
      <div
        class="px-3.5 py-2 bg-muted/60 border-b border-default flex flex-wrap items-center justify-between gap-2"
      >
        <div class="flex flex-wrap items-center gap-2 font-mono text-xs text-toned">
          <span
            ><strong class="text-highlighted">{{ parsedPreview.jobs.length }}</strong> jobs</span
          >
          <span class="text-muted">·</span>
          <span
            ><strong class="text-highlighted">{{ parsedPreview.machines.length }}</strong>
            machines</span
          >
          <span class="text-muted">·</span>
          <span
            ><strong class="text-highlighted">{{ totalOperationsCount }}</strong> operations</span
          >
        </div>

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
          label="Optimize Schedule"
          @click="handleSolveJobShop"
        />
      </div>

      <textarea
        v-model="scheduleInput"
        class="w-full p-3.5 font-mono text-sm leading-relaxed text-default bg-default resize-y border-none outline-none"
        rows="5"
        placeholder="j0: (m0 4) (m1 2) (m2 2)&#10;j1: (m0 2) (m2 1) (m1 5)"
        :disabled="isCalculating"
        spellcheck="false"
      />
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
      :description="progressMsg || 'Searching for minimum makespan schedule...'"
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
      :ui="{ description: 'space-y-3' }"
    >
      <template #title>
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 font-mono text-xs sm:text-sm">
            <UBadge color="primary" variant="solid" size="xs" label="OPTIMAL" />
            <span class="text-highlighted">
              Min Makespan: <strong>{{ solutionResult.makespan }}</strong> time units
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
        <!-- Gantt Chart -->
        <div
          class="flex flex-col gap-2 py-3 px-3.5 pr-4.5 bg-default border border-slate-300 rounded overflow-x-auto"
        >
          <div class="flex items-center gap-2.5 min-w-[440px]">
            <div class="w-18 shrink-0 font-mono text-xs font-bold text-muted">Machine</div>
            <div class="relative flex-1 h-4.5">
              <span
                v-for="t in timeTicks"
                :key="t"
                class="absolute -translate-x-1/2 font-mono text-[11px] text-muted"
                :style="{ left: `${(t / solutionResult.makespan) * 100}%` }"
              >
                {{ t }}
              </span>
            </div>
          </div>

          <div
            v-for="mRow in solutionResult.machines"
            :key="mRow.name"
            class="flex items-center gap-2.5 min-w-[440px]"
          >
            <div class="w-18 shrink-0 font-mono text-xs font-bold text-highlighted">
              {{ mRow.name }}
            </div>
            <div class="relative flex-1 h-9 bg-slate-50 border border-slate-200">
              <div
                v-for="t in timeTicks"
                :key="`grid-${t}`"
                class="absolute inset-y-0 w-px bg-slate-200 pointer-events-none"
                :style="{ left: `${(t / solutionResult.makespan) * 100}%` }"
              />

              <div
                v-for="task in mRow.tasks"
                :key="task.id"
                class="absolute inset-y-0.5 border-[1.5px] flex flex-col items-center justify-center leading-tight px-1 overflow-hidden font-mono text-[11px] font-bold whitespace-nowrap"
                :title="`${task.jobName} (step ${task.stepNumber}): ${task.start} → ${task.end}`"
                :style="{
                  left: `${(task.start / solutionResult.makespan) * 100}%`,
                  width: `${(task.duration / solutionResult.makespan) * 100}%`,
                  backgroundColor: getJobColor(task.jobIndex).bg,
                  borderColor: getJobColor(task.jobIndex).border,
                  color: getJobColor(task.jobIndex).text
                }"
              >
                <span>{{ task.jobName }}</span>
                <span class="font-medium text-[10px] opacity-85"
                  >[{{ task.start }}..{{ task.end }}]</span
                >
              </div>
            </div>
          </div>
        </div>
      </template>
    </UAlert>
  </div>
</template>
