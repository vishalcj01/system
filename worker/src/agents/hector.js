export async function hectorCheck({ missionResults }) {
  const failures = missionResults.filter((r) => r.status === 'failed').length;
  return {
    health: failures > 0 ? 'warn' : 'ok',
    summary: failures > 0 ? `${failures} mission failures detected.` : 'No regressions detected.',
    simplificationHints: failures > 0 ? ['Reduce mission complexity', 'Delete redundant mission steps'] : ['No action'],
  };
}
