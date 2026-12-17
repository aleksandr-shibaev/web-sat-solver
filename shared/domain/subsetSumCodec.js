function parseDimacsCnf(dimacsText) {
  let varsCount = 0
  const clauses = []
  let current = []

  let lines = String(dimacsText || '').split(/\r?\n/)

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line || line.startsWith('c')) continue

    if (line.startsWith('p ')) {
      const [, format, vars] = line.split(/\s+/)
      if (format === 'cnf') varsCount = Math.max(varsCount, Number(vars) || 0)
      continue
    }

    for (const token of line.split(/\s+/)) {
      const lit = Number(token)
      if (!Number.isInteger(lit)) continue

      if (lit === 0) {
        if (current.length) clauses.push(current)
        current = []
      } else {
        varsCount = Math.max(varsCount, Math.abs(lit))
        current.push(lit)
      }
    }
  }

  if (current.length) clauses.push(current)
  return { varsCount, clauses }
}

function clauseToLinearEquation(clause, nextSlackId) {
  const uniqueLits = new Set()

  for (const lit of clause) {
    if (uniqueLits.has(-lit)) return { tautology: true, nextSlackId }
    uniqueLits.add(lit)
  }

  if (uniqueLits.size === 0) return { unsat: true, nextSlackId }

  const weights = new Map()
  let target = 1n

  for (const lit of uniqueLits) {
    if (lit > 0) {
      weights.set(lit, 1n)
    } else {
      weights.set(-lit, -1n)
      target -= 1n
    }
  }

  let slackId = nextSlackId
  for (let pow = 1n; pow < uniqueLits.size; pow *= 2n) {
    weights.set(slackId++, -pow)
  }

  return { target, weights, nextSlackId: slackId }
}

const absBigInt = (n) => (n < 0n ? -n : n)

function formatResult(varsCount, target, weights) {
  const targetStr = target.toString()

  return {
    text: `p subset ${weights.length} ${targetStr}\n${weights.join(' ')}\n`,
    itemsCount: weights.length,
    varsCount,
    target: targetStr,
    weights
  }
}

export function dimacsToSubsetSum(dimacsText) {
  const { varsCount, clauses } = parseDimacsCnf(dimacsText)

  let nextSlackId = varsCount + 1
  const equations = []

  for (const clause of clauses) {
    const eq = clauseToLinearEquation(clause, nextSlackId)
    nextSlackId = eq.nextSlackId

    if (eq.unsat) {
      return formatResult(varsCount, 1n, [])
    }

    if (!eq.tautology) {
      equations.push(eq)
    }
  }

  if (equations.length === 0) {
    return formatResult(varsCount, 0n, Array(varsCount).fill('0'))
  }

  const totalVars = nextSlackId - 1
  const globalWeights = Array(totalVars).fill(0n)
  let globalTarget = 0n
  let multiplier = 1n

  for (const { target, weights } of equations) {
    let top = absBigInt(target) + 1n

    for (const [varId, coeff] of weights) {
      if (coeff === 0n) continue
      globalWeights[varId - 1] += coeff * multiplier
      top += absBigInt(coeff)
    }

    const shift = BigInt((top - 1n).toString(2).length)
    globalTarget += target * multiplier
    multiplier <<= shift
  }

  return formatResult(varsCount, globalTarget, globalWeights.map(String))
}

const UNSAT_LINES = new Set(['unsat', 'UNSAT', 's UNSATISFIABLE'])
const SAT_LINES = new Set(['sat', 'SAT', 's SATISFIABLE'])

export function parseSubsetSumSolution(rawOutput, varsCount) {
  const bits = []

  for (const rawLine of String(rawOutput || '').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('c') || line.includes(':')) continue

    if (UNSAT_LINES.has(line)) return false
    if (SAT_LINES.has(line)) continue

    const cleanLine = line.replace(/^(v|V|SAT|sat)\s+/, '')

    for (const token of cleanLine.split(/\s+/)) {
      if (token !== '0' && token !== '1') return null
      bits.push(Number(token))
    }
  }

  if (bits.length === 0 || bits.length < varsCount) return null

  return bits.slice(0, varsCount).map((bit, i) => (bit === 1 ? i + 1 : -(i + 1)))
}
