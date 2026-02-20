import { assertConfig, config } from './config.js';
import { STAGES } from './core/stages.js';
import { acquireGlobalLock } from './services/lockService.js';
import { emitEvent } from './services/eventService.js';
import { getSystemControls, pickNextProposal, updateProposal, incrementProposalRetry } from './services/proposalService.js';
import { fetchMemories, upsertMemory } from './services/memoryService.js';
import { evaluatePolicy } from './core/policyEngine.js';
import { minionApprove } from './agents/minion.js';
import { sageAnalyze } from './agents/sage.js';
import { scoutResearch } from './agents/scout.js';
import { quillWrite } from './agents/quill.js';
import { xaltExecute } from './agents/xalt.js';
import { hectorCheck } from './agents/hector.js';
import { recordDecision } from './services/decisionService.js';
import { createDefaultMissions, getProposalMissions, updateMission } from './services/missionService.js';
import { recordHealth } from './services/healthService.js';
import { updatePolicyMetric } from './services/metricService.js';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runMission(mission) {
  if (mission.assigned_agent === 'Scout') return scoutResearch(mission);
  if (mission.assigned_agent === 'Quill') return quillWrite(mission);
  if (mission.assigned_agent === 'Xalt') return xaltExecute(mission);
  return { skipped: true };
}

async function processProposal(proposal, controls) {
  const memories = await fetchMemories();

  // Proposal -> Approval
  await updateProposal(proposal.id, { stage: STAGES.APPROVAL, status: 'in_progress' });
  await emitEvent({ proposalId: proposal.id, eventType: 'proposal_received', actorAgent: 'Sage', stage: STAGES.PROPOSAL, payload: { proposalId: proposal.id } });

  const strategy = await sageAnalyze({ memories, proposal });
  const policyDecision = evaluatePolicy({ proposal, memories, controls });
  const minionDecision = await minionApprove({ proposal, policyDecision });

  await recordDecision({
    proposalId: proposal.id,
    deciderAgent: 'Minion',
    decision: minionDecision.approved ? 'approved' : 'rejected',
    policyName: minionDecision.policyName,
    reason: `${minionDecision.reason} Strategy: ${strategy.recommendation}`,
    retrySnapshot: proposal.retry_count,
    regressionPenalty: minionDecision.regressionPenalty,
  });

  await emitEvent({ proposalId: proposal.id, eventType: 'approval_decision', actorAgent: 'Minion', stage: STAGES.APPROVAL, payload: minionDecision });

  if (!minionDecision.approved) {
    await updateProposal(proposal.id, { status: 'rejected', stage: 'rejected' });
    await updatePolicyMetric(minionDecision.policyName, 'rejected');
    await upsertMemory({ memoryKey: `proposal:${proposal.idempotency_key}`, success: false, retryBurden: proposal.retry_count });
    return;
  }

  // Mission Creation
  await updateProposal(proposal.id, { stage: STAGES.MISSION });
  await createDefaultMissions(proposal.id, proposal.objective);
  await emitEvent({ proposalId: proposal.id, eventType: 'missions_created', actorAgent: 'Minion', stage: STAGES.MISSION, payload: { template: 'default' } });

  // Worker Execution
  await updateProposal(proposal.id, { stage: STAGES.EXECUTION });
  const missions = await getProposalMissions(proposal.id);
  const missionResults = [];

  for (const mission of missions) {
    if (mission.assigned_agent === 'Hector') continue;

    await updateMission(mission.id, { status: 'running' });
    try {
      const result = await runMission(mission);
      await updateMission(mission.id, { status: 'done' });
      await emitEvent({ proposalId: proposal.id, missionId: mission.id, eventType: 'mission_executed', actorAgent: mission.assigned_agent, stage: STAGES.EXECUTION, payload: result });
      missionResults.push({ missionId: mission.id, status: 'done', result });
    } catch (error) {
      await updateMission(mission.id, { status: 'failed', last_error: error.message });
      await emitEvent({ proposalId: proposal.id, missionId: mission.id, eventType: 'mission_failed', actorAgent: mission.assigned_agent, stage: STAGES.EXECUTION, payload: { error: error.message } });
      missionResults.push({ missionId: mission.id, status: 'failed', error: error.message });
    }
  }

  // Evaluation
  await updateProposal(proposal.id, { stage: STAGES.EVALUATION });
  const healthReport = await hectorCheck({ missionResults });
  await recordHealth({ workerId: config.workerId, component: 'proposal_execution', status: healthReport.health, detail: healthReport.summary, metadata: { proposalId: proposal.id } });
  await emitEvent({ proposalId: proposal.id, eventType: 'health_report', actorAgent: 'Hector', stage: STAGES.EVALUATION, payload: healthReport });

  if (healthReport.health !== 'ok') {
    const retry = await incrementProposalRetry(proposal, controls, healthReport.summary);
    await recordDecision({
      proposalId: proposal.id,
      deciderAgent: 'Minion',
      decision: retry.reachedMax ? 'quarantined' : 'retry',
      policyName: 'execution_health_policy',
      reason: healthReport.summary,
      retrySnapshot: retry.retryCount,
      regressionPenalty: 1,
    });
    await updatePolicyMetric('execution_health_policy', retry.reachedMax ? 'quarantined' : 'retry');
    await upsertMemory({ memoryKey: `proposal:${proposal.idempotency_key}`, success: false, retryBurden: retry.retryCount });
    return;
  }

  // Learning
  await updateProposal(proposal.id, { stage: STAGES.LEARNING });
  await upsertMemory({ memoryKey: `proposal:${proposal.idempotency_key}`, success: true, retryBurden: proposal.retry_count });
  await emitEvent({ proposalId: proposal.id, eventType: 'learning_updated', actorAgent: 'Sage', stage: STAGES.LEARNING, payload: { reinforced: true } });

  await updateProposal(proposal.id, {
    stage: STAGES.COMPLETED,
    status: 'completed',
    completed_at: new Date().toISOString(),
  });
  await updatePolicyMetric(minionDecision.policyName, 'approved');
}

async function run() {
  assertConfig();
  while (true) {
    try {
      const controls = await getSystemControls();
      if (controls.emergency_stop || controls.paused) {
        await sleep(config.pollIntervalMs);
        continue;
      }

      const hasLock = await acquireGlobalLock(config.workerId, config.lockTtlMs);
      if (!hasLock) {
        await sleep(config.pollIntervalMs);
        continue;
      }

      const proposal = await pickNextProposal();
      if (!proposal) {
        await sleep(config.pollIntervalMs);
        continue;
      }

      await processProposal(proposal, controls);
    } catch (error) {
      await recordHealth({
        workerId: config.workerId,
        component: 'lifecycle_runner',
        status: 'critical',
        detail: error.message,
        metadata: { stack: error.stack?.slice(0, 1000) || null },
      });
      await sleep(config.pollIntervalMs);
    }
  }
}

run();
