<!-- Agent OS — white-label. No personal or company identifiers in this file by design. -->

<p align="center">
  <img src="assets/hero.svg" alt="Agent OS" width="100%">
</p>

<h1 align="center">🧩 Agent OS</h1>

Give your app one place to choose which model or tool handles each kind of work. Switching the model that reviews code can then leave the rest of your app alone.

## Should a label and a code fix get the same response budget?

Suppose a support app labels a ticket and later generates a code fix. With the default budgets, `classify` gets a 300-token cap and `code` gets 8,000. The app can send each job to a different registered tool and record which one handled it.

- **Switch providers** — Register a new summarizer for the same task type. Keep the existing request format wherever your team asks for summaries.
- **Investigate a stalled job** — Check the saved cycle history and latest snapshot to see which step ran before the interruption.

> [!TIP]
> Run `node examples/demo.cjs` from the project folder. Follow the `echo` tool through the printed cycles, then find the scoreboard and saved state summary.

The included demo repeats input locally. To produce an actual answer or edit, supply a tool that can do the work and a check that can judge the result.

## Route order totals to a calculator and explanations to a writer

A general chat can write a helpful receipt and still slip on arithmetic. Hardcoding a calculator into every receipt screen makes changing the tool later a separate project.

**Worked example** — Register a calculator for `total` at priority 10 and a general writer for all jobs at priority 0. Ask the router for `total`, then `explain`. Check that it picks the calculator first and the writer second. In your app, send three items at eight dollars to the calculator and pass its $24 result to the writer.

**What you gain** — A routing test can catch a wrong assignment before any model call. Swap one registered tool and rerun the same two requests.

**When to keep it simple** — Use a direct function call if all you need is addition. You supply the calculator and writer.

[Compare related tools](../../../genesis-suite/blob/codex/initial-release/TOOLS.md) · [Test against your current workflow](../../../genesis-suite/blob/codex/initial-release/WORKFLOWS.md)

<details>
<summary><strong>Technical overview</strong></summary>

<p align="center">
  <b>A tiny, self-hostable operating system for autonomous agents: one kernel that routes each task to the right capability by KIND, runs work in cycles, and records everything — zero dependencies, $0 to run, bring your own models.</b><br>
  <sub>Most agent stacks hardcode a model name into every call site. Agent OS does the opposite. A capability is a seat — a logical slot like fast, reader, coder, or judge — and each seat self-reports the task KINDS it can serve. The router builds a by_kind index at runtime and resolves kind → capable seat on every task, so swapping providers, adding a local model, or wiring an MCP tool never touches your call sites. Around that router sits a kernel that runs a goal in cycles (classify → route → act → record → decide), a store that unifies memory, a durable ledger, and a live-state continuity snapshot in one JSONL-backed layer, and per-kind token budgets so a classification never burns a code-file allowance. It ships with a $0 deterministic echo adapter, so `node examples/demo.cjs` runs a full agent loop with no API key, no network, and no cost — then you drop in your own models behind the same seats. Zero dependencies. Nothing throws into your loop.</sub>
</p>

</details>

<p align="center">
<img src="https://img.shields.io/badge/license-MIT-8B7CF6" alt="MIT">
<img src="https://img.shields.io/badge/node-%3E%3D18-8B7CF6" alt="node >= 18">
<img src="https://img.shields.io/badge/self--hosted-%240%20to%20run-8B7CF6" alt="$0 to run">
</p>

<p align="center">
<code>autonomous-agents</code> · <code>by-kind-routing</code> · <code>agent-kernel</code> · <code>byo-models</code> · <code>continuity</code> · <code>zero-deps</code>
</p>

---

## Why Agent OS

Every agent framework eventually hits the same wall: the model name is glued to the call site. Change providers and you refactor everything; add a cheaper model for mechanical work and you thread a flag through ten functions; wire a new tool and your prompts break. Agent OS removes the glue. The unit of capability is a seat — a name you bind to whatever you run — and a seat declares the task kinds it can serve. The router keeps a by_kind index and answers one question at run time: do I have a capability for this kind? That single indirection is what lets a kernel stay identical while the models underneath change completely. On top of it, the kernel runs a goal as a short cycle loop and records every step to a durable ledger, the store carries live state across restarts so a fresh process resumes knowing what was mid-flight, and per-kind budgets keep fast work fast without starving reasoning. The whole thing runs for $0 out of the box on a deterministic echo adapter — you see a real agent loop execute before you spend a cent — and then you bring your own models behind the exact same seats.

---

## What it does

