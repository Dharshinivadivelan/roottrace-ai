import {
  describe,
  expect,
  expectTypeOf,
  it,
} from "vitest"

import type {
  Evidence,
  Hypothesis,
  AgentExecutionRecord,
  InvestigationStatus,
  RootCauseCandidate,
  AnomalyDetectionResult,
  IntegratedInvestigationResult,
  ExternalInvestigationResponse,
  RemediationRecommendation,
  InvestigationReport,
} from "../src/types"

describe("RootTrace AI API response models", () => {
  it("supports investigation statuses", () => {
    expectTypeOf<"PARTIAL">()
      .toExtend<InvestigationStatus>()
  })

  it("rejects unsupported investigation statuses", () => {
    expectTypeOf<"INVALID_STATUS">()
      .not.toExtend<InvestigationStatus>()
  })

  it("supports evidence identifiers", () => {
    expectTypeOf<Evidence["evidence_id"]>()
      .toEqualTypeOf<string>()
  })

  it("supports hypothesis evidence references", () => {
    expectTypeOf<Hypothesis["supporting_evidence_ids"]>()
      .toEqualTypeOf<string[]>()
  })

  it("supports execution duration", () => {
    expectTypeOf<AgentExecutionRecord["duration_ms"]>()
      .toEqualTypeOf<number>()
  })

  it("represents root cause scores as numbers", () => {
    expectTypeOf<RootCauseCandidate["score"]>()
      .toEqualTypeOf<number>()
  })

  it("supports human approval requirements", () => {
    expectTypeOf<
      RemediationRecommendation["requires_human_approval"]
    >().toEqualTypeOf<boolean>()
  })

  it("supports unavailable anomaly models", () => {
    const result: AnomalyDetectionResult = {
      status: "MODEL_UNAVAILABLE",
      anomalies: [],
      predictions: [],
    }

    expect(result.status).toBe("MODEL_UNAVAILABLE")
    expect(result.summary).toBeUndefined()
  })

  it("supports missing final reports", () => {
    expectTypeOf<
      IntegratedInvestigationResult["final_report"]
    >().toEqualTypeOf<InvestigationReport | null>()
  })

  it("supports unsuccessful external investigations", () => {
    expectTypeOf<
      ExternalInvestigationResponse["investigation"]
    >().toEqualTypeOf<
      IntegratedInvestigationResult | null
    >()
  })
})