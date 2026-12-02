#!/usr/bin/env bash
set -e

EMSDK_QUIET=1 source ~/emsdk/emsdk_env.sh
[ -d "src_repo" ] || git clone --depth 1 https://github.com/audemard/glucose.git src_repo

sed -i 's/printf("c |  Eliminated clauses:/if (verbosity > 0) printf("c |  Eliminated clauses:/g' src_repo/simp/SimpSolver.cc

em++ -O3 -DNDEBUG -D__STDC_LIMIT_MACROS -D__STDC_FORMAT_MACROS \
  -Isrc_repo \
  wrapper.cc \
  src_repo/utils/Options.cc \
  src_repo/utils/System.cc \
  src_repo/core/Solver.cc \
  src_repo/core/lcm.cc \
  src_repo/simp/SimpSolver.cc \
  -sMODULARIZE=1 \
  -sEXPORT_ES6=1 \
  -sENVIRONMENT=web,worker \
  -sFILESYSTEM=0 \
  -sALLOW_MEMORY_GROWTH=1 \
  -sINITIAL_MEMORY=16MB \
  -sSTACK_SIZE=1MB \
  -sEXPORTED_FUNCTIONS='["_ipasir_init","_ipasir_release","_ipasir_add","_ipasir_solve","_ipasir_val"]' \
  -o glucose.js

cp src_repo/LICENSE LICENSE
