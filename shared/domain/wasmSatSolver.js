import { SOLVER_TYPES, WASM_SOLVERS } from './solverTypes.js'

const factoryCache = new Map()

function resolvePublicAsset(relativePath, baseUrl) {
  const normalizedBase =
    baseUrl.endsWith('/') || baseUrl.endsWith('.html') ? baseUrl : `${baseUrl}/`
  return new URL(relativePath, normalizedBase).href
}

function getSolverMeta(solverId) {
  const meta = WASM_SOLVERS.find((s) => s.id === solverId)
  if (!meta) {
    throw new Error(`Unknown WASM solver: "${solverId}"`)
  }
  return meta
}

async function instantiateWasmSolver(solverId, baseUrl) {
  const meta = getSolverMeta(solverId)

  if (!factoryCache.has(meta.id)) {
    const scriptUrl = resolvePublicAsset(meta.scriptPath, baseUrl)
    const module = await import(/* @vite-ignore */ scriptUrl)
    const factory = module.default || module.Module || module
    factoryCache.set(meta.id, factory)
  }

  const factory = factoryCache.get(meta.id)
  const assetDir = meta.scriptPath.slice(0, meta.scriptPath.lastIndexOf('/') + 1)

  const mod = await factory({
    locateFile: (fileName) => resolvePublicAsset(`${assetDir}${fileName}`, baseUrl)
  })

  return {
    init: mod._ipasir_init || mod._wasm_kissat_init || mod._kissat_init,
    add: mod._ipasir_add || mod._kissat_add,
    solve: mod._ipasir_solve || mod._wasm_kissat_solve || mod._wasm_cadical_solve,
    val: mod._ipasir_val || mod._kissat_value,
    release: mod._ipasir_release || mod._kissat_release
  }
}

export async function solveDimacsWithWasm(solverId, dimacsText, baseUrl) {
  const api = await instantiateWasmSolver(solverId, baseUrl)
  const ptr = api.init()
  let maxVar = 0

  try {
    const lines = String(dimacsText || '').split(/\r?\n/)
    for (const rawLine of lines) {
      const line = rawLine.trim()
      if (!line || line.startsWith('c')) {
        continue
      }

      if (line.startsWith('p')) {
        const declaredVars = Number(line.split(/\s+/)[2])
        if (Number.isInteger(declaredVars) && declaredVars > maxVar) {
          maxVar = declaredVars
        }
        continue
      }

      for (const token of line.split(/\s+/)) {
        const lit = Number(token)
        if (!Number.isInteger(lit)) {
          throw new Error(`Invalid literal in DIMACS input: "${token}"`)
        }
        if (lit !== 0) {
          const absLit = Math.abs(lit)
          if (absLit > maxVar) maxVar = absLit
        }
        api.add(ptr, lit)
      }
    }

    const status = api.solve(ptr)

    if (status === 10) {
      const model = []
      for (let v = 1; v <= maxVar; v++) {
        const res = api.val(ptr, v)
        model.push(res === 0 ? -v : res)
      }
      return `s SATISFIABLE\nv ${model.join(' ')} 0`
    }

    if (status === 20) {
      return 's UNSATISFIABLE'
    }

    return `s UNKNOWN (exit code ${status})`
  } finally {
    api.release(ptr)
  }
}

export async function createWasmSatSolver(solverId = SOLVER_TYPES.KISSAT, baseUrl) {
  const api = await instantiateWasmSolver(solverId, baseUrl)

  return (clauses) => {
    if (!clauses?.length) return {}

    const ptr = api.init()
    const nameToId = new Map()
    const idToName = ['']
    let nextId = 1

    const getVarId = (name) => {
      let id = nameToId.get(name)
      if (id === undefined) {
        id = nextId++
        nameToId.set(name, id)
        idToName.push(name)
      }
      return id
    }

    try {
      for (const clause of clauses) {
        for (const rawLit of clause) {
          const str = String(rawLit)
          const isNeg = str.startsWith('!')
          const varName = isNeg ? str.slice(1) : str
          const id = getVarId(varName)
          api.add(ptr, isNeg ? -id : id)
        }
        api.add(ptr, 0)
      }

      const status = api.solve(ptr)

      if (status !== 10) {
        return false
      }

      const assignment = {}
      const varsCount = nextId - 1
      for (let id = 1; id <= varsCount; id++) {
        const res = api.val(ptr, id)
        assignment[idToName[id]] = res > 0 ? 1 : 0
      }

      return assignment
    } finally {
      api.release(ptr)
    }
  }
}
