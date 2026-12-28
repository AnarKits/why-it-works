#!/bin/bash
# Compiles Lua to WebAssembly for the calculator page: site/static/calc/lua.mjs and lua.wasm. Needs Emscripten (emcc) on the path.
# csrc is Lua 5.1.5 (MIT, lua.org) changed to read the newer syntax Path of Building uses (goto, continue, const, +=, ?., |x| -> ...), with its bit library and lua-utf8.
cd "$(dirname "$0")"; out=../../../site/static/calc; mkdir -p $out
emcc -O3 -DNDEBUG -w -fwasm-exceptions -sSUPPORT_LONGJMP=wasm -Icsrc csrc/*.c -o $out/lua.mjs -sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=web,worker,node \
 -sALLOW_MEMORY_GROWTH -sINITIAL_MEMORY=64MB -sMAXIMUM_MEMORY=2GB -sSTACK_SIZE=4MB -sFORCE_FILESYSTEM -sWASM_BIGINT -sEXPORTED_RUNTIME_METHODS=FS,ccall,HEAPU8,wasmMemory \
 -sEXPORTED_FUNCTIONS=_w_boot,_w_ask,_w_kb,_w_mode,_w_gc,_malloc,_free
