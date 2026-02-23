import { supabase } from './supabase.js';

export async function trackPolicy(policyName, outcome) {
  const metricDate = new Date().toISOString().slice(0, 10);
  const { data } = await supabase.from('policy_metrics').select('*').eq('policy_name', policyName).eq('metric_date', metricDate).maybeSingle();
  const row = data || { policy_name: policyName, metric_date: metricDate, approvals: 0, rejections: 0, retries: 0, quarantined: 0, avg_retries: 0 };
  if (outcome === 'approved') row.approvals += 1;
  if (outcome === 'rejected') row.rejections += 1;
  if (outcome === 'retry') row.retries += 1;
  if (outcome === 'quarantined') row.quarantined += 1;
  const denom = row.approvals + row.rejections + row.quarantined;
  row.avg_retries = denom ? Number((row.retries / denom).toFixed(2)) : 0;
  const { error } = await supabase.from('policy_metrics').upsert(row);
  if (error) throw error;
}
