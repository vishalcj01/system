# VoxYZ Agent World

Production-oriented autonomous multi-agent lifecycle system.

## Folder Structure

- `sql/schema.sql` — Supabase schema and lifecycle tables.
- `worker/src/index.js` — long-running lifecycle runner.
- `worker/src/agents/*` — six agents (`Minion`, `Sage`, `Scout`, `Quill`, `Xalt`, `Hector`).
- `worker/src/core/*` — lifecycle stages, policy engine, explainability engine.
- `worker/src/services/*` — database and event/mission/health/memory services.
- `dashboard/*` — Next.js read-only dashboard.
- `ecosystem.config.cjs` — PM2 process configuration.

## Lifecycle Enforcement

Every proposal follows:

`Proposal -> Approval -> Mission -> Execution -> Evaluation -> Learning -> New Proposal`

Enforced by `worker/src/index.js` with explicit stage transitions stored in `proposals.stage`.

## PM2 Startup

1. Install deps:
   - `cd worker && npm install`
   - `cd ../dashboard && npm install`
2. Build dashboard:
   - `cd dashboard && npm run build`
3. Set environment variables globally or in PM2 ecosystem:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `WORKER_ID`
4. Start:
   - `pm2 start ecosystem.config.cjs`
5. Persist:
   - `pm2 save`
   - `pm2 startup`

## Explainability

Use `buildProposalExplanation(proposalId)` from `worker/src/core/explainabilityEngine.js` to derive factual explanations from immutable events + decisions.
