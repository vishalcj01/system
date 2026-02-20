import { supabase } from '../services/supabase.js';

export async function buildProposalExplanation(proposalId) {
  const { data: proposal, error: proposalError } = await supabase
    .from('proposals')
    .select('*')
    .eq('id', proposalId)
    .single();
  if (proposalError) throw proposalError;

  const { data: decisions, error: decisionError } = await supabase
    .from('decisions')
    .select('*')
    .eq('proposal_id', proposalId)
    .order('created_at', { ascending: true });
  if (decisionError) throw decisionError;

  const { data: events, error: eventError } = await supabase
    .from('events')
    .select('*')
    .eq('proposal_id', proposalId)
    .order('created_at', { ascending: true });
  if (eventError) throw eventError;

  const latestDecision = decisions.at(-1);

  return {
    proposalId,
    status: proposal.status,
    stage: proposal.stage,
    rejectedReason: latestDecision?.decision === 'rejected' ? latestDecision.reason : null,
    policyApplied: latestDecision?.policy_name || null,
    decidingAgent: latestDecision?.decider_agent || null,
    retryHistory: proposal.retry_count,
    regressionPenalties: decisions.map((d) => ({ at: d.created_at, penalty: d.regression_penalty })),
    eventCount: events.length,
  };
}
