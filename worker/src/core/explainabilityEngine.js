import { supabase } from '../services/supabase.js';

export async function explainProposal(proposalId) {
  const { data: proposal } = await supabase.from('proposals').select('*').eq('id', proposalId).single();
  const { data: decisions } = await supabase.from('decisions').select('*').eq('proposal_id', proposalId).order('created_at', { ascending: true });
  const { data: events } = await supabase.from('events').select('*').eq('proposal_id', proposalId).order('created_at', { ascending: true });
  const latest = (decisions || []).at(-1);
  return {
    proposalId,
    status: proposal?.status,
    stage: proposal?.stage,
    rejectedReason: latest?.decision === 'rejected' ? latest.reason : null,
    policyApplied: latest?.policy_name || null,
    decidingAgent: latest?.decider_agent || null,
    retryHistory: proposal?.retry_count || 0,
    regressionPenalties: (decisions || []).map((d) => ({ at: d.created_at, penalty: d.regression_penalty })),
    eventCount: (events || []).length,
  };
}
