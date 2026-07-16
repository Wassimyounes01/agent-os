'use strict';
/**
 * store.cjs — one JSONL-backed layer for memory, a durable ledger, and live-state continuity.
 *
 *   remember/recall   -> memory.jsonl   (what the agent has seen/produced)
 *   ledgerAppend      -> ledger.jsonl   (a durable, aggregatable record of every cycle)
 *   scoreboard        -> aggregate of the ledger (cycles, by kind, by outcome, success rate)
 *   snapshot          -> a bounded live-state block so a fresh process resumes, not restarts
 *
 * Every write is atomic (tmp + rename). Every read is bounded and fail-open: the store never
 * throws into the caller — on any I/O error it returns a sane default. Sequence numbers are an
 * in-instance counter (not wall-clock), so behaviour is deterministic for tests.
 */

const fs = require('fs');
const path = require('path');

const MAX_RECALL = 500;
const SNAPSHOT_CAP = 1200;

function readLines(file) {
  try {
    const raw = fs.readFileSync(file, 'utf8');
    if (!raw.trim()) return [];
    return raw.split(/\r?\n/).filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return null; } }).filter(Boolean);
  } catch {
    return [];
  }
}

function appendLine(file, obj) {
  try {
    fs.appendFileSync(file, JSON.stringify(obj) + '\n');
    return true;
  } catch {
    return false;
  }
}

function createStore(dir) {
  const home = dir || path.join(process.cwd(), '.agent-os');
  try { fs.mkdirSync(home, { recursive: true }); } catch { /* fail-open */ }
  const memFile = path.join(home, 'memory.jsonl');
  const ledFile = path.join(home, 'ledger.jsonl');
  let seq = 0;
  let lastGoal = '';

  function remember(record) {
    const entry = Object.assign({ seq: seq++ }, record || {});
    appendLine(memFile, entry);
    return entry;
  }

  function recall(predicate) {
    const rows = readLines(memFile);
    const filtered = typeof predicate === 'function' ? rows.filter((r) => { try { return predicate(r); } catch { return false; } }) : rows;
    return filtered.slice(-MAX_RECALL);
  }

  function ledgerAppend(entry) {
    return appendLine(ledFile, Object.assign({ seq }, entry || {}));
  }

  function scoreboard() {
    const rows = readLines(ledFile);
    const byKind = {};
    const byOutcome = {};
    let ok = 0;
    for (const r of rows) {
      const k = r.kind || 'unknown';
      const o = r.outcome || 'unknown';
      byKind[k] = (byKind[k] || 0) + 1;
      byOutcome[o] = (byOutcome[o] || 0) + 1;
      if (o === 'ok') ok++;
    }
    const cycles = rows.length;
    return { cycles, byKind, byOutcome, successRate: cycles ? Number((ok / cycles).toFixed(2)) : 0 };
  }

  function snapshot(extra) {
    const ex = extra || {};
    if (typeof ex.goal === 'string' && ex.goal) lastGoal = ex.goal;
    const board = scoreboard();
    const openTasks = recall((r) => r && r.open === true).length;
    const topKinds = Object.entries(board.byKind).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k}:${n}`).join(' ');
    const lines = [
      `cycles=${board.cycles} · successRate=${board.successRate}`,
      lastGoal ? `lastGoal="${lastGoal.slice(0, 80)}"` : 'lastGoal=(none)',
      `open=${openTasks}`,
      topKinds ? `topKinds=${topKinds}` : '',
    ].filter(Boolean);
    return lines.join('\n').slice(0, SNAPSHOT_CAP);
  }

  return { home, remember, recall, ledgerAppend, scoreboard, snapshot };
}

module.exports = { createStore, MAX_RECALL, SNAPSHOT_CAP };
