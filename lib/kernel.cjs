'use strict';
/**
 * kernel.cjs — the cycle engine that composes router + store + budget (+ optional review).
 *
 * A goal is a bounded loop of cycles: classify -> route(kind) -> seat.act(req) -> record -> decide.
 * The kernel is fail-open: a seat error is captured into the trace as outcome 'error' and the loop
 * ends cleanly — run() never throws into the caller. It returns a diffable trace plus the store's
 * scoreboard and a continuity snapshot.
 */

const KEYWORDS = [
  [/\b(fix|bug|implement|refactor|code|coding|function|module)\b/i, 'code'],
  [/\b(review|check|verify|audit|critique)\b/i, 'review'],
  [/\b(summar\w*|tl;?dr|digest|recap)\b/i, 'summarize'],
  [/\b(plan|design|architect\w*|roadmap|strateg\w*)\b/i, 'plan'],
  [/\b(classif\w*|categor\w*|label)\b/i, 'classify'],
];

function defaultClassify(goal) {
  const g = String(goal || '');
  for (const [re, kind] of KEYWORDS) if (re.test(g)) return kind;
  return 'answer';
}

function createKernel(parts) {
  const { router, store, budget } = parts || {};
  if (!router || typeof router.route !== 'function') throw new TypeError('kernel: a router with route() is required');
  if (!store || typeof store.remember !== 'function') throw new TypeError('kernel: a store is required');
  const classify = typeof (parts && parts.classify) === 'function' ? parts.classify : defaultClassify;
  const review = typeof (parts && parts.review) === 'function' ? parts.review : null;
  const trim = budget && typeof budget.trim === 'function' ? budget.trim : (p) => String(p == null ? '' : p);

  async function run(goal, opts) {
    const maxCycles = Math.max(1, (opts && opts.maxCycles) || 4);
    const cycles = [];
    let prompt = String(goal || '');

    for (let i = 1; i <= maxCycles; i++) {
      // First cycle classifies the goal; later cycles alternate refine -> summarize to converge.
      const kind = i === 1 ? classify(goal) : (i % 2 === 0 ? 'review' : 'summarize');
      const rec = { cycle: i, kind };
      try {
        const seat = router.route(kind);
        const req = { kind, prompt: trim(prompt, kind), goal, cycle: i };
        const out = await seat.act(req);
        rec.seat = seat.name;
        rec.out = out;
        rec.outcome = 'ok';
        store.remember({ cycle: i, kind, seat: seat.name, out });
        store.ledgerAppend({ cycle: i, kind, seat: seat.name, outcome: 'ok' });
        if (review) {
          try { rec.review = review({ kind, out, cycle: i }); } catch (e) { rec.review = { ok: false, note: String(e && e.message || e) }; }
        }
        prompt = typeof out === 'string' ? out : prompt;
        cycles.push(rec);
        if (kind === 'summarize') break; // goal considered resolved
      } catch (err) {
        rec.outcome = 'error';
        rec.error = String(err && err.message || err);
        store.ledgerAppend({ cycle: i, kind, outcome: 'error' });
        cycles.push(rec);
        break; // fail-open: stop the loop, never throw
      }
    }

    return {
      goal: String(goal || ''),
      cycles,
      scoreboard: store.scoreboard(),
      continuity: store.snapshot({ goal }),
    };
  }

  return { run };
}

module.exports = { createKernel, defaultClassify };
