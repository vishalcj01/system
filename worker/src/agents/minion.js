export async function minionApprove({ policy }) {
  return policy.blocked
    ? { approved: false, reason: policy.reason, policyName: policy.policyName, regressionPenalty: policy.regressionPenalty }
    : { approved: true, reason: 'Approved by Minion after policy pass.', policyName: policy.policyName, regressionPenalty: policy.regressionPenalty };
}
