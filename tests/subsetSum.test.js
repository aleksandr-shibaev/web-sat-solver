import { describe, it, expect } from 'vitest'
import { dimacsToSubsetSum, parseSubsetSumSolution } from '../shared/domain/subsetSumCodec.js'

function solveSubsetSum(weights, target) {
  function search(i, sum) {
    if (i === weights.length) return sum === target ? [] : null

    const take = search(i + 1, sum + weights[i])
    if (take) return [1, ...take]

    const skip = search(i + 1, sum)
    if (skip) return [0, ...skip]

    return null
  }

  return search(0, 0n)
}

describe('dimacsToSubsetSum', () => {
  it('reduces CNF with a unique solution {a: true, b: false, r: true}', () => {
    // a = 1, b = 2, r = 3
    const dimacs = `
      p cnf 3 6
      1 2 -3 0
      -1 3 0
      -2 3 0
      1 2 3 0
      1 -2 -3 0
      -1 -2 -3 0
    `

    const { varsCount, target, weights } = dimacsToSubsetSum(dimacs)
    const solution = solveSubsetSum(weights.map(BigInt), BigInt(target))

    expect(solution).not.toBeNull()
    expect(parseSubsetSumSolution(solution.join(' '), varsCount)).toEqual([1, -2, 3])
  })

  it('returns null for a minimal 2-variable UNSAT formula', () => {
    const unsatDimacs = `
      p cnf 2 4
      1 2 0
      1 -2 0
      -1 2 0
      -1 -2 0
    `

    const { target, weights } = dimacsToSubsetSum(unsatDimacs)
    expect(solveSubsetSum(weights.map(BigInt), BigInt(target))).toBeNull()
  })
})
