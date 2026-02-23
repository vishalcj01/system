import { supabase } from './supabase.js';
import { STAGES } from '../core/stages.js';

export async function getControls() {
  const { data, error } = await supabase.from('system_controls').select('*').limit(1).single();
  if (error) throw error;
  return data;
}

export async function pickProposal() {
  const now = new Date().toISOString();
  const { data, error } = await supabase.from('proposals').select('*')
    .in('status', ['pending', 'in_progress'])
    .or(`next_retry_at.is.null,next_retry_at.lte.${now}`)
    .neq('stage', STAGES.QUARANTINED)
    .order('created_at', { ascending: true })
    .limit(1);
  if (error) throw error;
  return data?.[0] || null;
}

export async function updateProposal(id, updates) {
  const { error } = await supabase.from('proposals').update(updates).eq('id', id);
  if (error) throw error;
}

export async function retryOrQuarantine(proposal, controls, reason) {
  const retries = proposal.retry_count + 1;
  if (retries > controls.max_retry_count) {
    await updateProposal(proposal.id, { retry_count: retries, stage: STAGES.QUARANTINED, status: 'quarantined', quarantine_reason: reason });
    return { outcome: 'quarantined', retries };
  }
  const backoffSec = controls.base_backoff_seconds * Math.pow(2, proposal.retry_count);
  await updateProposal(proposal.id, { retry_count: retries, status: 'pending', next_retry_at: new Date(Date.now() + backoffSec * 1000).toISOString() });
  return { outcome: 'retry', retries };
}
