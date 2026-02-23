# VoxYZ Agent World

## What you get (result)
- Closed-loop autonomous lifecycle system:
  `Proposal -> Approval -> Mission -> Execution -> Evaluation -> Learning -> New Proposal`
- 6 role-separated agents: Minion, Sage, Scout, Quill, Xalt, Hector.
- Supabase as single source of truth.
- PM2-managed long-running worker + read-only dashboard.

## Folder structure
- `sql/schema.sql` - database schema.
- `worker/src/index.js` - lifecycle runner.
- `worker/src/agents/*` - 6 agents.
- `worker/src/core/*` - policy + explainability.
- `worker/src/services/*` - persistence/event/health/memory services.
- `dashboard/*` - read-only operational dashboard.
- `ecosystem.config.cjs` - PM2 setup.
- `scripts/seed_smoke_test.sql` - one-click proposal seed.

## Step-by-step: start working on tasks
1. Apply schema in Supabase SQL editor using `sql/schema.sql`.
2. Copy `.env.example` values into your environment.
3. Install dependencies:
   - `cd worker && npm install`
   - `cd ../dashboard && npm install && npm run build`
4. Start services:
   - `cd .. && pm2 start ecosystem.config.cjs`
5. Seed a test task:
   - run `scripts/seed_smoke_test.sql` in Supabase.
6. Verify result:
   - `select id,title,stage,status,retry_count from proposals order by created_at desc;`
   - `select event_type,actor_agent,stage from events order by created_at desc limit 50;`

## How to use for your benefit
- Add real business tasks by inserting rows in `proposals`.
- Let Minion + policies auto-approve/reject risky work.
- Track outcomes in `events`, `decisions`, `system_health`.
- Use memory and policy metrics to reduce retries and improve throughput over time.

## Explainability
Use `worker/src/core/explainabilityEngine.js` (`explainProposal(proposalId)`) to answer:
- why rejected,
- which policy applied,
- who decided,
- retry + regression history.

## PR resubmission checklist (conflict-safe)
1. Sync branch with latest target branch before opening PR.
2. Keep generated artifacts out of git (`node_modules`, `.next`) using `.gitignore`.
3. Re-run `npm run build` in `dashboard` before creating PR.
4. Confirm `git status` is clean and only source/config files are committed.
