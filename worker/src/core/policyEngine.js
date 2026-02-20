export function evaluatePolicy({ proposal, memories, controls }) {
  const memoryKey = `proposal:${proposal.idempotency_key}`;
  const memory = memories.find((m) => m.memory_key === memoryKey);
  const regressionPenalty = memory ? Math.max(0, memory.failure_count - memory.success_count) : 0;

  if (proposal.retry_count >= controls.max_retry_count) {
    return {
      blocked: true,
      policyName: 'retry_limit_policy',
      reason: 'Proposal exceeded max retry count.',
      regressionPenalty,
    };
  }

  if (memory && memory.score < -3) {
    return {
      blocked: true,
      policyName: 'regression_memory_policy',
      reason: 'Historical pattern indicates repeated failure.',
      regressionPenalty,
    };
  }

  return {
    blocked: false,
    policyName: 'baseline_safety_policy',
    reason: 'No policy violations.',
    regressionPenalty,
  };
}
