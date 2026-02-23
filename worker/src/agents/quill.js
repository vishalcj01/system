export async function quillWrite(mission) {
  return { title: `Quill output for ${mission.payload.topic || 'task'}`, content: 'Generated only for approved mission.' };
}
