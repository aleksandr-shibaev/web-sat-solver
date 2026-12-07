<script setup>
const sourceCode = usePlaygroundCode()
const resetTrigger = usePlaygroundResetTrigger()

async function copyCodeToPlayground(code) {
  sourceCode.value = code
  resetTrigger.value++
  await navigateTo('/docs/intro')
}

useSeoMeta({
  title: 'DIMACS CNF Solver — Proto Equation Language',
  description:
    'Solve raw DIMACS CNF boolean satisfiability instances directly in your browser using WebAssembly SAT solvers.'
})
</script>

<template>
  <div class="max-w-5xl pb-16 space-y-6">
    <UPageHeader
      title="DIMACS CNF Solver"
      headline=""
      :ui="{ root: 'py-4', title: 'text-2xl sm:text-3xl font-bold' }"
    />

    <ClientOnly>
      <DimacsSolver @copy-code="copyCodeToPlayground" />
    </ClientOnly>
  </div>
</template>
