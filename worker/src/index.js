import { assertConfig, config } from './config.js';
import { STAGES } from './core/stages.js';
import { minionApprove } from './agents/minion.js';
import { sageAnalyze } from './agents/sage.js';
import { scoutResearch } from './agents/scout.js';
import { quillWrite } from './agents/quill.js';
import { xaltExecute } from './agents/xalt.js';
import { hectorCheck } from './agents/hector.js';
import { evaluatePolicy } from './core/policyEngine.js';
import { acquireLock } from './services/lockService.js';
import { emitEvent } from './services/eventService.js';
import { getControls, pickProposal, updateProposal, retryOrQuarantine } from './services/proposalService.js';
import { getMemory, updateMemory } from './services/memoryService.js';
import { createMissions, getMissions, updateMission } from './services/missionService.js';
import { recordDecision } from './services/decisionService.js';
import { trackPolicy } from './services/metricService.js';
import { health } from './services/healthService.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runMission(mission) {
  if (mission.assigned_agent === 'Scout') return scoutResearch(mission);
  if (mission.assigned_agent === 'Quill') return quillWrite(mission);
  if (mission.assigned_agent === 'Xalt') return xaltExecute(mission);
  return { skipped: true };
}

async function processProposal(proposal, controls) {
  const memoryKey = `proposal:${proposal.idempotency_key}`;
  const memory = await getMemory(memoryKey);

  await updateProposal(proposal.id, { stage: STAGES.APPROVAL, status: 'in_progress' });
  await emitEvent({ proposalId: proposal.id, eventType: 'proposal_received', actorAgent: 'Sage', stage: STAGES.PROPOSAL, payload: { id: proposal.id } });

  const strategy = await sageAnalyze({ memory });
  const policy = evaluatePolicy({ proposal, memory, controls });
  const minion = await minionApprove({ policy });

  await recordDecision({ proposalId: proposal.id, deciderAgent: 'Minion', decision: minion.approved ? 'approved' : 'rejected', policyName: minion.policyName, reason: `${minion.reason} strategy:${strategy.recommendation}`, retrySnapshot: proposal.retry_count, regressionPenalty: minion.regressionPenalty });
  await emitEvent({ proposalId: proposal.id, eventType: 'approval_decision', actorAgent: 'Minion', stage: STAGES.APPROVAL, payload: minion });

  if (!minion.approved) {
    await updateProposal(proposal.id, { stage: STAGES.REJECTED, status: 'rejected' });
    await updateMemory(memoryKey, false, proposal.retry_count);
    await trackPolicy(minion.policyName, 'rejected');
    return;
  }

  await updateProposal(proposal.id, { stage: STAGES.MISSION });
  await createMissions(proposal.id, proposal.objective);
  await emitEvent({ proposalId: proposal.id, eventType: 'missions_created', actorAgent: 'Minion', stage: STAGES.MISSION, payload: {} });

  await updateProposal(proposal.id, { stage: STAGES.EXECUTION });
  const missions = await getMissions(proposal.id);
  const results = [];
  for (const mission of missions) {
    if (mission.assigned_agent === 'Hector') continue;
    await updateMission(mission.id, { status: 'running' });
    try {
      const result = await runMission(mission);
      await updateMission(mission.id, { status: 'done' });
      await emitEvent({ proposalId: proposal.id, missionId: mission.id, eventType: 'mission_executed', actorAgent: mission.assigned_agent, stage: STAGES.EXECUTION, payload: result });
      results.push({ status: 'done' });
    } catch (error) {
      await updateMission(mission.id, { status: 'failed', last_error: error.message });
      await emitEvent({ proposalId: proposal.id, missionId: mission.id, eventType: 'mission_failed', actorAgent: mission.assigned_agent, stage: STAGES.EXECUTION, payload: { error: error.message } });
      results.push({ status: 'failed' });
    }
  }

  await updateProposal(proposal.id, { stage: STAGES.EVALUATION });
  const report = await hectorCheck({ missionResults: results });
  await health({ workerId: config.workerId, component: 'proposal_execution', status: report.health, detail: report.summary, metadata: { proposalId: proposal.id } });
  await emitEvent({ proposalId: proposal.id, eventType: 'health_report', actorAgent: 'Hector', stage: STAGES.EVALUATION, payload: report });

  if (report.health !== 'ok') {
    const retryResult = await retryOrQuarantine(proposal, controls, report.summary);
    await trackPolicy('execution_health_policy', retryResult.outcome);
    await updateMemory(memoryKey, false, retryResult.retries);
    return;
  }

  await updateProposal(proposal.id, { stage: STAGES.LEARNING });
  await updateMemory(memoryKey, true, proposal.retry_count);
  await emitEvent({ proposalId: proposal.id, eventType: 'learning_updated', actorAgent: 'Sage', stage: STAGES.LEARNING, payload: { ok: true } });

  await updateProposal(proposal.id, { stage: STAGES.COMPLETED, status: 'completed', completed_at: new Date().toISOString() });
  await trackPolicy(minion.policyName, 'approved');
}

async function loop() {
  assertConfig();
  while (true) {
    try {
      const controls = await getControls();
      if (controls.paused || controls.emergency_stop) {
        await sleep(config.pollIntervalMs);
        continue;
      }
      const lock = await acquireLock(config.workerId, config.lockTtlMs);
      if (!lock) {
        await sleep(config.pollIntervalMs);
        continue;
      }
      const proposal = await pickProposal();
      if (!proposal) {
        await sleep(config.pollIntervalMs);
        continue;
      }
      await processProposal(proposal, controls);
    } catch (error) {
      await health({ workerId: config.workerId, component: 'runner', status: 'critical', detail: error.message, metadata: {} });
      await sleep(config.pollIntervalMs);
    }
  }
}

loop();
