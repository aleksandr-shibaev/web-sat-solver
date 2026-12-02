#!/usr/bin/env bash
set -e

EMSDK_QUIET=1 source ~/emsdk/emsdk_env.sh
[ -d "src_repo" ] || git clone --depth 1 https://github.com/niklasso/minisat.git src_repo

cd src_repo
sed -i 's/friend Lit mkLit(Var var, bool sign = false);/friend Lit mkLit(Var var, bool sign);/' minisat/core/SolverTypes.h
sed -i 's/inline  Lit  mkLit     (Var var, bool sign)/inline  Lit  mkLit     (Var var, bool sign = false)/' minisat/core/SolverTypes.h
sed -i 's/"PRIi64/" PRIi64/g' minisat/utils/Options.h
sed -i 's/"PRIu64/" PRIu64/g' minisat/core/Solver.cc
sed -i 's/double Minisat::memUsedPeak() { return 0; }/double Minisat::memUsedPeak(bool) { return 0; }/' minisat/utils/System.cc
cd ..

em++ -O3 -DNDEBUG -D__STDC_LIMIT_MACROS -D__STDC_FORMAT_MACROS \
  -Isrc_repo \
  wrapper.cc \
  src_repo/minisat/utils/Options.cc \
  src_repo/minisat/utils/System.cc \
  src_repo/minisat/core/Solver.cc \
  src_repo/minisat/simp/SimpSolver.cc \
  -sMODULARIZE=1 \
  -sEXPORT_ES6=1 \
  -sENVIRONMENT=web,worker \
  -sFILESYSTEM=0 \
  -sALLOW_MEMORY_GROWTH=1 \
  -sINITIAL_MEMORY=16MB \
  -sSTACK_SIZE=1MB \
  -sEXPORTED_FUNCTIONS='["_ipasir_init","_ipasir_release","_ipasir_add","_ipasir_solve","_ipasir_val"]' \
  -o minisat.js

cp src_repo/LICENSE LICENSE
