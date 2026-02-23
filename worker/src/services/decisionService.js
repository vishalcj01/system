import { supabase } from './supabase.js';
export async function recordDecision(row) {
  const { error } = await supabase.from('decisions').insert({
    proposal_id: row.proposalId,
    decider_agent: row.deciderAgent,
    decision: row.decision,
    policy_name: row.policyName,
    reason: row.reason,
    retry_snapshot: row.retrySnapshot || 0,
    regression_penalty: row.regressionPenalty || 0,
  });
  if (error) throw error;
}
