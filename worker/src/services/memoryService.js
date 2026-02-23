import { supabase } from './supabase.js';

export async function getMemory(memoryKey) {
  const { data, error } = await supabase.from('memories').select('*').eq('memory_key', memoryKey).maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateMemory(memoryKey, success, retryBurden = 0) {
  const existing = await getMemory(memoryKey);
  const successCount = (existing?.success_count || 0) + (success ? 1 : 0);
  const failureCount = (existing?.failure_count || 0) + (success ? 0 : 1);
  const rb = (existing?.retry_burden || 0) + retryBurden;
  const score = successCount - failureCount - rb * 0.25;
  const { error } = await supabase.from('memories').upsert({ memory_key: memoryKey, pattern: memoryKey, success_count: successCount, failure_count: failureCount, retry_burden: rb, score });
  if (error) throw error;
}