| Module | What it does | Signal |
|---|---|---|
| **createRouter()** | Builds a by_kind index over seats and resolves kind → best capable seat at run time; unknown kinds skip-and-warn to a default seat instead of crashing | swap models, never touch call sites |
| **createKernel()** | Runs a goal in cycles — classify → route → act → record → decide — and returns a full trace, scoreboard, and continuity block | a real agent loop, composable |
| **createStore()** | One JSONL-backed layer for memory, a durable ledger, and a bounded live-state snapshot that survives process restarts | resume knowing what was mid-flight |
| **echoAdapter() / bringYourOwn()** | A $0 deterministic provider so the demo runs with no key; bringYourOwn(fn, kinds) wraps any real model into a seat | $0 to try, yours to extend |
| **createCatalog()** | A deduplicated registry of the capabilities the ecosystem ships — engines (runnable modules) and packs (templates, prompts, playbooks, checklists, tools) — each tagged by `kind` so it lines up with the router | one map of what the system can do |

---

## Architecture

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

---

## Quickstart

```bash
# 1. run a full agent loop with NO api key, NO network, $0 (deterministic echo adapter)
node examples/demo.cjs

# 2. scaffold a config in your own project
node bin/agent-os.cjs init

# 3. run the kernel on your own goal
node bin/agent-os.cjs run "Summarize the repository and propose the next improvement."

# 4. read the scoreboard — cycles, kinds, success rate
node bin/agent-os.cjs ledger

# 5. browse the capability registry (optionally filter by kind)
node bin/agent-os.cjs packs
node bin/agent-os.cjs packs template
```

> Everything runs on the $0 echo adapter until you bring your own models. To wire a real model, register a seat: `router.register(bringYourOwn(async ({prompt}) => callYourModel(prompt), ['code','summarize'], 'coder'))`. Seats are names you choose; the router resolves task kinds to them. State lives under `./.agent-os` (memory.jsonl + ledger.jsonl). Nothing in the kernel ever throws into your loop.

---

## See it run

<p align="center">
  <img src="assets/product.svg" alt="Agent OS — product shot" width="100%">
</p>

---

## Capability registry

The kernel routes by `kind`; the registry (`lib/catalog.cjs`) is the map of what capabilities exist to route *to*. Each entry is either an **engine** (a runnable module — a fusion engine, a memory, a router, a code-review pass) or a **pack** (a content/tooling capability — templates, prompt packs, playbooks, checklists, small tools), and every entry carries a `kind` so it lines up with a router seat. It is deduplicated: each capability appears exactly once.

```js
const { createCatalog } = require('./lib/catalog.cjs');
const cat = createCatalog();

cat.count();               // total capabilities
cat.engines();             // runnable modules
cat.packs();               // content + tooling capabilities
cat.kinds();               // every kind present, for wiring seats
cat.byKind('template');    // capabilities that serve one kind
cat.find('fusion');        // one entry by id
```

Extend it in-process — `createCatalog(extraEntries)` merges your own capabilities in — or edit the frozen `PACKS` list. The registry is pure data plus small pure query helpers, so it stays trivial to reason about and free to run.

---

## Repository layout

```
agent-os/
├── bin/
│   └── agent-os.cjs        ← CLI: init · run "<goal>" · ledger · packs
├── lib/
│   ├── router.cjs          ← by_kind adaptive seat layer (the crown capability)
│   ├── kernel.cjs          ← the cycle engine: classify → route → act → record → decide
│   ├── store.cjs           ← JSONL memory + durable ledger + live-state continuity, one layer
│   ├── adapters.cjs        ← $0 echo adapter + bringYourOwn() for real models
│   ├── budget.cjs          ← per-kind token/effort budgets, floored
│   └── catalog.cjs         ← deduplicated capability registry (engines + packs), by kind
├── examples/
│   └── demo.cjs            ← runs a full agent loop deterministically, $0, exits 0
└── .agent-os/             ← memory.jsonl + ledger.jsonl (gitignored, auto-created)
```

---

## Concepts

| Concept | Meaning |
|---|---|
| **Seat** | A logical capability slot — fast, reader, coder, judge — that you bind to any model. The router resolves task kinds to seats, so providers change and call sites do not. |
| **by_kind index** | The runtime map of task kind → capable seats. The kernel asks "do I have a capability for this kind?" instead of naming a model. |
| **Cycle** | One kernel step: classify → route → act → record → decide. A goal runs as a bounded loop of cycles that stops when the work resolves. |
| **Continuity snapshot** | A bounded live-state block on disk (cycle count, last goal, open work) so a fresh process resumes instead of starting blind. |
| **Echo adapter** | A $0, keyless, deterministic provider. Runs the whole loop with no API key, so you watch an agent execute before spending a cent. |

---

## Design principles

1. **Route by capability, not by model name.** A seat is a logical slot you bind to any model; the router resolves task kinds to seats, so providers change and call sites don't.
2. **A goal is a bounded loop.** The kernel runs cycles until the work resolves — event-driven, never spinning, always returning a diffable trace.
3. **Continuity is a runtime property.** Live state lives on disk; a fresh process resumes knowing what was mid-flight instead of starting blind.
4. **$0 to try, yours to extend.** A deterministic echo adapter runs the whole loop with no key; real models drop in behind the same seats.
5. **Nothing throws into your loop.** Every layer is fail-open with bounded reads and atomic writes.

---

<p align="center"><sub>Agent OS · route · cycle · record · resume · MIT</sub></p>
