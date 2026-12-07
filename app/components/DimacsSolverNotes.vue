<script setup>
import { REPO_BLOB_BASE, WASM_SOLVERS_INFO } from '../../shared/domain/solversMeta.js'
</script>

<template>
  <div class="flex flex-col gap-4 mt-2">
    <!-- Educational Guide: What is DIMACS CNF -->
    <UCard :ui="{ body: 'space-y-4 text-sm text-toned' }">
      <template #header>
        <h2 class="font-mono text-sm font-bold text-highlighted">What is the DIMACS CNF Format?</h2>
      </template>

      <p class="leading-relaxed">
        <strong class="text-highlighted">DIMACS CNF</strong> is the standard text format for Boolean
        Satisfiability (SAT) solvers. A formula is written in
        <em>Conjunctive Normal Form</em> (CNF)—a logical
        <strong class="text-highlighted">AND</strong> of clauses, where each clause is a logical
        <strong class="text-highlighted">OR</strong> of literals (variables or their negations):
      </p>

      <ul class="list-disc pl-5 space-y-1.5 text-xs sm:text-sm leading-relaxed">
        <li>
          <strong class="text-highlighted">Comments (<code>c</code>):</strong> Lines starting with
          <code>c</code> are comments ignored by the solver.
        </li>
        <li>
          <strong class="text-highlighted"
            >Header (<code>p cnf &lt;vars&gt; &lt;clauses&gt;</code>):</strong
          >
          Declares the number of Boolean variables (indexed <code>1..N</code>) and the total number
          of clauses.
        </li>
        <li>
          <strong class="text-highlighted">Literals &amp; Negation:</strong> A positive integer
          represents a variable, while a negative integer represents its negation.
        </li>
        <li>
          <strong class="text-highlighted">Clauses &amp; Delimiter (<code>0</code>):</strong>
          Clauses are separated by <code>0</code> and, by convention, each clause is written on a
          separate line.
        </li>
      </ul>

      <!-- 3 Side-by-Side Cards: DIMACS Input + C-Style + Mathematical -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div class="flex flex-col gap-1.5">
          <div class="font-mono text-xs font-bold text-toned">DIMACS CNF Input</div>
          <pre
            class="flex-1 m-0 p-3 font-mono text-xs leading-relaxed text-default bg-muted/50 border border-default rounded-md overflow-x-auto"
          >
c this is comment
p cnf 4 4
1 -2 3 4 0
-1 2 0
-2 -3 4 0
1 -4 0</pre>
        </div>

        <div class="flex flex-col gap-1.5">
          <div class="font-mono text-xs font-bold text-toned">
            C-Style (<code>!</code> and <code>||</code>)
          </div>
          <pre
            class="flex-1 m-0 p-3 font-mono text-xs leading-relaxed text-default bg-muted/50 border border-default rounded-md overflow-x-auto"
          >
x1 || !x2 || x3 || x4
!x1 || x2
!x2 || !x3 || x4
x1 || !x4</pre>
        </div>

        <div class="flex flex-col gap-1.5">
          <div class="font-mono text-xs font-bold text-toned">
            Mathematical (<code>¬</code> and <code>∨</code>)
          </div>
          <pre
            class="flex-1 m-0 p-3 font-mono text-xs leading-relaxed text-default bg-muted/50 border border-default rounded-md overflow-x-auto"
          >
x1 ∨ ¬x2 ∨ x3 ∨ x4
¬x1 ∨ x2
¬x2 ∨ ¬x3 ∨ x4
x1 ∨ ¬x4</pre>
        </div>
      </div>

      <p class="leading-relaxed">
        The DIMACS input above defines a problem with four Boolean variables (<code>x1</code>,
        <code>x2</code>, <code>x3</code>, <code>x4</code>). The solver searches for a truth
        assignment that makes the entire formula below evaluate to <code>true</code>—or outputs
        <code>UNSAT</code> if no such combination exists:
      </p>

      <!-- Full-width Combined Formula -->
      <div class="space-y-1.5">
        <div class="font-mono text-xs font-bold text-highlighted">
          Full Formula (Standard Boolean Notation)
        </div>
        <pre
          class="m-0 p-3 font-mono text-xs leading-relaxed text-default bg-muted/50 border border-default rounded-md overflow-x-auto"
        >
(x1 ∨ ¬x2 ∨ x3 ∨ x4) ∧ (¬x1 ∨ x2) ∧ (¬x2 ∨ ¬x3 ∨ x4) ∧ (x1 ∨ ¬x4)</pre>
      </div>

      <!-- How Solver Output Numbers Are Read -->
      <div class="pt-3 border-t border-dashed border-default space-y-3">
        <div class="font-mono text-xs font-bold text-highlighted">
          How to Read the Solver Output
        </div>
        <p class="leading-relaxed">
          If no assignment satisfies all clauses simultaneously, the solver prints
          <code>UNSAT</code>. Otherwise, it prints <code>SAT</code> followed by one integer per
          variable, terminated by <code>0</code>:
        </p>
        <pre
          class="m-0 p-3 font-mono text-xs leading-relaxed text-default bg-muted/50 border border-default rounded-md overflow-x-auto"
        >
