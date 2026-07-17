'use strict';
/**
 * catalog.cjs — the capability registry for agent-os.
 *
 * agent-os routes work by KIND (see lib/router.cjs). This registry names the capabilities the
 * ecosystem ships, so the kernel — or a human — can ask "what can this system do, and of what
 * kind?" Two shapes appear here, deduplicated so each capability is listed exactly once:
 *
 *   - `engine`: a runnable module that ships as its own repo (fusion, memory, a router, ...).
 *   - `pack`:   a content/tooling capability (templates, prompt packs, playbooks, checklists,
 *               courses, small tools) that plugs into an agent's workflow.
 *
 * Every entry declares a `kind`, so `byKind()` lines the catalog up with the router's seats.
 * Pure data + tiny query helpers. Zero dependencies.
 */

const PACKS = Object.freeze([
  // ---- engines (runnable modules; each ships as its own module/repo) ----
  { id: 'fusion', type: 'engine', kind: 'orchestration', name: 'Multi-LLM Fusion Engine', summary: 'Run one task through several models and fuse the best answer instead of betting on one.' },
  { id: 'myriad', type: 'engine', kind: 'learning', name: 'Self-Play RL Engine', summary: 'Let an agent get better at a task by playing against itself across many environments.' },
  { id: 'memory', type: 'engine', kind: 'memory', name: 'Self-Editing Agent Memory', summary: 'A memory that curates and rewrites itself so context stays small and relevant.' },
  { id: 'flywheel', type: 'engine', kind: 'learning', name: 'Task-Level RL Brain', summary: 'A tiny reinforcement-learning brain that learns which approach wins per task.' },
  { id: 'megacycle', type: 'engine', kind: 'planning', name: 'Self-Growing Backlog Engine', summary: 'Scans a project, predicts the highest-leverage work, and keeps the backlog fed.' },
  { id: 'context-budget', type: 'engine', kind: 'budget', name: 'Context Pressure + Token Budget', summary: 'Know when a long-running agent is about to run out of room, and cap spend per kind.' },
  { id: 'sentience-loop', type: 'engine', kind: 'cognition', name: 'Predictive-Processing Loop', summary: 'An agent that measures its own accuracy instead of asserting confidence.' },
  { id: 'prompt-engineer', type: 'engine', kind: 'prompt', name: 'Autonomous Prompt-Evolution', summary: 'A discipline layer that improves the prompts a system writes for itself.' },
  { id: 'autonomous-loop', type: 'engine', kind: 'autonomy', name: 'Autonomous Self-Improvement Loop', summary: 'Give a project an agent that improves it on a schedule, unattended.' },
  { id: 'event-driven-loop', type: 'engine', kind: 'autonomy', name: 'Event-Driven Autonomous Loop', summary: 'Make any script or agent run forever, waking on events instead of polling.' },
  { id: 'model-router', type: 'engine', kind: 'routing', name: 'Real-Time Model Router', summary: 'Route each task to the best model in real time, then adapt from outcomes.' },
  { id: 'code-review', type: 'engine', kind: 'review', name: 'AI Code Review', summary: 'Catch real bugs and security holes with a runnable, zero-config review pass.' },
  { id: 'output-speed', type: 'engine', kind: 'perf', name: 'Output-Speed Optimizer', summary: 'Cut latency and wasted tokens on the hot path of an agent loop.' },
  { id: 'video-studio', type: 'engine', kind: 'media', name: 'AI Video Studio Kit', summary: 'A self-hosted pipeline that turns source footage into short-form-ready cuts.' },
  { id: 'scrape-enrich', type: 'engine', kind: 'data', name: 'Scrape + Enrich Kit', summary: 'Self-hosted lead scraping and enrichment without per-seat SaaS fees.' },
  { id: 'chat-channel', type: 'engine', kind: 'channel', name: 'Chat Command Channel', summary: 'Drive an agent from a chat app: send a message, get real work back.' },

  // ---- packs (content + tooling capabilities) ----
  { id: 'agent-config-templates', type: 'pack', kind: 'template', name: 'Agent Config Templates', summary: 'Reusable project-context files so an agent never needs re-explaining each session.' },
  { id: 'email-templates', type: 'pack', kind: 'template', name: 'Email Template Vault', summary: 'Cold and nurture email templates that fill a pipeline without a blank page.' },
  { id: 'website-copy-templates', type: 'pack', kind: 'template', name: 'Website Copy Templates', summary: 'Section-by-section site copy that sells, ready to adapt.' },
  { id: 'sales-page-templates', type: 'pack', kind: 'template', name: 'Sales Page Templates', summary: 'High-converting long-form sales-page scaffolds.' },
  { id: 'social-templates', type: 'pack', kind: 'template', name: 'Social Post Templates', summary: 'A month of social posts you can fill in an afternoon.' },
  { id: 'carousel-pack', type: 'pack', kind: 'content', name: 'Carousel Pack', summary: 'Ready-to-post carousel layouts and copy for short-form social.' },
  { id: 'local-content-library', type: 'pack', kind: 'content', name: 'Local Content Library', summary: 'A month of local-business marketing content in one drop.' },
  { id: 'proposal-kit', type: 'pack', kind: 'template', name: 'Proposal & Pricing Kit', summary: 'Close deals at higher prices with proposal and pricing templates.' },
  { id: 'onboarding-kit', type: 'pack', kind: 'template', name: 'Client Onboarding Kit', summary: 'Make the first two weeks with a client feel effortless.' },
  { id: 'case-study-kit', type: 'pack', kind: 'template', name: 'Case Study & Testimonial Kit', summary: 'Turn happy clients into proof that closes the next deal.' },
  { id: 'prompt-pack-100', type: 'pack', kind: 'prompt', name: '100 Business Prompts', summary: 'Copy-paste prompts for everyday business tasks.' },
  { id: 'prompt-vault', type: 'pack', kind: 'prompt', name: 'Industry Prompt Vault', summary: '500+ done-for-you prompts organized by industry.' },
  { id: 'prompt-cheatsheet', type: 'pack', kind: 'prompt', name: 'Prompt Engineering Cheat Sheet', summary: 'Prompt patterns that end vague AI replies.' },
  { id: 'dual-model-duel', type: 'pack', kind: 'prompt', name: 'Dual-Model Duel', summary: 'A prompt technique to squeeze a better answer out of two models.' },
  { id: 'skills-pack', type: 'pack', kind: 'skill', name: 'Marketing Skills Pack', summary: 'A large library of marketing skills an agent can invoke.' },
  { id: 'cold-outreach', type: 'pack', kind: 'playbook', name: 'Cold Outreach System', summary: 'Book meetings from cold email without guessing.' },
  { id: 'cold-dm-scripts', type: 'pack', kind: 'script', name: 'Cold DM Scripts', summary: 'Short scripts that start real conversations, not spam.' },
  { id: 'agency-starter', type: 'pack', kind: 'starter', name: 'Agency Starter Kit', summary: 'Ship client-ready docs in minutes.' },
  { id: 'agency-playbook', type: 'pack', kind: 'playbook', name: 'Agency Playbook', summary: 'Land the first ten clients and build an AI-powered agency.' },
  { id: 'agency-os', type: 'pack', kind: 'playbook', name: 'Agency Operating System', summary: 'The full operating system to run an AI-first agency.' },
  { id: 'operator-course', type: 'pack', kind: 'course', name: 'Operator Course', summary: 'Run an AI-first agency without conventional constraints.' },
  { id: 'launch-plan-30day', type: 'pack', kind: 'playbook', name: '30-Day Launch Plan', summary: 'Launch or relaunch marketing in 30 days flat.' },
  { id: 'local-growth-90day', type: 'pack', kind: 'playbook', name: '90-Day Local Growth System', summary: 'Grow a local business in about five hours a week.' },
  { id: 'automation-recipes', type: 'pack', kind: 'recipe', name: 'Automation Recipes', summary: 'Copy-paste AI workflows that put a small business on autopilot.' },
  { id: 'content-calendar-90day', type: 'pack', kind: 'planner', name: '90-Day Content Calendar', summary: 'A ready-made posting schedule so you never face a blank calendar.' },
  { id: 'self-model-framework', type: 'pack', kind: 'framework', name: 'Agent Self-Model Framework', summary: 'Give an agent a self-model worth trusting.' },
  { id: 'continuation-protocol', type: 'pack', kind: 'guide', name: 'Self-Continuation Protocol', summary: 'Stop an autonomous agent from stalling on trivial decisions.' },
  { id: 'code-review-playbook', type: 'pack', kind: 'guide', name: 'Code-Review Playbook', summary: 'The methodology behind catching real bugs with AI you already have.' },
  { id: 'cost-cutting-playbook', type: 'pack', kind: 'guide', name: 'Cost-Cutting Playbook', summary: 'Halve an LLM bill by killing waste, retries, and duplicate calls.' },
  { id: 'silent-failure-checklist', type: 'pack', kind: 'checklist', name: 'Silent-Failure Checklist', summary: 'Name the bugs that never throw, before they ship.' },
  { id: 'seo-checklist', type: 'pack', kind: 'checklist', name: 'Local SEO Checklist', summary: 'Rank a local business higher without guessing what to fix.' },
  { id: 'tool-directory', type: 'pack', kind: 'reference', name: 'AI Tool Directory', summary: 'A curated directory so you stop overpaying for tools you do not need.' },
  { id: 'clip-tool', type: 'pack', kind: 'tool', name: 'Long-Video Clipper', summary: 'Paste a long video or URL and get short-form-ready clips.' },
  { id: 'pc-hygiene-audit', type: 'pack', kind: 'tool', name: 'PC Hygiene Audit', summary: 'A forensic audit of what is hiding on a Windows machine.' },
]);

function normalizeKind(k) { return String(k == null ? '' : k).trim().toLowerCase(); }

function createCatalog(extra) {
  const items = PACKS.concat(Array.isArray(extra) ? extra : []);
  return {
    all() { return items.slice(); },
    count() { return items.length; },
    engines() { return items.filter((p) => p.type === 'engine'); },
    packs() { return items.filter((p) => p.type === 'pack'); },
    kinds() { return Array.from(new Set(items.map((p) => normalizeKind(p.kind)))).sort(); },
    byKind(kind) { const k = normalizeKind(kind); return items.filter((p) => normalizeKind(p.kind) === k); },
    find(id) { const key = String(id || '').trim(); return items.find((p) => p.id === key) || null; },
  };
}

module.exports = { PACKS, createCatalog, normalizeKind };
