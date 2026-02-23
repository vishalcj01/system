import { supabase } from './supabase.js';

export async function createMissions(proposalId, objective) {
  const missions = [
    { proposal_id: proposalId, mission_order: 1, assigned_agent: 'Scout', mission_type: 'research', payload: { topic: objective } },
    { proposal_id: proposalId, mission_order: 2, assigned_agent: 'Quill', mission_type: 'content', payload: { topic: objective } },
    { proposal_id: proposalId, mission_order: 3, assigned_agent: 'Xalt', mission_type: 'execution', payload: { command: 'execute-approved-task' } },
    { proposal_id: proposalId, mission_order: 4, assigned_agent: 'Hector', mission_type: 'quality', payload: {} },
  ];
  const { error } = await supabase.from('missions').insert(missions);
  if (error) throw error;
}
export async function getMissions(proposalId) {
  const { data, error } = await supabase.from('missions').select('*').eq('proposal_id', proposalId).order('mission_order', { ascending: true });
  if (error) throw error;
  return data || [];
}
export async function updateMission(id, updates) {
  const { error } = await supabase.from('missions').update(updates).eq('id', id);
  if (error) throw error;
}
