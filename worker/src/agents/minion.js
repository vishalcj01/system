export async function minionApprove({ proposal, policyDecision }) {
  if (policyDecision.blocked) {
    return {
      approved: false,
      policyName: policyDecision.policyName,
      reason: policyDecision.reason,
      regressionPenalty: policyDecision.regressionPenalty,
    };
  }

  return {
    approved: true,
    policyName: policyDecision.policyName,
    reason: 'All checks passed. Approved by Minion.',
    regressionPenalty: policyDecision.regressionPenalty,
  };
}
