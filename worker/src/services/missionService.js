import { supabase } from './supabase.js';

export async function createDefaultMissions(proposalId, objective) {
  const missions = [
    { mission_order: 1, assigned_agent: 'Scout', mission_type: 'research', payload: { topic: objective } },
    { mission_order: 2, assigned_agent: 'Quill', mission_type: 'content', payload: { topic: objective } },
    { mission_order: 3, assigned_agent: 'Xalt', mission_type: 'execution', payload: { command: 'implement-approved-work' } },
    { mission_order: 4, assigned_agent: 'Hector', mission_type: 'quality', payload: {} },
  ].map((m) => ({ ...m, proposal_id: proposalId }));

  const { error } = await supabase.from('missions').insert(missions);
  if (error) throw error;
}

export async function getProposalMissions(proposalId) {
  const { data, error } = await supabase
    .from('missions')
    .select('*')
    .eq('proposal_id', proposalId)
    .order('mission_order', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function updateMission(missionId, updates) {
  const { error } = await supabase.from('missions').update(updates).eq('id', missionId);
  if (error) throw error;
}
