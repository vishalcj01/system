export async function scoutResearch(mission) {
  return {
    source: 'internal-knowledge-base',
    missionType: mission.mission_type,
    facts: [`Research complete for ${mission.payload.topic || 'general mission'}`],
  };
}
