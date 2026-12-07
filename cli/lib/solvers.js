import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { clausesToDimacs, parseDimacsSolution } from '../../shared/domain/dimacsCodec.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const LIBS_DIR = path.resolve(__dirname, '../../public/libs')
const KISSAT_DIR = path.join(LIBS_DIR, 'kissat')

export const SAT_BUNDLE_URL = pathToFileURL(path.join(LIBS_DIR, 'satBundle.min.js')).href

const MAX_STDIO_BUFFER = 64 * 1024 * 1024

async function createKissatCallback() {
  const scriptUrl = pathToFileURL(path.join(KISSAT_DIR, 'kissat.js')).href
  const wasmPath = path.join(KISSAT_DIR, 'kissat.wasm')

  const { default: createModule } = await import(scriptUrl)
  const mod = await createModule({
    locateFile: (file) => (file.endsWith('.wasm') ? wasmPath : file)
  })

  return (clauses) => {
    if (!clauses?.length) return {}

    const ptr = mod._wasm_kissat_init()
    const nameToId = new Map()
    const idToName = ['']

    const getId = (name) => {
      let id = nameToId.get(name)
      if (!id) {
        id = idToName.length
        nameToId.set(name, id)
        idToName.push(name)
      }
      return id
    }

    try {
      for (const clause of clauses) {
        for (const lit of clause) {
          const str = String(lit)
          const isNeg = str.startsWith('!')
          const id = getId(isNeg ? str.slice(1) : str)
          mod._kissat_add(ptr, isNeg ? -id : id)
        }
        mod._kissat_add(ptr, 0)
      }

      if (mod._wasm_kissat_solve(ptr) !== 10) return false

      const assignment = {}
      for (let id = 1; id < idToName.length; id++) {
        assignment[idToName[id]] = mod._kissat_value(ptr, id) > 0 ? 1 : 0
      }
      return assignment
    } finally {
      mod._kissat_release(ptr)
    }
  }
}

function createDimacsCallback(bin, args) {
  return (clauses) => {
    if (!clauses?.length) return {}

    const { dimacs, varMap, varsCount, clausesCount } = clausesToDimacs(clauses)
    console.log(`Invoking "${bin}" (${varsCount} vars, ${clausesCount} clauses)...`)

    try {
      const stdout = execFileSync(bin, args, {
        input: dimacs,
        encoding: 'utf8',
        maxBuffer: MAX_STDIO_BUFFER
      })
      return parseDimacsSolution(stdout, varMap)
    } catch (err) {
      if (err.code === 'ENOENT') {
        throw new Error(`Solver binary "${bin}" not found in PATH.`, { cause: err })
      }
      if (err.status === 10 || err.status === 20) {
        return parseDimacsSolution(err.stdout || '', varMap)
      }
      throw err
    }
  }
}

export const SOLVERS = {
  kissat: {
    label: 'Kissat (WASM)',
    create: createKissatCallback
  },
  builtin: {
    label: 'Built-in JS Solver',
    create: async () => null
  },
  z3: {
    label: 'Z3 SMT/SAT Solver (DIMACS)',
    create: async () => createDimacsCallback('z3', ['-in', '-dimacs'])
  },
  cadical: {
    label: 'CaDiCaL SAT Solver (DIMACS)',
    create: async () => createDimacsCallback('cadical', ['--quiet'])
  },
  cryptominisat: {
    label: 'CryptoMiniSat Solver (DIMACS)',
    create: async () => createDimacsCallback('cryptominisat5', ['--verb=0'])
  }
}

export const DEFAULT_SOLVER = 'kissat'
export const SOLVER_NAMES = Object.keys(SOLVERS)
