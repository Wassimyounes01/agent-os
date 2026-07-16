'use strict';
/**
 * adapters.cjs — providers that sit behind seats.
 *
 * echoAdapter() is a $0, keyless, fully deterministic provider: it never calls the network and
 * returns the same output for the same input, so `node examples/demo.cjs` runs the whole kernel
 * with no API key and no cost. bringYourOwn(fn, kinds, name) wraps any async `(req)=>string` model
 * call into a seat object you can hand to the router.
 */

const LABELS = ['classify', 'summarize', 'code', 'review', 'answer', 'plan', 'improvement'];

/** Deterministic small-integer hash of a string (FNV-1a, 32-bit). */
function hash32(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Pick a stable label from a set based on the string content (no randomness). */
function hashLabel(str, labels) {
  const set = Array.isArray(labels) && labels.length ? labels : LABELS;
  return set[hash32(String(str)) % set.length];
}

/**
 * A deterministic provider. Returns an `act(req)` function where req = { kind, prompt }.
 * Behaviour by kind keeps the output shape recognizable without any model call.
 */
function echoAdapter() {
  return async function act(req) {
    const kind = (req && req.kind) || 'answer';
    const prompt = String((req && req.prompt) || '');
    if (kind === 'classify') return hashLabel(prompt, LABELS);
    if (kind === 'summarize') {
      const words = prompt.trim().split(/\s+/).slice(0, 20).join(' ');
      return words + (prompt.trim().split(/\s+/).length > 20 ? ' …' : '');
    }
    if (kind === 'code') {
      return `// stub for: ${prompt.slice(0, 80)}\nmodule.exports = function () { /* implement */ };`;
    }
    return `[echo:${kind}] ${prompt.slice(0, 120)}`;
  };
}

/** Wrap a real async model call into a seat the router can use. */
function bringYourOwn(fn, kinds, name) {
  if (typeof fn !== 'function') throw new TypeError('bringYourOwn: fn must be an async function (req)=>string');
  return {
    name: name || 'byo',
    kinds: kinds == null ? '*' : kinds,
    act: async (req) => String(await fn(req)),
  };
}

module.exports = { echoAdapter, bringYourOwn, hashLabel, hash32 };
