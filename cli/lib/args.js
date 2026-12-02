import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { DEFAULT_SOLVER, SOLVER_NAMES } from './solvers.js'

const HELP_TEXT = `
Usage: node cli/index.js <file.eproto> [--solver <name>]

Options:
  -s, --solver <name>   SAT solver to use (default: ${DEFAULT_SOLVER} (WASM))
                        Available: ${SOLVER_NAMES.join(', ')}
  -h, --help            Show this help message
`.trim()

export function parseCliArgs(argv) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      solver: { type: 'string', short: 's', default: DEFAULT_SOLVER },
      help: { type: 'boolean', short: 'h', default: false }
    }
  })

  if (values.help) {
    console.log(HELP_TEXT)
    process.exit(0)
  }

  if (positionals.length !== 1) {
    throw new Error(
      positionals.length === 0
        ? `Missing input file.\n\n${HELP_TEXT}`
        : `Unexpected extra arguments: ${positionals.slice(1).join(', ')}`
    )
  }

  const solverName = values.solver.toLowerCase()
  if (!SOLVER_NAMES.includes(solverName)) {
    throw new Error(`Unknown solver "${solverName}". Available: ${SOLVER_NAMES.join(', ')}`)
  }

  const filePath = path.resolve(process.cwd(), positionals[0])
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`)
  }

  return { filePath, solverName }
}
