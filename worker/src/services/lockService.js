import { supabase } from './supabase.js';

export async function acquireGlobalLock(workerId, lockTtlMs) {
  const lockKey = 'global_execution_lock';
  const expiresAt = new Date(Date.now() + lockTtlMs).toISOString();

  const { data: existing, error: readError } = await supabase
    .from('worker_locks')
    .select('*')
    .eq('lock_key', lockKey)
    .maybeSingle();
  if (readError) throw readError;

  const nowIso = new Date().toISOString();
  if (!existing || existing.expires_at < nowIso || existing.owner_worker_id === workerId) {
    const { error } = await supabase.from('worker_locks').upsert({
      lock_key: lockKey,
      owner_worker_id: workerId,
      expires_at: expiresAt,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
    return true;
  }

  return false;
}
