import Section from '../components/Section';
import { getSupabaseServerClient } from '../lib/supabase';

export const dynamic = 'force-dynamic';

async function getData() {
  const supabase = getSupabaseServerClient();

  if (!supabase) {
    return {
      envError: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY',
      proposals: { data: [] },
      missions: { data: [] },
      decisions: { data: [] },
      health: { data: [] },
    };
  }

  const [proposals, missions, decisions, health] = await Promise.all([
    supabase.from('proposals').select('id,title,stage,status,retry_count,updated_at').order('updated_at', { ascending: false }).limit(20),
    supabase.from('missions').select('id,proposal_id,assigned_agent,status,mission_type,updated_at').order('updated_at', { ascending: false }).limit(20),
    supabase.from('decisions').select('proposal_id,decider_agent,decision,policy_name,reason,created_at').order('created_at', { ascending: false }).limit(20),
    supabase.from('system_health').select('worker_id,component,status,detail,created_at').order('created_at', { ascending: false }).limit(20),
  ]);
  return { envError: null, proposals, missions, decisions, health };
}

export default async function HomePage() {
  const { envError, proposals, missions, decisions, health } = await getData();

  return (
    <main>
      <h1>VoxYZ Agent World (Read-only)</h1>
      <p>Lifecycle visibility: Proposal → Approval → Mission → Execution → Evaluation → Learning.</p>
      {envError ? <p style={{ color: '#b45309' }}>Configuration warning: {envError}</p> : null}

      <Section title="Proposals">
        <pre>{JSON.stringify(proposals.data || [], null, 2)}</pre>
      </Section>

      <Section title="Missions">
        <pre>{JSON.stringify(missions.data || [], null, 2)}</pre>
      </Section>

      <Section title="Decisions (Explainability Source)">
        <pre>{JSON.stringify(decisions.data || [], null, 2)}</pre>
      </Section>

      <Section title="System Health">
        <pre>{JSON.stringify(health.data || [], null, 2)}</pre>
      </Section>
    </main>
  );
}
