#include <stdio.h>
#include "src_repo/src/kissat.h"

kissat* wasm_kissat_init(void) {
    kissat* solver = kissat_init();
    kissat_set_option(solver, "congruence", 0);
    return solver;
}

int wasm_kissat_solve(kissat* solver) {
    printf("[WASM] Kissat\n");
    return kissat_solve(solver);
}
