export function evaluatePolicy({ proposal, memory, controls }) {
  const regressionPenalty = memory ? Math.max(0, memory.failure_count - memory.success_count) : 0;
  if (proposal.retry_count >= controls.max_retry_count) return { blocked: true, policyName: 'retry_limit_policy', reason: 'Retry limit reached', regressionPenalty };
  if (memory && memory.score < -3) return { blocked: true, policyName: 'regression_memory_policy', reason: 'Failure pattern detected', regressionPenalty };
  return { blocked: false, policyName: 'baseline_policy', reason: 'No blocking policy', regressionPenalty };
}
