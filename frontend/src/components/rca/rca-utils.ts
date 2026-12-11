export interface RootCauseCandidate {
  traceId: string
  service: string
  score: number
  baseScore: number | null
  graphScore: number | null
  reasons: string[]
}

export interface RootCauseStatistics {
  totalCandidates: number
  uniqueServices: number
  analyzedTraces: number
  highestScore: number | null
  primaryCandidate: RootCauseCandidate | null
}

function asRecord(
  value: unknown,
): Record<string, unknown> | null {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return null
  }

  return value as Record<string, unknown>
}

function isValidNumber(
  value: unknown,
): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value)
  )
}

export function transformRootCauseCandidates(
  input: unknown,
): RootCauseCandidate[] {
  if (!Array.isArray(input)) {
    return []
  }

  const candidates = new Map<
    string,
    RootCauseCandidate
  >()

  for (const rawCandidate of input) {
    const candidate = asRecord(rawCandidate)

    if (!candidate) {
      continue
    }

    if (
      typeof candidate.service !== "string" ||
      !candidate.service.trim() ||
      typeof candidate.trace_id !== "string" ||
      !candidate.trace_id.trim() ||
      !isValidNumber(candidate.score)
    ) {
      continue
    }

    const transformed: RootCauseCandidate = {
      traceId: candidate.trace_id.trim(),

      service: candidate.service.trim(),

      score: candidate.score,

      baseScore: isValidNumber(candidate.base_score)
        ? candidate.base_score
        : null,

      graphScore: isValidNumber(candidate.graph_score)
        ? candidate.graph_score
        : null,

      reasons: Array.isArray(candidate.reasons)
        ? [
            ...new Set(
              candidate.reasons
                .filter(
                  (reason): reason is string =>
                    typeof reason === "string" &&
                    reason.trim().length > 0,
                )
                .map((reason) => reason.trim()),
            ),
          ]
        : [],
    }

    const key = JSON.stringify([
      transformed.traceId,
      transformed.service,
    ])

    const existing = candidates.get(key)

    if (
      !existing ||
      transformed.score > existing.score
    ) {
      candidates.set(key, transformed)
    }
  }

  return [...candidates.values()].sort(
    (first, second) =>
      second.score - first.score ||
      first.service.localeCompare(second.service) ||
      first.traceId.localeCompare(second.traceId),
  )
}

export function extractRootCauseCandidates(
  investigation: unknown,
): RootCauseCandidate[] {
  const data = asRecord(investigation)

  if (!data) {
    return []
  }

  const summary = asRecord(data.summary)

  if (!summary) {
    return []
  }

  return transformRootCauseCandidates(
    summary.root_cause_candidates,
  )
}

export function getPrimaryCandidate(
  candidates: RootCauseCandidate[],
): RootCauseCandidate | null {
  if (candidates.length === 0) {
    return null
  }

  return candidates.reduce(
    (highest, current) =>
      current.score > highest.score
        ? current
        : highest,
  )
}

export function getRootCauseStatistics(
  candidates: RootCauseCandidate[],
): RootCauseStatistics {
  const primaryCandidate =
    getPrimaryCandidate(candidates)

  return {
    totalCandidates: candidates.length,

    uniqueServices: new Set(
      candidates.map(
        (candidate) => candidate.service,
      ),
    ).size,

    analyzedTraces: new Set(
      candidates.map(
        (candidate) => candidate.traceId,
      ),
    ).size,

    highestScore:
      primaryCandidate?.score ?? null,

    primaryCandidate,
  }
}

export function getCandidateTraceIds(
  candidates: RootCauseCandidate[],
): string[] {
  return [
    ...new Set(
      candidates.map(
        (candidate) => candidate.traceId,
      ),
    ),
  ].sort()
}

export function filterCandidatesByTrace(
  candidates: RootCauseCandidate[],
  traceId: string,
): RootCauseCandidate[] {
  return candidates.filter(
    (candidate) =>
      candidate.traceId === traceId,
  )
}

export function filterCandidatesByService(
  candidates: RootCauseCandidate[],
  search: string,
): RootCauseCandidate[] {
  const query = search.trim().toLowerCase()

  if (!query) {
    return candidates
  }

  return candidates.filter(
    (candidate) =>
      candidate.service
        .toLowerCase()
        .includes(query),
  )
}

export function getScoreBarWidth(
  score: number,
  maximumAbsoluteScore: number,
): number {
  if (
    !Number.isFinite(score) ||
    !Number.isFinite(maximumAbsoluteScore) ||
    maximumAbsoluteScore <= 0
  ) {
    return 0
  }

  return Math.min(
    100,
    (Math.abs(score) /
      maximumAbsoluteScore) *
      100,
  )
}

export function getMaximumAbsoluteScore(
  candidates: RootCauseCandidate[],
): number {
  return candidates.reduce(
    (maximum, candidate) =>
      Math.max(
        maximum,
        Math.abs(candidate.score),
      ),
    0,
  )
}

export function getScoreBreakdown(
  candidate: RootCauseCandidate,
) {
  const {
    score,
    baseScore,
    graphScore,
  } = candidate

  const available =
    baseScore !== null &&
    graphScore !== null

  const calculatedScore = available
    ? baseScore + graphScore
    : null

  return {
    totalScore: score,

    baseScore,

    graphScore,

    calculatedScore,

    breakdownAvailable: available,

    isConsistent:
      calculatedScore === null
        ? null
        : Math.abs(
            calculatedScore - score,
          ) < 0.000001,
  }
}