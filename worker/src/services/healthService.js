import { supabase } from './supabase.js';

export async function recordHealth({ workerId, component, status, detail, metadata = {} }) {
  const { error } = await supabase.from('system_health').insert({
    worker_id: workerId,
    component,
    status,
    detail,
    metadata,
  });
  if (error) throw error;
}
