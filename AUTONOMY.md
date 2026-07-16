# Proof of autonomy — the ledger

An autonomous system should be able to *show its work*. Agent OS makes that a property of the
runtime, not an afterthought: every cycle the kernel runs is appended to a durable, append-only
ledger, and the scoreboard aggregates it into numbers you can diff over time.

## What gets recorded

Each cycle writes one line to `./.agent-os/ledger.jsonl`:

```json
{ "cycle": 1, "kind": "code", "seat": "coder", "outcome": "ok" }
```

The memory log (`memory.jsonl`) keeps the richer record — the actual output of each cycle — while
the ledger stays small and aggregatable. Both are plain JSONL: greppable, diffable, and trivial to
ship to any store you already run.

## Reading the scoreboard

```bash
node bin/agent-os.cjs ledger
```

```
scoreboard (./.agent-os):
  cycles: 3 · successRate: 1
  byKind: {"code":1,"review":1,"summarize":1}
  byOutcome: {"ok":3}
```

Or from code:

```js
const { createStore } = require('./lib/store.cjs');
const board = createStore('./.agent-os').scoreboard();
// { cycles, byKind, byOutcome, successRate }
```

## Why it matters

- **Cycles, not vibes.** "The agent is working" is a claim. `cycles: 128 · successRate: 0.97` is a
  measurement. A regression in success rate is a number that shows up the same run it happens.
- **Continuity is auditable.** `store.snapshot()` returns the live-state block a fresh process reads
  to resume — so what was mid-flight is recorded, not lost, across restarts.
- **Portable proof.** The ledger is ordinary JSONL. Point a dashboard at it, roll it up per day, or
  diff two runs — nothing here is locked to a vendor.

The scoreboard is honest by construction: it only counts cycles that actually ran, and success is
defined narrowly (`outcome === "ok"`). Nothing inflates the number for you.
