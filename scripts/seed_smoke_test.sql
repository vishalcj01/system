insert into proposals (idempotency_key, title, objective, proposer_agent)
values ('smoke-test-001', 'Smoke Test', 'Run full lifecycle once', 'Sage')
on conflict (idempotency_key) do nothing;
