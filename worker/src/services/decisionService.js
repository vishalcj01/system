import { supabase } from './supabase.js';

export async function recordDecision({ proposalId, deciderAgent, decision, policyName, reason, retrySnapshot, regressionPenalty }) {
  const { error } = await supabase.from('decisions').insert({
    proposal_id: proposalId,
    decider_agent: deciderAgent,
    decision,
    policy_name: policyName,
    reason,
    retry_snapshot: retrySnapshot,
    regression_penalty: regressionPenalty,
  });
  if (error) throw error;
}
