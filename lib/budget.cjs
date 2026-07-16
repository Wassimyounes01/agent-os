'use strict';
/**
 * budget.cjs — per-kind token & effort budgets, floored.
 *
 * A classify call never needs a code-file allowance; a code file must never be starved. forKind()
 * returns a right-sized max_tokens cap and an effort tier; nothing ever drops below FLOOR. trim()
 * clips a prompt to roughly the kind's budget using a bytes/4 token estimate.
 */

const FLOOR = 256;

const DEFAULT_CAPS = {
  classify: 300,
  summarize: 800,
  review: 1200,
  judge: 1600,
  answer: 2000,
  plan: 2000,
  code: 8000,
  default: 2000,
};

function effortFor(maxTokens) {
  if (maxTokens <= 400) return 'low';
  if (maxTokens <= 2000) return 'medium';
  return 'high';
}

function createBudget(overrides) {
  const caps = Object.assign({}, DEFAULT_CAPS, overrides && overrides.caps ? overrides.caps : (overrides || {}));

  function forKind(kind) {
    const raw = caps[kind] != null ? caps[kind] : caps.default;
    const maxTokens = Math.max(FLOOR, Number.isFinite(raw) ? raw : caps.default);
    return { maxTokens, effort: effortFor(maxTokens) };
  }

  function trim(prompt, kind) {
    const s = String(prompt == null ? '' : prompt);
    const { maxTokens } = forKind(kind);
    const maxChars = maxTokens * 4; // bytes/4 token estimate
    return s.length <= maxChars ? s : s.slice(0, maxChars);
  }

  return { forKind, trim, floor: FLOOR, caps };
}

module.exports = { createBudget, FLOOR, DEFAULT_CAPS };
