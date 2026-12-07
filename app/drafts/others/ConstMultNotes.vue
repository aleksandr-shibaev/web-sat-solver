<template>
  <UCard :ui="{ body: 'space-y-3 text-xs sm:text-sm text-toned' }">
    <template #header>
      <h3 class="font-mono text-sm font-bold text-highlighted">
        How the Constant Multiplication Generator Works
      </h3>
    </template>

    <p class="leading-relaxed">
      General multiplication creates large circuits in SAT. Instead, this tool expresses
      <code>N * x = r</code> as a short sequence of bit shifts (<code>&lt;&lt;</code>), additions
      (<code>+</code>), and subtractions (<code>-</code>), testing multiple candidates and keeping
      the shortest one:
    </p>

    <ul class="list-disc pl-5 space-y-1.5 leading-relaxed">
      <li>
        <strong class="text-highlighted">Step 1 — Factor out powers of two:</strong> If
        <code>N</code> is even, trailing zeros are removed first (e.g. <code>24 * x</code> becomes
        <code>(3 * x) &lt;&lt; 3</code>), so the core search only works on an odd number.
      </li>
      <li>
        <strong class="text-highlighted"
          >Step 2 — <code>subtract</code> (Small offset splitting):</strong
        >
        Tests offsets <code>1..255</code> by writing <code>N = (N - offset) + offset</code>.
      </li>
      <li>
        <strong class="text-highlighted"
          >Step 3 — <code>division</code> (Factorization into <code>q * d + rem</code>):</strong
        >
        Searches odd divisors <code>d</code> where <code>q</code> and <code>rem</code> have few
        non-zero signed bits.
      </li>
      <li>
        <strong class="text-highlighted">Bit-pair reuse (Common subexpressions):</strong> Scans the
        bit representation of <code>N</code> for identical pairs of non-zero bits separated by the
        same shift distance (for example, <code>101<sub>2</sub></code> appearing multiple times) and
        extracts each repeated pair into a shared helper variable (<code
          >t1 = x + (x &lt;&lt; 2)</code
        >) so it is computed only once.
      </li>
    </ul>

    <h4 class="font-mono text-xs font-bold text-highlighted pt-2">
      Config Parameters (<code>subtract divide divideTop</code>)
    </h4>

    <ul class="list-disc pl-5 space-y-1.5 leading-relaxed">
      <li>
        <strong class="text-highlighted"><code>subtract</code> (default <code>5</code>):</strong>
        Number of top small-offset candidates (<code>N - offset</code>) to build and compare. Set to
        <code>0</code> to skip subtraction splits.
      </li>
      <li>
        <strong class="text-highlighted"><code>divide</code> (default <code>5</code>):</strong>
        Number of top odd divisor candidates (<code>N = q * d + rem</code>) to build and compare (in
        addition to <code>3, 7, 15, 31, 63</code>). Set to <code>0</code> to skip divisor search.
      </li>
      <li>
        <strong class="text-highlighted"
          ><code>divideTop</code> (default <code>3000</code>):</strong
        >
        Upper bound for odd divisors <code>d</code> scanned during factorization.
      </li>
    </ul>
  </UCard>
</template>
