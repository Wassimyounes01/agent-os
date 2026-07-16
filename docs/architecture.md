# Agent OS — Architecture

Most agent stacks hardcode a model name into every call site. Agent OS does the opposite. A capability is a seat — a logical slot like fast, reader, coder, or judge — and each seat self-reports the task KINDS it can serve. The router builds a by_kind index at runtime and resolves kind → capable seat on every task, so swapping providers, adding a local model, or wiring an MCP tool never touches your call sites. Around that router sits a kernel that runs a goal in cycles (classify → route → act → record → decide), a store that unifies memory, a durable ledger, and a live-state continuity snapshot in one JSONL-backed layer, and per-kind token budgets so a classification never burns a code-file allowance. It ships with a $0 deterministic echo adapter, so `node examples/demo.cjs` runs a full agent loop with no API key, no network, and no cost — then you drop in your own models behind the same seats. Zero dependencies. Nothing throws into your loop.

## Flow

```mermaid
flowchart TD
    G["goal"] --> K["kernel.run()"]
    K --> C["classify → kind"]
    C --> R["router.route(kind)\nby_kind index → capable seat"]
    R --> S["seat.act(req)\nyour model, or the $0 echo adapter"]
    S --> M["store.remember + ledgerAppend"]
    M --> D{"resolved or maxCycles?"}
    D -- no --> C
    D -- yes --> O["trace + scoreboard + continuity snapshot"]
    classDef acc fill:#2e2952,stroke:#8B7CF6,color:#fff;
    class R acc;
    class M acc;
```

## How it fits together

Agent OS is a small set of pure-Node CommonJS modules with no dependencies. The router (lib/router.cjs) is the core idea: createRouter({ seats, defaultSeat }) indexes each seat by the task kinds it declares (a seat with kinds:'*' serves every kind) into a by_kind map, ordered by descending priority then registration order. route(kind) returns the best capable seat; when no seat is capable it warns and falls back to defaultSeat if configured, else throws a kind-named error — a forward-compatible skip-and-warn borrowed from production agent runtimes. Providers plug in behind seats via lib/adapters.cjs: echoAdapter() is a $0, keyless, fully deterministic act() function (classify hashes to a stable label, summarize returns a leading slice, code returns a stub), and bringYourOwn(fn, kinds, name) wraps any async model call into a seat. lib/budget.cjs maps kinds to floored max_tokens caps and an effort tier, with trim() applying a bytes/4 token estimate. lib/store.cjs unifies three concerns on JSONL: remember()/recall() over memory.jsonl, ledgerAppend()/scoreboard() over ledger.jsonl, and snapshot() — a bounded live-state block (cycle count, last goal, open work) that lets a fresh process resume. lib/kernel.cjs composes them: run(goal, {maxCycles}) loops classify → router.route → seat.act → store.remember + ledgerAppend → optional review → decide, capturing per-cycle errors into the trace so it never throws, and returns { goal, cycles, scoreboard, continuity }. bin/agent-os.cjs exposes init, run, and ledger; examples/demo.cjs runs the whole loop on the echo adapter and exits 0.

## Extending it

Every capability is a self-contained module. To add your own, follow the contract the existing
modules use and wire it into the entry point. Keep it portable — config via `.env`, no hardcoded
paths, no personal accounts.

## Design principles

1. **Route by capability, not by model name.** A seat is a logical slot you bind to any model; the router resolves task kinds to seats, so providers change and call sites don't.
2. **A goal is a bounded loop.** The kernel runs cycles until the work resolves — event-driven, never spinning, always returning a diffable trace.
3. **Continuity is a runtime property.** Live state lives on disk; a fresh process resumes knowing what was mid-flight instead of starting blind.
4. **$0 to try, yours to extend.** A deterministic echo adapter runs the whole loop with no key; real models drop in behind the same seats.
5. **Nothing throws into your loop.** Every layer is fail-open with bounded reads and atomic writes.
