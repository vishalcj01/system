import { supabase } from './supabase.js';

export async function updatePolicyMetric(policyName, outcome) {
  const { data: existing, error: readError } = await supabase
    .from('policy_metrics')
    .select('*')
    .eq('policy_name', policyName)
    .eq('metric_date', new Date().toISOString().slice(0, 10))
    .maybeSingle();
  if (readError) throw readError;

  const row = existing || {
    policy_name: policyName,
    metric_date: new Date().toISOString().slice(0, 10),
    approvals: 0,
    rejections: 0,
    retries: 0,
    quarantined: 0,
    avg_retries: 0,
  };

  row.approvals += outcome === 'approved' ? 1 : 0;
  row.rejections += outcome === 'rejected' ? 1 : 0;
  row.retries += outcome === 'retry' ? 1 : 0;
  row.quarantined += outcome === 'quarantined' ? 1 : 0;

  const denominator = row.approvals + row.rejections + row.quarantined;
  row.avg_retries = denominator > 0 ? Number((row.retries / denominator).toFixed(2)) : 0;

  const { error } = await supabase.from('policy_metrics').upsert(row);
  if (error) throw error;
}
