<template>
  <div class="chapter-container">
    <header class="chapter-header">
      <h1 class="chapter-main-title">DIMACS CNF Solver</h1>
    </header>
    <ClientOnly>
      <DimacsSolver @copy-code="copyCodeToPlayground" />
    </ClientOnly>
  </div>
</template>
