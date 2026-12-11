/**
 * Parses strict DIMACS-like Subset Sum input:
 *   c optional comment
 *   p subset <N> <TARGET>
 *   <num_1> <num_2> ... <num_N>
 *
 * @param {string} rawText
 * @returns {{ count: number, target: bigint, numbers: bigint[], error?: string }}
 */
export function parseSubsetSumDimacs(rawText) {
  const lines = String(rawText || '').split(/\r?\n/)
  let headerFound = false
  let expectedCount = 0
  let target = 0n
  const numbers = []

  for (let i = 0; i < lines.length; i++) {
    const lineNum = i + 1
    // Strip comments ('c ...' at line start or inline '//', '#')
    const trimmed = lines[i].replace(/(\/\/|#).*$/, '').trim()
    if (!trimmed || /^c(\s|$)/i.test(trimmed)) continue

    if (/^p\s+/i.test(trimmed)) {
      if (headerFound) {
        return {
          count: 0,
          target: 0n,
          numbers: [],
          error: `Line ${lineNum}: duplicate problem header "p".`
        }
      }

      const parts = trimmed.split(/\s+/)
      if (parts.length !== 4 || parts[1].toLowerCase() !== 'subset') {
        return {
          count: 0,
          target: 0n,
          numbers: [],
          error: `Line ${lineNum}: expected "p subset <N> <TARGET>", got "${trimmed}".`
        }
      }

      if (!/^\d+$/.test(parts[2]) || Number(parts[2]) < 1) {
        return {
          count: 0,
          target: 0n,
          numbers: [],
          error: `Line ${lineNum}: element count N must be a positive integer, got "${parts[2]}".`
        }
      }

      if (!/^-?\d+$/.test(parts[3])) {
        return {
          count: 0,
          target: 0n,
          numbers: [],
          error: `Line ${lineNum}: target sum must be an integer, got "${parts[3]}".`
        }
      }

      headerFound = true
      expectedCount = Number(parts[2])
      target = BigInt(parts[3])
      continue
    }

    if (!headerFound) {
      return {
        count: 0,
        target: 0n,
        numbers: [],
        error: `Line ${lineNum}: expected "p subset <N> <TARGET>" header before numbers.`
      }
    }

    const tokens = trimmed.split(/[\s,]+/).filter(Boolean)
    for (const tok of tokens) {
      if (!/^-?\d+$/.test(tok)) {
        return {
          count: 0,
          target: 0n,
          numbers: [],
          error: `Line ${lineNum}: invalid integer "${tok}".`
        }
      }
      numbers.push(BigInt(tok))
    }
  }

  if (!headerFound) {
    return {
      count: 0,
      target: 0n,
      numbers: [],
      error: 'Missing problem header: "p subset <N> <TARGET>".'
    }
  }

  if (numbers.length !== expectedCount) {
    return {
      count: 0,
      target,
      numbers,
      error: `Header declares N = ${expectedCount} elements, but found ${numbers.length}.`
    }
  }

  return {
    count: expectedCount,
    target,
    numbers
  }
}

/**
 * Generates .eproto code for Subset Sum using bucket adder (++=).
 * Supports both positive-only and mixed signed integers.
 *
 * @param {bigint} targetSum
 * @param {bigint[]} numbers
 * @returns {string}
 */
export function generateSubsetSumCode(targetSum, numbers) {
  const s = BigInt(targetSum)
  const hasNegative = s < 0n || numbers.some((n) => n < 0n)

  if (!hasNegative) {
    const maxVal = s > 0n ? s : 1n
    const intSize = maxVal.toString(2).length

    const terms = []
    let removed = 0

    numbers.forEach((num, idx) => {
      if (num <= s) {
        terms.push(`(${num} ?* x${idx + 1})`)
      } else {
        removed++
      }
    })

    let code = `// Subset Sum (N = ${numbers.length}, target = ${s}, unsigned)\n`
    code += `size + ${intSize} 0\n\n`

    if (removed > 0) {
      code += `// Pruned ${removed} element(s) greater than target ${s}\n`
    }

    if (terms.length === 0) {
      code += `${s} = 0\n`
    } else {
      code += `${s} ++= ${terms.join(' ')}\n`
    }

    return code
  }

  // Signed mode (supports negative integers)
  let posSum = 0n
  let negSum = 0n

  for (const num of numbers) {
    if (num < 0n) {
      negSum += num
    } else {
      posSum += num
    }
  }

  const absS = s < 0n ? -s : s
  const maxMagnitude = [posSum, -negSum, absS, 1n].reduce((a, b) => (a > b ? a : b))
  const intSize = maxMagnitude.toString(2).length

  const terms = []
  let removed = 0

  numbers.forEach((num, idx) => {
    // Prune elements whose magnitude exceeds total reachable span
    const reachableSpan = posSum - negSum + absS
    const absNum = num < 0n ? -num : num
    if (absNum <= reachableSpan) {
      terms.push(`(${num} ?* x${idx + 1})`)
    } else {
      removed++
    }
  })

  let code = `// Subset Sum (N = ${numbers.length}, target = ${s}, signed)\n`
  code += `size ${intSize} 0\n\n`

  if (removed > 0) {
    code += `// Pruned ${removed} unreachable element(s)\n`
  }

  if (terms.length === 0) {
    code += `${s} = 0\n`
  } else {
    code += `${s} ++= ${terms.join(' ')}\n`
  }

  return code
}

/**
 * Decodes solver output variables into DIMACS output lines and visual item cards.
 *
 * @param {bigint[]} numbers
 * @param {Record<string, any> | false} inputVarsResults
 */
export function decodeSubsetSumSolution(numbers, inputVarsResults) {
  if (!inputVarsResults || inputVarsResults === false) {
    return null
  }

  const allItems = []
  const pickedItems = []
  const bits = []

  numbers.forEach((num, idx) => {
    const varName = `x${idx + 1}`
    const rawVal = inputVarsResults[varName]
    const isPicked = rawVal === true || rawVal === 'true' || rawVal === 1 || rawVal === '1'

    bits.push(isPicked ? '1' : '0')
    const item = {
      index: idx + 1,
      varName,
      value: num.toString(),
      picked: isPicked
    }
    allItems.push(item)
    if (isPicked) {
      pickedItems.push(item)
    }
  })

  const dimacsOutput = `s SATISFIABLE\nv ${bits.join(' ')}`

  return {
    allItems,
    pickedItems,
    bitVector: bits.join(' '),
    dimacsOutput
  }
}
