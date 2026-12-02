import { WORKER_EVENTS } from './workerEvents.js'
import { clausesToDimacs } from './dimacsCodec.js'
import { createWasmSatSolver } from './wasmSatSolver.js'
import { SOLVER_TYPES } from './solverTypes.js'

let EquationSolverClass = null

self.addEventListener('message', async (e) => {
  const {
    code,
    baseUrl,
    extractDimacs,
    externalAssignment,
    solverType = SOLVER_TYPES.KISSAT
  } = e.data || {}

  try {
    if (!EquationSolverClass) {
      const bundleUrl = new URL('libs/satBundle.min.js', baseUrl).href
      const module = await import(/* @vite-ignore */ bundleUrl)
      EquationSolverClass = module.EquationSolver || module.default
    }

    const solver = EquationSolverClass.create()

    solver.addOnProgress((msg) => {
      postMessage({
        type: WORKER_EVENTS.PROGRESS,
        payload: msg
      })
    })

    if (extractDimacs) {
      let exported = null
      solver.setSatSolverCallback((clauses) => {
        exported = clausesToDimacs(clauses)
        return false
      })
      solver.solve(code)

      postMessage({
        type: WORKER_EVENTS.SUCCESS,
        payload: exported || clausesToDimacs([])
      })
      return
    }

    if (externalAssignment !== undefined) {
      solver.setSatSolverCallback(() => externalAssignment)
    } else if (solverType !== SOLVER_TYPES.BUILTIN) {
      const wasmCallback = await createWasmSatSolver(solverType, baseUrl)
      solver.setSatSolverCallback(wasmCallback)
    }

    const readyResult = solver.solve(code)

    postMessage({
      type: WORKER_EVENTS.SUCCESS,
      payload: readyResult
    })
  } catch (err) {
    postMessage({
      type: WORKER_EVENTS.FAILURE,
      payload: {
        name: err?.name || 'SolverError',
        msg: err?.msg || err?.message || 'Solver Error occurred',
        message: err?.message || err?.msg || 'Solver Error occurred',
        details: err?.details || '',
        line: err?.line,
        type: err?.type,
        stack: err?.stack || ''
      }
    })
  }
})
