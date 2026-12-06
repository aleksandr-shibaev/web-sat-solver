import { ref, onBeforeUnmount } from 'vue'
import { WORKER_EVENTS } from '../../shared/domain/workerEvents.js'
import { SOLVER_TYPES } from '../../shared/domain/solverTypes.js'

export function useDimacsSolver({ onSuccess, onError } = {}) {
  const config = useRuntimeConfig()
  const isCalculating = ref(false)
  const progressMsg = ref('')
  let worker = null

  const terminate = () => {
    if (worker) {
      worker.terminate()
      worker = null
    }
    isCalculating.value = false
    progressMsg.value = ''
  }

  const solve = (dimacs, solverType = SOLVER_TYPES.KISSAT) => {
    terminate()
    isCalculating.value = true
    progressMsg.value = 'Starting solver...'

    const startedAt = performance.now()
    worker = new Worker(new URL('../../shared/domain/dimacs.worker.js', import.meta.url), {
      type: 'module'
    })

    worker.onmessage = (e) => {
      const { type, payload } = e.data || {}
      if (type === WORKER_EVENTS.PROGRESS) {
        progressMsg.value = payload
        return
      }

      const duration = Math.round(performance.now() - startedAt)
      terminate()

      if (type === WORKER_EVENTS.SUCCESS) {
        onSuccess?.({ output: payload?.output || '', duration })
      } else {
        const msg = payload?.details
          ? `${payload.message}\n${payload.details}`
          : payload?.message || 'Solver failed'
        onError?.(msg)
      }
    }

    worker.onerror = (err) => {
      terminate()
      onError?.(err?.message || 'Worker thread crashed')
    }

    worker.postMessage({
      dimacs,
      solverType,
      baseUrl: new URL(config.app.baseURL, window.location.origin).href
    })
  }

  const stop = () => {
    terminate()
    onError?.('Stopped by user')
  }

  onBeforeUnmount(terminate)

  return { isCalculating, progressMsg, solve, stop }
}
