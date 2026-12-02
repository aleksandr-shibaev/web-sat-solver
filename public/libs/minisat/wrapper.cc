#include <cstdio>
#include <emscripten.h>

#include "minisat/simp/SimpSolver.h"

using namespace Minisat;

struct MinisatSolver : SimpSolver {
    vec<Lit> clause;

    MinisatSolver() {
        verbosity = 0;
    }
};

extern "C" {

EMSCRIPTEN_KEEPALIVE
void* ipasir_init() {
    return new MinisatSolver();
}

EMSCRIPTEN_KEEPALIVE
void ipasir_release(void* solver) {
    delete static_cast<MinisatSolver*>(solver);
}

EMSCRIPTEN_KEEPALIVE
void ipasir_add(void* solver, int lit) {
    auto* instance = static_cast<MinisatSolver*>(solver);

    if (lit == 0) {
        instance->addClause(instance->clause);
        instance->clause.clear();
        return;
    }

    const int var = (lit > 0 ? lit : -lit) - 1;

    while (var >= instance->nVars()) {
        instance->newVar();
    }

    instance->clause.push(mkLit(var, lit < 0));
}

EMSCRIPTEN_KEEPALIVE
int ipasir_solve(void* solver) {
    std::printf("[WASM] MiniSat\n");
    return static_cast<MinisatSolver*>(solver)->solve() ? 10 : 20;
}

EMSCRIPTEN_KEEPALIVE
int ipasir_val(void* solver, int lit) {
    if (lit == 0) {
        return 0;
    }

    auto* instance = static_cast<MinisatSolver*>(solver);

    const int var = (lit > 0 ? lit : -lit) - 1;

    if (var >= instance->nVars()) {
        return 0;
    }

    const lbool result = instance->modelValue(var);

    if (result == l_True) {
        return lit;
    }
    if (result == l_False) {
        return -lit;
    }
    
    return 0;
}

}  // extern "C"
