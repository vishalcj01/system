export async function sageAnalyze({ memories, proposal }) {
  const memory = memories.find((m) => m.memory_key === `proposal:${proposal.idempotency_key}`);
  return {
    driftDetected: Boolean(memory && memory.failure_count > memory.success_count),
    recommendation: memory && memory.score < 0 ? 'reject_or_retry' : 'continue',
  };
}
