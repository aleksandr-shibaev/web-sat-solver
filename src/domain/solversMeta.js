export const REPO_BLOB_BASE = 'https://github.com/aleksandr-shibaev/web-sat-solver/tree/main/'

export const WASM_SOLVERS_INFO = [
  {
    name: 'Kissat',
    buildScript: 'public/libs/kissat/build.sh',
    sourceUrl: 'https://github.com/arminbiere/kissat',
    licenseUrl: 'libs/kissat/LICENSE',
    licenseLabel: 'MIT License'
  },
  {
    name: 'CaDiCaL',
    buildScript: 'public/libs/cadical/build.sh',
    sourceUrl: 'https://github.com/arminbiere/cadical',
    licenseUrl: 'libs/cadical/LICENSE',
    licenseLabel: 'MIT License'
  },
  {
    name: 'MapleSAT',
    buildScript: 'public/libs/maplesat/build.sh',
    sourceUrl: 'https://github.com/curtisbright/maplesat',
    licenseUrl: 'libs/maplesat/LICENSE',
    licenseLabel: 'MIT License'
  },
  {
    name: 'Glucose',
    buildScript: 'public/libs/glucose/build.sh',
    sourceUrl: 'https://github.com/audemard/glucose',
    licenseUrl: 'libs/glucose/LICENSE',
    licenseLabel: 'MIT License'
  },
  {
    name: 'MiniSat',
    buildScript: 'public/libs/minisat/build.sh',
    sourceUrl: 'https://github.com/niklasso/minisat',
    licenseUrl: 'libs/minisat/LICENSE',
    licenseLabel: 'MIT License'
  }
]
