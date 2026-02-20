import { supabase } from './supabase.js';

export async function fetchMemories(limit = 200) {
  const { data, error } = await supabase
    .from('memories')
    .select('*')
    .order('updated_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function upsertMemory({ memoryKey, success, retryBurden = 0 }) {
  const { data: existing, error: readError } = await supabase
    .from('memories')
    .select('*')
    .eq('memory_key', memoryKey)
    .maybeSingle();
  if (readError) throw readError;

  const successCount = (existing?.success_count || 0) + (success ? 1 : 0);
  const failureCount = (existing?.failure_count || 0) + (success ? 0 : 1);
  const totalRetryBurden = (existing?.retry_burden || 0) + retryBurden;
  const score = successCount - failureCount - totalRetryBurden * 0.25;

  const { error } = await supabase.from('memories').upsert({
    memory_key: memoryKey,
    pattern: memoryKey,
    success_count: successCount,
    failure_count: failureCount,
    retry_burden: totalRetryBurden,
    score,
    last_observed_at: new Date().toISOString(),
  });
  if (error) throw error;
}
