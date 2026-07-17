#!/usr/bin/env node
'use strict';
/**
 * demo.cjs — run the whole Agent OS kernel with NO api key, NO network, $0.
 *
 * Builds a router with the deterministic echo adapter as a wildcard seat, runs the kernel on a
 * fixed goal, and asserts a real agent loop executed. Fully deterministic — same output every run.
 * Exits 0 on success, 1 (with a message) if an assertion fails.
 */

const os = require('os');
const path = require('path');
const { createRouter } = require('../lib/router.cjs');
const { echoAdapter } = require('../lib/adapters.cjs');
const { createBudget } = require('../lib/budget.cjs');
const { createStore } = require('../lib/store.cjs');
const { createKernel } = require('../lib/kernel.cjs');
const { createCatalog } = require('../lib/catalog.cjs');

async function main() {
  // Use a throwaway state dir so the demo is hermetic and repeatable.
  const home = path.join(os.tmpdir(), 'agent-os-demo-' + process.pid);
  const router = createRouter({
    seats: [{ name: 'echo', kinds: '*', act: echoAdapter() }],
    defaultSeat: 'echo',
  });
  const store = createStore(home);
  const budget = createBudget();
  const review = ({ out }) => ({ ok: typeof out === 'string' && out.length > 0 });
  const kernel = createKernel({ router, store, budget, review });

  const goal = 'Refactor the config loader and propose the next improvement.';
  const result = await kernel.run(goal, { maxCycles: 4 });

  console.log('router: by_kind index built · seat(echo, kinds:*) · defaultSeat=echo');
  for (const c of result.cycles) {
    const body = c.outcome === 'ok' ? String(c.out).replace(/\s+/g, ' ').slice(0, 60) : `ERROR ${c.error}`;
    console.log(`cycle ${c.cycle} · kind=${c.kind} · seat=${c.seat || '-'} → "${body}"`);
  }
  const s = result.scoreboard;
  console.log(`\nscoreboard: ${s.cycles} cycles · successRate=${s.successRate}`);
  console.log(`continuity: ${result.continuity.replace(/\n/g, ' · ')}`);

  // ---- capability registry ----
  const cat = createCatalog();
  console.log(`\ncatalog: ${cat.count()} capabilities (${cat.engines().length} engines + ${cat.packs().length} packs) across ${cat.kinds().length} kinds`);

  // ---- assertions ----
  const problems = [];
  if (!Array.isArray(result.cycles) || result.cycles.length === 0) problems.push('no cycles executed');
  if (!(s.cycles > 0)) problems.push('scoreboard has no cycles');
  if (!result.cycles.every((c) => c.outcome === 'ok')) problems.push('a cycle did not complete cleanly');
  if (typeof result.continuity !== 'string' || !result.continuity) problems.push('no continuity snapshot');
  if (!(cat.count() > 0)) problems.push('empty capability registry');
  if (new Set(cat.all().map((p) => p.id)).size !== cat.count()) problems.push('duplicate capability ids in registry');
  if (cat.byKind('template').length === 0) problems.push('registry byKind lookup failed');

  if (problems.length) {
    console.error('\n✗ demo FAILED: ' + problems.join('; '));
    process.exit(1);
  }
  console.log('\n✓ demo OK — full agent loop, no api key, $0, exit 0');
  process.exit(0);
}

main().catch((e) => { console.error('✗ demo crashed: ' + (e && e.message || e)); process.exit(1); });
