import { useInvestigationStore } from "./investigation.store"

import type {
  Evidence,
  Hypothesis,
  Contradiction,
  RemediationRecommendation,
} from "@/types"

const EMPTY_EVIDENCE: Evidence[] = []

const EMPTY_HYPOTHESES: Hypothesis[] = []

const EMPTY_CONTRADICTIONS: Contradiction[] = []

const EMPTY_RECOMMENDATIONS:
  RemediationRecommendation[] = []

export function useInvestigationResult() {
  return useInvestigationStore(
    (state) => state.result,
  )
}

export function useIncidentSummary() {
  return useInvestigationStore(
    (state) =>
      state.result?.investigation.summary ?? null,
  )
}

export function useEvidence() {
  return useInvestigationStore(
    (state) =>
      state.result?.evidence ?? EMPTY_EVIDENCE,
  )
}

export function useHypotheses() {
  return useInvestigationStore(
    (state) =>
      state.result?.hypotheses ?? EMPTY_HYPOTHESES,
  )
}

export function useContradictions() {
  return useInvestigationStore(
    (state) =>
      state.result?.contradictions ??
      EMPTY_CONTRADICTIONS,
  )
}

export function useRecommendations() {
  return useInvestigationStore(
    (state) =>
      state.result?.recommendations ??
      EMPTY_RECOMMENDATIONS,
  )
}

export function useAnomalyDetection() {
  return useInvestigationStore(
    (state) =>
      state.result?.investigation.anomaly_detection ??
      null,
  )
}

export function useExecutionHistory() {
  return useInvestigationStore(
    (state) =>
      state.result?.execution_history ?? null,
  )
}

export function useInvestigationReport() {
  return useInvestigationStore(
    (state) =>
      state.result?.final_report ?? null,
  )
}

export function useInvestigationRunStatus() {
  return useInvestigationStore(
    (state) => state.runStatus,
  )
}

export function useInvestigationError() {
  return useInvestigationStore(
    (state) => state.error,
  )
}

export function useHasInvestigation() {
  return useInvestigationStore(
    (state) => state.result !== null,
  )
}