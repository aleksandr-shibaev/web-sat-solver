import { ref, onBeforeUnmount } from 'vue'
import { WORKER_EVENTS } from '../../shared/domain/workerEvents.js'
import { SOLVER_TYPES } from '../../shared/domain/solverTypes.js'

const createWorker = () =>
  new Worker(new URL('../../shared/domain/eproto.worker.js', import.meta.url), {
    type: 'module'
  })

const PROGRESS_DELAY_MS = 180

function formatTimestamp(date) {
  const pad2 = (n) => String(n).padStart(2, '0')
  const pad3 = (n) => String(n).padStart(3, '0')
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}.${pad3(date.getMilliseconds())}`
}

function buildTiming(startTime) {
  const endTime = new Date()
  return {
    startedAt: formatTimestamp(startTime),
    endedAt: formatTimestamp(endTime),
    duration: endTime - startTime
  }
}

export function useEprotoSolver({ onStart, onFinish } = {}) {
  const config = useRuntimeConfig()
  const isCalculating = ref(false)
  const progressMsg = ref('')

  let worker = null
  let progressTimeout = null
  let startTime = null

  const terminateWorker = () => {
    if (worker) {
      try {
        worker.terminate()
      } catch {}
      worker = null
    }
  }

  const clearTimerAndStatus = () => {
    if (progressTimeout) {
      clearTimeout(progressTimeout)
      progressTimeout = null
    }
    isCalculating.value = false
    progressMsg.value = ''
  }

  const executeWorker = (code, extraPayload = {}) => {
    onStart?.()
    terminateWorker()
    clearTimerAndStatus()

    startTime = new Date()

    progressTimeout = setTimeout(() => {
      isCalculating.value = true
      progressMsg.value = 'Solving...'
    }, PROGRESS_DELAY_MS)

    worker = createWorker()

    worker.onmessage = (e) => {
      const { type, payload } = e.data || {}

      if (type === WORKER_EVENTS.PROGRESS) {
        progressMsg.value = payload
        return
      }

      const timing = buildTiming(startTime)
      terminateWorker()
      clearTimerAndStatus()

      if (type === WORKER_EVENTS.SUCCESS) {
        onFinish?.({ ...payload, _timing: timing })
      } else if (type === WORKER_EVENTS.FAILURE) {
        //console.log(payload);
        const primaryMsg = payload?.message || payload?.msg || 'Solver Error occurred'
        const extraDetails = payload?.details
          ? `${payload.details}\n${payload.stack || ''}`.trim()
          : payload?.stack || ''

        onFinish?.({
          isCrashError: true,
          message: primaryMsg,
          details: extraDetails,
          _timing: timing
        })
      }
    }

    worker.onerror = (err) => {
      const timing = buildTiming(startTime)
      terminateWorker()
      clearTimerAndStatus()
      onFinish?.({
        isCrashError: true,
        message: err?.message || 'Worker thread crashed',
        details: '',
        _timing: timing
      })
    }

    worker.postMessage({
      code,
      baseUrl: new URL(config.app.baseURL, window.location.origin).href,
      ...extraPayload
    })
  }

  const solve = (code, { solverType = SOLVER_TYPES.KISSAT } = {}) =>
    executeWorker(code, { solverType })

  const applyExternalAssignment = (code, assignment) =>
    executeWorker(code, { externalAssignment: assignment })

  const compileToDimacs = (code) =>
    new Promise((resolve, reject) => {
      const exportWorker = createWorker()

      exportWorker.onmessage = (e) => {
        const { type, payload } = e.data || {}
        if (type === WORKER_EVENTS.PROGRESS) return
        exportWorker.terminate()
        if (type === WORKER_EVENTS.SUCCESS) resolve(payload)
        else reject(payload)
      }

      exportWorker.onerror = (err) => {
        exportWorker.terminate()
        reject(new Error(err?.message || 'Worker thread crashed'))
      }

      exportWorker.postMessage({
        code,
        extractDimacs: true,
        baseUrl: new URL(config.app.baseURL, window.location.origin).href
      })
    })

  const stop = () => {
    terminateWorker()
    clearTimerAndStatus()
    onFinish?.({
      isCrashError: true,
      message: 'Solver Error: Stopped by user'
    })
  }

  onBeforeUnmount(() => {
    terminateWorker()
    clearTimerAndStatus()
  })

  return {
    isCalculating,
    progressMsg,
    solve,
    stop,
    compileToDimacs,
    applyExternalAssignment
  }
}
