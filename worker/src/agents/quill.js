export async function quillWrite(mission) {
  const topic = mission.payload.topic || 'Untitled';
  return {
    title: `Draft: ${topic}`,
    body: `Generated content for mission ${mission.id} from approved proposal ${mission.proposal_id}.`,
    citations: mission.payload.citations || [],
  };
}
