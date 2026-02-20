import { supabase } from './supabase.js';
export async function emitEvent(e) {
  const { error } = await supabase.from('events').insert({
    proposal_id: e.proposalId || null,
    mission_id: e.missionId || null,
    event_type: e.eventType,
    actor_agent: e.actorAgent,
    stage: e.stage,
    payload: e.payload || {},
  });
  if (error) throw error;
}
