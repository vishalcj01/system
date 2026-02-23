export async function sageAnalyze({ memory }) {
  return { recommendation: memory && memory.score < 0 ? 'retry_or_reject' : 'continue' };
}
