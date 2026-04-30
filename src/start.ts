import { MarketingAgent } from "./agent/marketingAgent";
import { getStateFilePath } from "./state/stateStore";

declare const process: { exitCode?: number };

async function startRuntime(): Promise<void> {
  const agent = new MarketingAgent();
  await agent.bootstrap();
  if (agent.getBootstrapHistory().length === 0) {
    await agent.bootstrapAgent();
  }

  const bootstrapSummary = agent.getBootstrapSummary();
  const statusContract = agent.getAgentStatusContract();
  const releaseSummary = agent.getReleaseSummary();

  console.log("Marketing Agent Runtime");
  console.log(`State file: ${getStateFilePath()}`);
  console.log(`Bootstrap: ${bootstrapSummary.latestBootstrapSummary}`);
  console.log(`Status: ${statusContract.statusSummaryLine}`);
  console.log(`Release: ${releaseSummary.summaryLine}`);
}

startRuntime().catch((error: unknown) => {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});
