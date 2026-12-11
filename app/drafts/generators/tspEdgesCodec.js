const getEdgeName = (v1, v2) => `e_${v1}_${v2}`

/**
 * Parses edge list text into directed weighted arcs.
 * Supports:
 *  - Undirected edge: "v1 v2 10" (creates both v1->v2 and v2->v1 with weight 10)
 *  - Directed arc:    "v1 -> v2 10" (creates only v1->v2 with weight 10)
 */
export function parseWeightedEdges(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/(\/\/|#).*$/, '').trim())
    .filter(Boolean)

  if (lines.length === 0) {
    return {
      edges: [],
      error: 'Enter at least 3 edges (format: "v1 v2 weight" or "v1 -> v2 weight").'
    }
  }

  const edges = []
  const seenArcs = new Set()

  const addArc = (from, to, weight, lineNum) => {
    const key = `${from}->${to}`
    if (seenArcs.has(key)) {
      return `Line ${lineNum}: duplicate arc "${from} -> ${to}".`
    }
    seenArcs.add(key)
    edges.push({ u: from, v: to, weight })
    return null
  }

  for (let idx = 0; idx < lines.length; idx++) {
    const lineNum = idx + 1
    let line = lines[idx]
    let isDirected = false

    if (line.includes('->')) {
      isDirected = true
      line = line.replace('->', ' ')
    }

    const parts = line.split(/[\s,]+/).filter(Boolean)
    if (parts.length !== 3) {
      return {
        edges: [],
        error: `Line ${lineNum}: expected "v1 v2 weight" or "v1 -> v2 weight", got "${lines[idx]}".`
      }
    }

    const [u, v, rawW] = parts
    if (!/^[a-zA-Z0-9_]+$/.test(u) || !/^[a-zA-Z0-9_]+$/.test(v)) {
      return {
        edges: [],
        error: `Line ${lineNum}: vertex names must contain only letters, digits, or "_".`
      }
    }

    if (u === v) {
      return {
        edges: [],
        error: `Line ${lineNum}: self-loops (${u} -> ${v}) are not allowed in TSP.`
      }
    }

    if (!/^\d+$/.test(rawW)) {
      return {
        edges: [],
        error: `Line ${lineNum}: weight "${rawW}" must be a non-negative integer.`
      }
    }

    const w = BigInt(rawW)
    const err1 = addArc(u, v, w, lineNum)
    if (err1) return { edges: [], error: err1 }

    if (!isDirected) {
      const err2 = addArc(v, u, w, lineNum)
      if (err2) return { edges: [], error: err2 }
    }
  }

  return { edges }
}

/**
 * Parses any NxN distance matrix (symmetric or asymmetric) into directed weighted arcs.
 */
export function parseDistanceMatrix(rawText) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/(\/\/|#).*$/, '')
        .replace(/[[\]]/g, '')
        .trim()
    )
    .filter(Boolean)

  if (lines.length < 3) {
    return { edges: [], size: 0, error: 'Matrix must have at least 3 rows (N >= 3).' }
  }

  const n = lines.length
  const edges = []

  for (let r = 0; r < n; r++) {
    const tokens = lines[r].split(/[\s,]+/).filter(Boolean)
    if (tokens.length !== n) {
      return {
        edges: [],
        size: n,
        error: `Row ${r + 1}: expected ${n} columns to form an ${n}×${n} matrix, got ${tokens.length}.`
      }
    }

    for (let c = 0; c < n; c++) {
      if (r === c) continue
      const tok = tokens[c]
      if (tok === '_' || tok === '-') continue

      if (!/^\d+$/.test(tok)) {
        return {
          edges: [],
          size: n,
          error: `Row ${r + 1}, Col ${c + 1}: invalid token "${tok}" (use non-negative integers or "_").`
        }
      }

      const val = BigInt(tok)
      if (val > 0n) {
        edges.push({
          u: `v${r + 1}`,
          v: `v${c + 1}`,
          weight: val
        })
      }
    }
  }

  if (edges.length < n) {
    return {
      edges: [],
      size: n,
      error: 'Graph has too few edges to form a Hamiltonian cycle.'
    }
  }

  return { edges, size: n }
}

/**
 * Generates .eproto code for Symmetric or Asymmetric TSP from directed weighted arcs.
 */
