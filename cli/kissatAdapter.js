import { fileURLToPath } from 'node:url'

export async function createKissatSolver(publicBaseUrl) {
  const scriptUrl = new URL('libs/kissat/kissat.js', publicBaseUrl).href
  const wasmPath = fileURLToPath(new URL('libs/kissat/kissat.wasm', publicBaseUrl))

  const module = await import(scriptUrl)
  const createModule = module.default || module

  const mod = await createModule({
    locateFile: (fileName) => (fileName.endsWith('.wasm') ? wasmPath : fileName)
  })

  return (clauses) => {
    if (!clauses?.length) return {}

    const ptr = mod._wasm_kissat_init()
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
          mod._kissat_add(ptr, isNeg ? -id : id)
        }
        mod._kissat_add(ptr, 0)
      }

      const status = mod._wasm_kissat_solve(ptr)
      if (status !== 10) {
        return false
      }

      const assignment = {}
      for (let id = 1; id < nextId; id++) {
        assignment[idToName[id]] = mod._kissat_value(ptr, id) > 0 ? 1 : 0
      }
      return assignment
    } finally {
      mod._kissat_release(ptr)
    }
  }
}
