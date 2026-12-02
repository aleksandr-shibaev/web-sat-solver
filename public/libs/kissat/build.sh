#!/usr/bin/env bash
set -e

EMSDK_QUIET=1 source ~/emsdk/emsdk_env.sh
[ -d "src_repo" ] || git clone --depth 1 https://github.com/arminbiere/kissat.git src_repo

cd src_repo
rm -rf build
emconfigure ./configure --compact --quiet
emmake make -C build -j"$(nproc)" libkissat.a
cd ..

emcc -O3 -DNDEBUG \
  wrapper.c \
  src_repo/build/libkissat.a \
  -sMODULARIZE=1 \
  -sEXPORT_ES6=1 \
  -sENVIRONMENT=web,worker,node \
  -sFILESYSTEM=0 \
  -sALLOW_MEMORY_GROWTH=1 \
  -sINITIAL_MEMORY=16MB \
  -sSTACK_SIZE=1MB \
  -sEXPORTED_FUNCTIONS='["_wasm_kissat_init","_kissat_release","_kissat_add","_wasm_kissat_solve","_kissat_value","_kissat_signature"]' \
  -o kissat.js

cp src_repo/LICENSE LICENSE
