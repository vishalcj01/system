import { supabase } from './supabase.js';

export async function emitEvent({ proposalId = null, missionId = null, eventType, actorAgent, stage, payload }) {
  const { error } = await supabase.from('events').insert({
    proposal_id: proposalId,
    mission_id: missionId,
    event_type: eventType,
    actor_agent: actorAgent,
    stage,
    payload,
  });
  if (error) throw error;
}
