export const config = {
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseServiceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  workerId: process.env.WORKER_ID || `worker-${process.pid}`,
  pollIntervalMs: Number(process.env.POLL_INTERVAL_MS || 3000),
  lockTtlMs: Number(process.env.LOCK_TTL_MS || 15000),
};

export function assertConfig() {
  const required = ['supabaseUrl', 'supabaseServiceRoleKey'];
  for (const key of required) {
    if (!config[key]) {
      throw new Error(`Missing env var for ${key}`);
    }
  }
}
