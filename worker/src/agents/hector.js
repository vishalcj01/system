export async function hectorCheck({ missionResults }) {
  const failed = missionResults.filter((m) => m.status === 'failed').length;
  return { health: failed ? 'warn' : 'ok', summary: failed ? `${failed} mission(s) failed` : 'No regressions detected' };
}