SAT
1 2 -3 -4 0</pre>
        <ul class="list-disc pl-5 space-y-1 text-xs sm:text-sm leading-relaxed">
          <li>
            <strong class="text-highlighted"><code>1</code> (positive):</strong> Variable
            <code>x<sub>1</sub> = true</code>
          </li>
          <li>
            <strong class="text-highlighted"><code>2</code> (positive):</strong> Variable
            <code>x<sub>2</sub> = true</code>
          </li>
          <li>
            <strong class="text-highlighted"><code>-3</code> (negative):</strong> Variable
            <code>x<sub>3</sub> = false</code>
          </li>
          <li>
            <strong class="text-highlighted"><code>-4</code> (negative):</strong> Variable
            <code>x<sub>4</sub> = false</code>
          </li>
          <li>
            <strong class="text-highlighted"><code>0</code> (trailing zero):</strong>
            End-of-assignment delimiter (not a variable).
          </li>
        </ul>

        <!-- Verification -->
        <div class="space-y-1.5 pt-2">
          <div class="font-mono text-xs font-bold text-highlighted">
            Verification (Substituting the Assignment into Each Clause)
          </div>
          <p class="leading-relaxed">
            Each clause evaluates to <code>true</code> because at least one literal inside it is
            satisfied (
            <span class="px-1 py-0.5 rounded bg-success/15 text-success font-bold">true</span>
            or
            <span class="px-1 py-0.5 rounded bg-success/15 text-success font-bold">&not;false</span>
            ):
          </p>
          <div
            class="p-3 font-mono text-xs leading-loose text-default bg-muted/50 border border-default rounded-md space-y-0.5"
          >
            <div>
              (<span class="px-1 py-0.5 rounded bg-success/15 text-success font-bold">true</span> ∨
              <span class="text-muted">&not;true</span> ∨ <span class="text-muted">false</span> ∨
              <span class="text-muted">false</span>) &rarr;
              <strong class="text-success">true</strong>
            </div>
            <div>
              (<span class="text-muted">&not;true</span> ∨
              <span class="px-1 py-0.5 rounded bg-success/15 text-success font-bold">true</span>)
              &rarr;
              <strong class="text-success">true</strong>
            </div>
            <div>
              (<span class="text-muted">&not;true</span> ∨
              <span class="px-1 py-0.5 rounded bg-success/15 text-success font-bold"
                >&not;false</span
              >
              ∨ <span class="text-muted">false</span>) &rarr;
              <strong class="text-success">true</strong>
            </div>
            <div>
              (<span class="px-1 py-0.5 rounded bg-success/15 text-success font-bold">true</span> ∨
              <span class="px-1 py-0.5 rounded bg-success/15 text-success font-bold"
                >&not;false</span
              >) &rarr;
              <strong class="text-success">true</strong>
            </div>
          </div>
        </div>
      </div>
    </UCard>

    <!-- About the Solvers -->
    <UCard :ui="{ body: 'space-y-3 text-sm text-toned' }">
      <template #header>
        <h2 class="font-mono text-sm font-bold text-highlighted">About the Solvers</h2>
      </template>

      <p class="leading-relaxed">
        This page runs CDCL SAT solvers directly inside your browser. All solvers were compiled to
        WebAssembly using <strong class="text-highlighted">Emscripten</strong>, allowing DIMACS CNF
        formulas to be solved locally on your machine with no server backend.
      </p>
      <p class="leading-relaxed">
        These are unofficial custom trimmed 32-bit WebAssembly builds adapted to run inside a Web
        Worker via a minimal C/IPASIR interface.
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
        <div
          v-for="solver in WASM_SOLVERS_INFO"
          :key="solver.name"
          class="p-3 rounded-md border border-default bg-muted/40 space-y-1 text-xs"
        >
          <div class="font-mono text-sm font-bold text-highlighted">{{ solver.name }}</div>
          <div>
            Original repository:
            <ULink :to="solver.sourceUrl" target="_blank" class="break-all">
              {{ solver.sourceUrl }}
            </ULink>
          </div>
          <div>
            License:
            <ULink :to="solver.licenseUrl" target="_blank">
              {{ solver.licenseLabel }}
            </ULink>
          </div>
          <div>
            Build script:
            <ULink
              :to="`${REPO_BLOB_BASE}/${solver.buildScript}`"
              target="_blank"
              class="font-mono"
            >
              {{ solver.buildScript }}
            </ULink>
          </div>
        </div>
      </div>
    </UCard>
  </div>
</template>
