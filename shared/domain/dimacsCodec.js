export function parseDimacsModel(rawOutput) {
  const text = String(rawOutput || '').trim()
  if (!text) return null

  const model = []

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()

    if (!line || line.startsWith('c') || line.includes(':')) {
      continue
    }

    if (line === 'unsat' || line === 'UNSAT' || line === 's UNSATISFIABLE') {
      return false
    }

    if (line === 'sat' || line === 'SAT' || line === 's SATISFIABLE') {
      continue
    }

    const cleanLine = line.replace(/^(v|SAT|sat)\s+/, '')

    for (const token of cleanLine.split(/\s+/)) {
      const num = Number(token)
      if (Number.isInteger(num) && num !== 0) {
        model.push(num)
      }
    }
  }

  return model.length > 0 ? model : null
}

function applyModelToLinks(links, satModel = []) {
  const merged = { ...links }

  for (let i = 0; i < satModel.length; i++) {
    const lit = satModel[i]
    if (lit !== 0) {
      merged[`ødimacs_${Math.abs(lit)}`] = lit > 0 ? 'true' : 'false'
    }
  }

  return merged
}

function collectValues(links, inputVars = [], types = {}, size = {}) {
  const valueLinks = (val) => {
    if (typeof val === 'string' && val[0] === '!') {
      const inner = valueLinks(val.slice(1))
      if (inner === 'true') return 'false'
      if (inner === 'false') return 'true'
      return '!' + inner
    }
    return val in links ? valueLinks(links[val]) : val
  }

  const getBool = (token) => {
    const res = valueLinks(token)
    if (res === 'true') return 'true'
    if (res === 'false') return 'false'
    return typeof res === 'string' && res[0] === '!' ? 'true' : 'false'
  }

  const result = {}
  const { totalBits = 0, fractionBits = 0 } = size

  for (const v of inputVars) {
    if (types[v] === 'boolean') {
      result[v] = getBool(v)
      continue
    }

    const root = valueLinks(v)

    if (root !== v && !(root in types)) {
      result[v] = root
      continue
    }

    let raw = 0n
    for (let b = 0; b < totalBits - 1; b++) {
      if (getBool(`${root}:${b}`) === 'true') raw |= 1n << BigInt(b)
    }
    if (totalBits > 0 && getBool(`${root}:${totalBits - 1}`) === 'true') {
      raw -= 1n << BigInt(totalBits - 1)
    }

    if (fractionBits === 0) {
      result[v] = raw.toString()
    } else {
      const scale = 5n ** BigInt(fractionBits)
      const scaled = raw * scale
      const neg = scaled < 0n ? '-' : ''
      const digits = (scaled < 0n ? -scaled : scaled).toString().padStart(fractionBits + 1, '0')
      const intPart = digits.slice(0, -fractionBits)
      const fracPart = digits.slice(-fractionBits).replace(/0+$/, '')
      result[v] = fracPart ? `${neg}${intPart}.${fracPart}` : `${neg}${intPart}`
    }
  }

  return result
}

function formatOutputLines(inputLines = [], vars = {}) {
  return inputLines.map((line) =>
    String(line).replace(/\$\{([^}]+)\}/g, (match, key) => (key in vars ? vars[key] : match))
  )
}

export function decodeDimacsResult(dimacsData, satModel = []) {
  if (!dimacsData || dimacsData.status === 'UNSAT' || satModel === false) {
    return {
      isSat: false,
      vars: {},
      entries: [],
      formatted: []
    }
  }

  const fullLinks = applyModelToLinks(dimacsData.links, satModel)
  const types = dimacsData.types || {}
  const vars = collectValues(fullLinks, dimacsData.inputVars, types, dimacsData.size)
  const formatted = formatOutputLines(dimacsData.format, vars)

  const entries = Object.entries(vars).map(([name, value]) => ({
    name,
    value,
    operator: types[name] === 'boolean' ? '==' : '='
  }))

  return {
    isSat: true,
    vars,
    entries,
    formatted
  }
}
