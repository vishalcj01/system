import { supabase } from './supabase.js';
import { STAGES } from '../core/stages.js';

export async function getSystemControls() {
  const { data, error } = await supabase.from('system_controls').select('*').limit(1).single();
  if (error) throw error;
  return data;
}

export async function pickNextProposal() {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('proposals')
    .select('*')
    .in('status', ['pending', 'in_progress'])
    .or(`next_retry_at.is.null,next_retry_at.lte.${now}`)
    .neq('stage', STAGES.QUARANTINED)
    .order('created_at', { ascending: true })
    .limit(1);
  if (error) throw error;
  return data?.[0] || null;
}

export async function updateProposal(proposalId, updates) {
  const { error } = await supabase.from('proposals').update(updates).eq('id', proposalId);
  if (error) throw error;
}

export async function incrementProposalRetry(proposal, controls, reason) {
  const retryCount = proposal.retry_count + 1;
  const reachedMax = retryCount > controls.max_retry_count;
  const backoffSeconds = controls.base_backoff_seconds * Math.pow(2, proposal.retry_count);
  const nextRetryAt = new Date(Date.now() + backoffSeconds * 1000).toISOString();

  const updates = reachedMax
    ? {
        status: 'quarantined',
        stage: STAGES.QUARANTINED,
        quarantine_reason: `retry_limit_exceeded:${reason}`,
        retry_count: retryCount,
      }
    : {
        status: 'pending',
        retry_count: retryCount,
        next_retry_at: nextRetryAt,
        last_error: reason,
      };

  await updateProposal(proposal.id, updates);
  return { retryCount, reachedMax, nextRetryAt };
}

// ---- Aliases / wrappers expected by worker/src/index.js ----

export async function getControls() {
  return await getSystemControls();
}

export async function pickProposal() {
  return await pickNextProposal();
}

export async function retryOrQuarantine(proposal, controls, reason) {
  const { retryCount, reachedMax, nextRetryAt } = await incrementProposalRetry(proposal, controls, reason);
  return { outcome: reachedMax ? 'quarantined' : 'retry', retries: retryCount, nextRetryAt };
}