export function generateTspEdgesCode(arcList) {
  const vertices = []
  const outAdj = {}
  const inAdj = {}
  const edgeWeights = {}
  const minOutWeight = {}

  for (const { u, v, weight } of arcList) {
    if (!outAdj[u]) {
      outAdj[u] = []
      inAdj[u] = []
      vertices.push(u)
      minOutWeight[u] = null
    }
    if (!outAdj[v]) {
      outAdj[v] = []
      inAdj[v] = []
      vertices.push(v)
      minOutWeight[v] = null
    }

    outAdj[u].push(v)
    inAdj[v].push(u)

    const arcName = getEdgeName(u, v)
    edgeWeights[arcName] = weight
    if (minOutWeight[u] === null || weight < minOutWeight[u]) {
      minOutWeight[u] = weight
    }
  }

  if (vertices.length < 3) {
    throw new Error('TSP requires at least 3 distinct vertices.')
  }

  for (const v of vertices) {
    if (outAdj[v].length === 0 || inAdj[v].length === 0) {
      throw new Error(`Vertex "${v}" has no incoming or outgoing edges.`)
    }
  }

  // 1. Row & column minimum reduction (tightens lower bound and zeroes out >= 2 arcs per vertex)
  let baseCost = 0n
  for (const v of vertices) {
    baseCost += minOutWeight[v]
  }

  const minInReduced = {}
  for (const v of vertices) {
    minInReduced[v] = null
  }

  const step1Arcs = arcList.map(({ u, v, weight }) => {
    const w1 = weight - minOutWeight[u]
    if (minInReduced[v] === null || w1 < minInReduced[v]) {
      minInReduced[v] = w1
    }
    return { u, v, w1 }
  })

  for (const v of vertices) {
    baseCost += minInReduced[v]
  }

  const maxOutReduced = {}
  for (const v of vertices) {
    maxOutReduced[v] = 0n
  }

  const reducedArcs = step1Arcs.map(({ u, v, w1 }) => {
    const reducedWeight = w1 - minInReduced[v]
    if (reducedWeight > maxOutReduced[u]) {
      maxOutReduced[u] = reducedWeight
    }
    return { u, v, reducedWeight }
  })

  // Upper bound for the extra cost above baseCost
  let maxExtraCost = 0n
  for (const v of vertices) {
    maxExtraCost += maxOutReduced[v]
  }

  const maxTotalCost = baseCost + maxExtraCost
  const indexBitSize = vertices.length.toString(2).length
  const minRequiredForIndices = BigInt(vertices.length)
  const maxNumber = maxTotalCost > minRequiredForIndices ? maxTotalCost : minRequiredForIndices
  const intSize = maxNumber.toString(2).length

  let code = `// Traveling Salesman Problem (${vertices.length} vertices, ${arcList.length} directed arcs)\n`
  code += `// Reduced cost baseline: ${baseCost}\n\n`
  code += `size + ${intSize} 0\n`
  code += `binarySearch min r_extra 0 ${maxExtraCost > 1n ? maxExtraCost : 1n}\n\n`

  const sumTerms = []
  const handledPairs = new Set()

  for (const { u, v, reducedWeight } of reducedArcs) {
    const arcName = getEdgeName(u, v)
    const revName = getEdgeName(v, u)

    if (reducedWeight > 0n) {
      sumTerms.push(`(${reducedWeight} ?* ${arcName})`)
    }

    if (edgeWeights[revName] !== undefined) {
      const pairKey = u < v ? `${u}::${v}` : `${v}::${u}`
      if (!handledPairs.has(pairKey)) {
        handledPairs.add(pairKey)
        code += `${arcName} && ${revName} == false\n`
      }
    }
  }

  if (sumTerms.length > 0) {
    code += `\nr_extra ++= ${sumTerms.join(' ')}\n`
  } else {
    code += `\nr_extra = 0\n`
  }
  code += `r = r_extra + ${baseCost}\n\n`

  const startVertex = vertices[0]
  code += `// Vertex visit order indices (1 .. ${vertices.length})\n`
  code += `${startVertex}_i = ${vertices.length}\n`
  code += `${startVertex}_n = 1\n\n`

  for (let i = 1; i < vertices.length; i++) {
    const vName = vertices[i]
    if (indexBitSize < intSize) {
      code += `${vName}_i < 2 ** ${indexBitSize}\n`
      code += `${vName}_n < 2 ** ${indexBitSize}\n`
    }
    code += `${vName}_n = ${vName}_i + 1\n\n`
  }

  code += '// Degree & Hamiltonian cycle continuity constraints\n'
  for (let i = 0; i < vertices.length; i++) {
    const curr = vertices[i]
    const outNeighbors = outAdj[curr]
    const inNeighbors = inAdj[curr]

    const outEdges = []
    for (const next of outNeighbors) {
      const arcName = getEdgeName(curr, next)
      outEdges.push(arcName)
      code += `${arcName} ? ${curr}_n = ${next}_i\n`
    }

    const inEdges = inNeighbors.map((prev) => getEdgeName(prev, curr))

    code += `1 += ${outEdges.join(' ')}\n`
    code += `1 += ${inEdges.join(' ')}\n\n`
  }

  return {
    code,
    vertices,
    edgeWeights
  }
}

export function decodeTspEdgesSolution(vertices, edgeWeights, inputVarsResults) {
  if (!inputVarsResults || inputVarsResults === false) {
    return null
  }

  const n = vertices.length
  const path = new Array(n + 1).fill(null)
  path[0] = vertices[0]

  for (let i = 0; i < n; i++) {
    const vName = vertices[i]
    const rawIdx = inputVarsResults[`${vName}_i`]
    const pos = Number(rawIdx)

    if (!Number.isInteger(pos) || pos < 1 || pos > n || path[pos] !== null) {
      return null
    }
    path[pos] = vName
  }

  const steps = []
  for (let i = 1; i < path.length; i++) {
    const from = path[i - 1]
    const to = path[i]
    const w = edgeWeights[getEdgeName(from, to)]
    if (w === undefined) return null

    steps.push({
      from,
      to,
      weight: w.toString()
    })
  }

  return {
    minCost: String(inputVarsResults.r ?? 0),
    path,
    steps
  }
}
