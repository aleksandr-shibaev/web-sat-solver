#include <cstdio>

extern "C" {
    int ipasir_solve(void* solver);

    int wasm_cadical_solve(void* solver) {
        std::printf("[WASM] CaDiCaL\n");
        return ipasir_solve(solver);
    }
}
