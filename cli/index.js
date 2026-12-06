import fs from 'node:fs'
import process from 'node:process'
import { parseCliArgs } from './lib/args.js'
import { printError, printResult, printStart } from './lib/reporter.js'
import { SAT_BUNDLE_URL, SOLVERS } from './lib/solvers.js'

let options

try {
  options = parseCliArgs(process.argv.slice(2))
} catch (err) {
  console.error(`Error: ${err.message}`)
  process.exit(1)
}

const { EquationSolver } = await import(SAT_BUNDLE_URL)
const backend = SOLVERS[options.solverName]
const code = fs.readFileSync(options.filePath, 'utf8')

const solver = EquationSolver.create()
solver.setSatSolverCallback(await backend.create())

const start = new Date()
printStart(backend.label, start)

try {
  const result = solver.solve(code)
  printResult(result, start)
} catch (err) {
  printError(err, start)
  process.exit(1)
}
