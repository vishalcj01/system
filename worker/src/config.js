export const config = {
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  workerId: process.env.WORKER_ID || `worker-${process.pid}`,
  pollIntervalMs: Number(process.env.POLL_INTERVAL_MS || 3000),
  lockTtlMs: Number(process.env.LOCK_TTL_MS || 12000),
};

export function assertConfig() {
  if (!config.supabaseUrl || !config.supabaseServiceRoleKey) throw new Error('Missing SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY');
}
