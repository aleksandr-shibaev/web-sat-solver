const formatTime = (date) =>
  `${date.toTimeString().slice(0, 8)}.${String(date.getMilliseconds()).padStart(3, '0')}`

function printSection(title, lines) {
  if (!lines?.length) return
  console.log(`\n${title}`)
  for (const line of lines) console.log(`  ${line}`)
}

export function printStart(backendLabel, start) {
  console.log(`Backend: ${backendLabel}`)
  console.log(`Started at ${formatTime(start)};`)
}

export function printError(err, start, end = new Date()) {
  console.log(`  ended with error at ${formatTime(end)}; duration: ${end - start}ms\n`)
  console.error('ERROR:')
  if (err?.name === 'SolverError') {
    console.error(err.msg)
    if (err.details) console.error(err.details)
  } else {
    console.error(err?.message || err)
  }
}

export function printResult(result, start, end = new Date()) {
  console.log(`  ended at ${formatTime(end)}; duration: ${end - start}ms`)

  const isSat = result.results !== false
  console.log(`\nResult: ${isSat ? 'True' : 'False'}`)

  if (result.sat3Stats) {
    printSection('3-SAT', [
      `vars: ${result.sat3Stats.varsCount ?? '(empty)'}`,
      `clauses: ${result.sat3Stats.clausesCount ?? '(empty)'}`
    ])
  }

  if (!isSat) {
    printSection('binarySearchSteps', result.binarySearchSteps)
    console.log('')
    return
  }

  printSection('Format', result.format)
  printSection('binarySearchSteps', result.binarySearchSteps)

  if (result.inputVarsResults) {
    printSection(
      'Results',
      Object.entries(result.inputVarsResults).map(([k, v]) => `${k}: ${v}`)
    )
  }

  if (result.tokensLines?.length) {
    printSection(
      'Equations',
      result.tokensLines.map((tokens) => {
        const evaluated = tokens.map((t) => result.inputVarsResults?.[t] ?? t).join(' ')
        return `${evaluated}  --->  [ ${tokens.join(' ')} ]`
      })
    )
  }

  console.log('')
}
