import { WORKER_EVENTS } from './workerEvents.js'
import { solveDimacsWithWasm } from './wasmSatSolver.js'
import { SOLVER_TYPES } from './solverTypes.js'

self.addEventListener('message', async (e) => {
  const { dimacs, solverType = SOLVER_TYPES.KISSAT, baseUrl } = e.data || {}

  try {
    postMessage({
      type: WORKER_EVENTS.PROGRESS,
      payload: `Solving DIMACS with ${solverType}...`
    })

    const output = await solveDimacsWithWasm(solverType, dimacs, baseUrl)

    postMessage({
      type: WORKER_EVENTS.SUCCESS,
      payload: { output }
    })
  } catch (err) {
    postMessage({
      type: WORKER_EVENTS.FAILURE,
      payload: {
        message: err?.message || 'DIMACS solver error',
        details: err?.stack || ''
      }
    })
  }
})
