<template>
  <UCard :ui="{ body: 'space-y-3 text-xs sm:text-sm text-toned' }">
    <template #header>
      <h3 class="font-mono text-sm font-bold text-highlighted">
        How the Compiler Builds the <code>?=</code> Tree
      </h3>
    </template>

    <p class="leading-relaxed">
      Instead of checking every possible pairing, the compiler uses a fast
      <strong class="text-highlighted">beam search</strong> heuristic to find a low-clause tree:
    </p>

    <ul class="list-disc pl-5 space-y-1.5 leading-relaxed">
      <li>
        <strong class="text-highlighted">Smart scoring (<code>penalty + x</code>):</strong> Merging
        <code>0</code> and <code>1</code> creates an <code>x</code> bit for free right now, but that
        <code>x</code> will cost extra clauses on later steps. The compiler adds a small
        <code>+1</code> weight for each <code>x</code> so it prefers pairs that stay cleaner higher
        up in the tree.
      </li>
      <li>
        <strong class="text-highlighted">Beam search &amp; caching:</strong> At each step, the
        solver keeps only the best partial trees (controlled by
        <code>config valueFromSet limit branching</code>), tries the top pair merges for each of
        them, and caches already computed pairs so identical subtrees are never recalculated.
      </li>
      <li>
        <strong class="text-highlighted">Early exit with single implications:</strong> Before each
        merge step, the solver checks whether it is cheaper to stop pairing and finish the remaining
        branches directly with implications (<code>b_i ? val_i = x</code>). If that gives fewer
        clauses, it picks that hybrid solution.
      </li>
    </ul>
  </UCard>
</template>
