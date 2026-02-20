import Section from '../components/Section';
import { getSupabaseServerClient } from '../lib/supabase';
export const dynamic = 'force-dynamic';

async function loadData() {
  const supabase = getSupabaseServerClient();
  if (!supabase) return { warn: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY', proposals: [], missions: [], decisions: [], health: [] };
  const [p, m, d, h] = await Promise.all([
    supabase.from('proposals').select('id,title,stage,status,retry_count,updated_at').order('updated_at', { ascending: false }).limit(20),
    supabase.from('missions').select('id,proposal_id,assigned_agent,status,mission_type,updated_at').order('updated_at', { ascending: false }).limit(20),
    supabase.from('decisions').select('proposal_id,decider_agent,decision,policy_name,reason,created_at').order('created_at', { ascending: false }).limit(20),
    supabase.from('system_health').select('worker_id,component,status,detail,created_at').order('created_at', { ascending: false }).limit(20),
  ]);
  return { warn: null, proposals: p.data || [], missions: m.data || [], decisions: d.data || [], health: h.data || [] };
}

export default async function Home() {
  const data = await loadData();
  return <main>
    <h1>VoxYZ Agent World (Read-only)</h1>
    {data.warn ? <p style={{ color: '#b45309' }}>{data.warn}</p> : null}
    <Section title="Proposals"><pre>{JSON.stringify(data.proposals, null, 2)}</pre></Section>
    <Section title="Missions"><pre>{JSON.stringify(data.missions, null, 2)}</pre></Section>
    <Section title="Decisions"><pre>{JSON.stringify(data.decisions, null, 2)}</pre></Section>
    <Section title="System Health"><pre>{JSON.stringify(data.health, null, 2)}</pre></Section>
  </main>;
}
