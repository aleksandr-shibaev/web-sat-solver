#!/usr/bin/env bash
set -e

EMSDK_QUIET=1 source ~/emsdk/emsdk_env.sh
[ -d "src_repo" ] || git clone --depth 1 https://github.com/arminbiere/cadical.git src_repo

cd src_repo
emconfigure ./configure
emmake make -C build -j"$(nproc)" libcadical.a
cd ..

em++ -O3 -DNDEBUG \
  wrapper.cc \
  src_repo/build/libcadical.a \
  -sMODULARIZE=1 \
  -sEXPORT_ES6=1 \
  -sENVIRONMENT=web,worker \
  -sFILESYSTEM=0 \
  -sALLOW_MEMORY_GROWTH=1 \
  -sINITIAL_MEMORY=16MB \
  -sSTACK_SIZE=1MB \
  -sEXPORTED_FUNCTIONS='["_ipasir_init","_ipasir_release","_ipasir_add","_wasm_cadical_solve","_ipasir_val","_ipasir_signature"]' \
  -o cadical.js

cp src_repo/LICENSE LICENSE
