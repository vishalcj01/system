import { supabase } from './supabase.js';
export async function health(row) {
  const { error } = await supabase.from('system_health').insert({
    worker_id: row.workerId,
    component: row.component,
    status: row.status,
    detail: row.detail,
    metadata: row.metadata || {},
  });
  if (error) throw error;
}
