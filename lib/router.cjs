'use strict';
/**
 * router.cjs — the by_kind adaptive seat layer (Agent OS's core idea).
 *
 * A SEAT is a logical capability slot (fast, reader, coder, judge, ...) that you bind to a real
 * provider. Each seat declares the task KINDS it can serve (an explicit list, or '*' for any).
 * The router builds a by_kind index and resolves `kind -> best capable seat` at run time, so call
 * sites ask for a capability ("I have a 'code' task") and never name a model.
 *
 * Resolution order for a kind: capable seats sorted by descending `priority` (default 0), then by
 * registration order. When no seat is capable, the router warns and falls back to `defaultSeat`
 * if one is configured (a forward-compatible skip-and-warn); otherwise it throws a clear error.
 *
 * Zero dependencies. Pure and synchronous except for the seat's own async `act`.
 */

const WILDCARD = '*';

function validateSeat(seat) {
  if (!seat || typeof seat !== 'object') throw new TypeError('router: seat must be an object');
  if (typeof seat.name !== 'string' || !seat.name.trim()) throw new TypeError('router: seat.name must be a non-empty string');
  if (typeof seat.act !== 'function') throw new TypeError(`router: seat "${seat.name}" must have an act(req) function`);
  const kinds = seat.kinds == null ? WILDCARD : seat.kinds;
  if (kinds !== WILDCARD && !Array.isArray(kinds)) {
    throw new TypeError(`router: seat "${seat.name}" kinds must be an array or '*'`);
  }
  return {
    name: seat.name,
    kinds,
    priority: Number.isFinite(seat.priority) ? seat.priority : 0,
    act: seat.act,
  };
}

function createRouter(opts) {
  const options = opts || {};
  const onWarn = typeof options.onWarn === 'function' ? options.onWarn : (m) => { try { process.stderr.write(`[router] ${m}\n`); } catch { /* ignore */ } };
  const seats = [];
  let seq = 0;

  function reindex() {
    // stable sort: descending priority, then ascending registration order
    seats.sort((a, b) => (b.priority - a.priority) || (a._seq - b._seq));
  }

  function register(seat) {
    const s = validateSeat(seat);
    s._seq = seq++;
    seats.push(s);
    reindex();
    return api;
  }

  function seatsFor(kind) {
    return seats.filter((s) => s.kinds === WILDCARD || s.kinds.includes(kind));
  }

  function route(kind) {
    if (typeof kind !== 'string' || !kind) throw new TypeError('router.route: kind must be a non-empty string');
    const capable = seatsFor(kind);
    if (capable.length) return capable[0];
    const fallbackName = options.defaultSeat;
    if (fallbackName) {
      const fb = seats.find((s) => s.name === fallbackName);
      if (fb) { onWarn(`no seat serves kind "${kind}" — falling back to defaultSeat "${fallbackName}"`); return fb; }
      onWarn(`defaultSeat "${fallbackName}" is not registered; cannot serve kind "${kind}"`);
    }
    throw new Error(`router: no seat can serve kind "${kind}" and no usable defaultSeat is set`);
  }

  function kinds() {
    const set = new Set();
    for (const s of seats) if (s.kinds !== WILDCARD) for (const k of s.kinds) set.add(k);
    return [...set].sort();
  }

  const api = { register, route, seatsFor, kinds, get seats() { return seats.slice(); } };

  // seats passed at construction time
  if (Array.isArray(options.seats)) for (const s of options.seats) register(s);

  return api;
}

module.exports = { createRouter, WILDCARD };
