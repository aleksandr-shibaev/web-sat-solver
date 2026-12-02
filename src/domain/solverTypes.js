export const SOLVER_TYPES = Object.freeze({
  MINISAT: 'minisat',
  GLUCOSE: 'glucose',
  MAPLESAT: 'maplesat',
  CADICAL: 'cadical',
  KISSAT: 'kissat',
  BUILTIN: 'builtin'
})

export const WASM_SOLVERS = Object.freeze([
  {
    id: SOLVER_TYPES.KISSAT,
    label: 'Kissat',
    scriptPath: 'libs/kissat/kissat.js',
    description: 'High-performance C SAT solver'
  },
  {
    id: SOLVER_TYPES.CADICAL,
    label: 'CaDiCaL',
    scriptPath: 'libs/cadical/cadical.js',
    description: 'Modern inprocessing SAT solver'
  },
  {
    id: SOLVER_TYPES.MAPLESAT,
    label: 'MapleSAT',
    scriptPath: 'libs/maplesat/maplesat.js',
    description: 'Learning Rate Branching (LRB) solver'
  },
  {
    id: SOLVER_TYPES.GLUCOSE,
    label: 'Glucose',
    scriptPath: 'libs/glucose/glucose.js',
    description: 'LBD-based clause management solver'
  },
  {
    id: SOLVER_TYPES.MINISAT,
    label: 'MiniSat',
    scriptPath: 'libs/minisat/minisat.js',
    description: 'Classic CDCL SAT solver (2010)'
  }
])
