export async function scoutResearch(mission) {
  return { facts: [`Scout completed research for ${mission.payload.topic || 'task'}`], source: 'trusted_internal' };
}
