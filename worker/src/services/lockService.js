import { supabase } from './supabase.js';

export async function acquireLock(workerId, ttlMs) {
  const lockKey = 'global_execution_lock';
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs).toISOString();
  const { data: current } = await supabase.from('worker_locks').select('*').eq('lock_key', lockKey).maybeSingle();
  if (!current || current.owner_worker_id === workerId || current.expires_at < now.toISOString()) {
    const { error } = await supabase.from('worker_locks').upsert({ lock_key: lockKey, owner_worker_id: workerId, expires_at: expiresAt, updated_at: now.toISOString() });
    if (error) throw error;
    return true;
  }
  return false;
}
