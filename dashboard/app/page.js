import Section from '../components/Section';
import { getSupabaseServerClient } from '../lib/supabase';

async function getData() {
  const supabase = getSupabaseServerClient();
  const [proposals, missions, decisions, health] = await Promise.all([
    supabase.from('proposals').select('id,title,stage,status,retry_count,updated_at').order('updated_at', { ascending: false }).limit(20),
    supabase.from('missions').select('id,proposal_id,assigned_agent,status,mission_type,updated_at').order('updated_at', { ascending: false }).limit(20),
    supabase.from('decisions').select('proposal_id,decider_agent,decision,policy_name,reason,created_at').order('created_at', { ascending: false }).limit(20),
    supabase.from('system_health').select('worker_id,component,status,detail,created_at').order('created_at', { ascending: false }).limit(20),
  ]);
  return { proposals, missions, decisions, health };
}

export default async function HomePage() {
  const { proposals, missions, decisions, health } = await getData();

  return (
    <main>
      <h1>VoxYZ Agent World (Read-only)</h1>
      <p>Lifecycle visibility: Proposal → Approval → Mission → Execution → Evaluation → Learning.</p>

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
