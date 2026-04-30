export const inspectionStep1 = {
  baselineBuildReady: true,
  sealedRuntimeReady: false,
  readinessSummary:
    "runDemo state-file I/O now aligns with the typed fs/promises calls, so build and test validation are unblocked while demo-backed runtime evidence stays deferred in this inspection-only step.",
  baselineValidationEvidence: ["npm test", "npm run build"],
  unresolvedGaps: [
    "read-only runtime evidence is still pending because npm run demo rewrites dist/runtime/state.json and remains deferred in this step",
    "the broader marketing-agent implementation is still deferred to later locked targets after this runDemo repair"
  ],
  lockedTargets: [
    {
      step: 2,
      path: "src/demo/runDemo.ts",
      lines: "614-621",
      reason: "Keep the state snapshot read/write calls on explicit `utf8` text handling so the typed fs/promises signatures stay aligned."
    },
    {
      step: 3,
      path: "src/agent/inspectionStep1.ts",
      lines: "1-25",
      reason: "Keep the inspection artifact aligned with the real blocker, validation evidence, and next-step target lock state."
    }
  ]
} as const;
