export type EvidenceType =
  | "LOG"
  | "TRACE"
  | "GRAPH"
  | "FAILURE_PROPAGATION"
  | "ROOT_CAUSE"
  | "ML_ANOMALY"
  | "UNKNOWN"

export type EvidenceFilter =
  | "ALL"
  | EvidenceType

export interface EvidenceItem {
  evidenceId: string
  evidenceType: EvidenceType
  source: string | null
  description: string
  service: string | null
  traceId: string | null
  details: Record<string, unknown>
  createdAt: string | null
}

export interface EvidenceDefinition {
  type: EvidenceType
  label: string
  description: string
  color: string
}

export const EVIDENCE_DEFINITIONS: EvidenceDefinition[] = [
  {
    type: "LOG",
    label: "Log Evidence",
    description:
      "Evidence derived from individual application logs.",
    color: "sky",
  },
  {
    type: "TRACE",
    label: "Trace Evidence",
    description:
      "Evidence derived from correlated request events.",
    color: "indigo",
  },
  {
    type: "GRAPH",
    label: "Service Graph Evidence",
    description:
      "Observed service relationships and dependencies.",
    color: "violet",
  },
  {
    type: "FAILURE_PROPAGATION",
    label: "Failure Propagation",
    description:
      "Observed failure sequences across services.",
    color: "rose",
  },
  {
    type: "ROOT_CAUSE",
    label: "Root Cause Evidence",
    description:
      "Evidence supporting ranked root cause candidates.",
    color: "amber",
  },
  {
    type: "ML_ANOMALY",
    label: "ML Anomaly Evidence",
    description:
      "Abnormal trace behaviour identified by machine learning.",
    color: "emerald",
  },
  {
    type: "UNKNOWN",
    label: "Unknown Evidence",
    description:
      "Evidence with an unrecognized classification.",
    color: "slate",
  },
]

export interface EvidenceStatistics {
  totalEvidence: number
  uniqueServices: number
  uniqueTraces: number
  uniqueSources: number
  evidenceTypes: number
  typeCounts: Record<EvidenceType, number>
  rootCauseEvidence: number
  mlAnomalyEvidence: number
  failurePropagationEvidence: number
}

export interface EvidenceFilters {
  search: string
  type: EvidenceFilter
  service: string
  traceId: string
  source: string
}

export const DEFAULT_EVIDENCE_FILTERS: EvidenceFilters = {
  search: "",
  type: "ALL",
  service: "ALL",
  traceId: "ALL",
  source: "ALL",
}

export interface EvidenceHypothesisLink {
  hypothesisId: string
  title: string
  status: string
  relationship:
    | "SUPPORTING"
    | "OPPOSING"
    | "BOTH"
}

export interface EvidenceDetail {
  key: string
  label: string
  value: unknown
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

function asString(
  value: unknown,
): string | null {
  return typeof value === "string" &&
    value.trim().length > 0
    ? value.trim()
    : null
}

function asTimestamp(
  value: unknown,
): string | null {
  const timestamp = asString(value)

  return timestamp &&
    Number.isFinite(Date.parse(timestamp))
    ? timestamp
    : null
}

export function normalizeEvidenceType(
  value: unknown,
): EvidenceType {
  switch (value) {
    case "LOG":
    case "TRACE":
    case "GRAPH":
    case "FAILURE_PROPAGATION":
    case "ROOT_CAUSE":
    case "ML_ANOMALY":
      return value

    default:
      return "UNKNOWN"
  }
}

export function getEvidenceDefinition(
  type: EvidenceType,
): EvidenceDefinition {
  return (
    EVIDENCE_DEFINITIONS.find(
      (item) => item.type === type,
    ) ??
    EVIDENCE_DEFINITIONS[
      EVIDENCE_DEFINITIONS.length - 1
    ]
  )
}

export function formatEvidenceLabel(
  value: string,
): string {
  return value
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase(),
    )
}

export function transformEvidence(
  input: unknown,
): EvidenceItem | null {
  const data = asRecord(input)

  if (!data) {
    return null
  }

  const evidenceId = asString(
    data.evidence_id,
  )

  const description = asString(
    data.description,
  )

  if (!evidenceId || !description) {
    return null
  }

  return {
    evidenceId,

    evidenceType: normalizeEvidenceType(
      data.evidence_type,
    ),

    source: asString(data.source),

    description,

    service: asString(data.service),

    traceId: asString(data.trace_id),

    details:
      asRecord(data.details) ?? {},

    createdAt: asTimestamp(
      data.created_at,
    ),
  }
}

export function transformEvidenceCollection(
  input: unknown,
): EvidenceItem[] {
  if (!Array.isArray(input)) {
    return []
  }

  const evidenceMap = new Map<
    string,
    EvidenceItem
  >()

  for (const item of input) {
    const evidence =
      transformEvidence(item)

    if (
      evidence &&
      !evidenceMap.has(
        evidence.evidenceId,
      )
    ) {
      evidenceMap.set(
        evidence.evidenceId,
        evidence,
      )
    }
  }

  return [...evidenceMap.values()]
}

export function extractEvidence(
  investigation: unknown,
): EvidenceItem[] {
  const data = asRecord(investigation)

  if (!data) {
    return []
  }

  const state = asRecord(data.state)

  const collection = Array.isArray(
    data.evidence,
  )
    ? data.evidence
    : state?.evidence

  return transformEvidenceCollection(
    collection,
  )
}

export function getEvidenceStatistics(
  evidence: EvidenceItem[],
): EvidenceStatistics {
  const typeCounts: Record<
    EvidenceType,
    number
  > = {
    LOG: 0,
    TRACE: 0,
    GRAPH: 0,
    FAILURE_PROPAGATION: 0,
    ROOT_CAUSE: 0,
    ML_ANOMALY: 0,
    UNKNOWN: 0,
  }

  for (const item of evidence) {
    typeCounts[item.evidenceType] += 1
  }

  return {
    totalEvidence: evidence.length,

    uniqueServices: new Set(
      evidence
        .map((item) => item.service)
        .filter(Boolean),
    ).size,

    uniqueTraces: new Set(
      evidence
        .map((item) => item.traceId)
        .filter(Boolean),
    ).size,

    uniqueSources: new Set(
      evidence
        .map((item) => item.source)
        .filter(Boolean),
    ).size,

    evidenceTypes: Object.values(
      typeCounts,
    ).filter((count) => count > 0)
      .length,

    typeCounts,

    rootCauseEvidence:
      typeCounts.ROOT_CAUSE,

    mlAnomalyEvidence:
      typeCounts.ML_ANOMALY,

    failurePropagationEvidence:
      typeCounts.FAILURE_PROPAGATION,
  }
}

function getUniqueValues(
  values: (string | null)[],
): string[] {
  return [
    ...new Set(
      values.filter(
        (value): value is string =>
          value !== null,
      ),
    ),
  ].sort((first, second) =>
    first.localeCompare(second),
  )
}

export function getEvidenceServices(
  evidence: EvidenceItem[],
): string[] {
  return getUniqueValues(
    evidence.map(
      (item) => item.service,
    ),
  )
}

export function getEvidenceTraceIds(
  evidence: EvidenceItem[],
): string[] {
  return getUniqueValues(
    evidence.map(
      (item) => item.traceId,
    ),
  )
}

export function getEvidenceSources(
  evidence: EvidenceItem[],
): string[] {
  return getUniqueValues(
    evidence.map(
      (item) => item.source,
    ),
  )
}

export function filterEvidence(
  evidence: EvidenceItem[],
  filters: EvidenceFilters,
): EvidenceItem[] {
  const search =
    filters.search.trim().toLowerCase()

  return evidence.filter((item) => {
    const matchesType =
      filters.type === "ALL" ||
      item.evidenceType === filters.type

    const matchesService =
      filters.service === "ALL" ||
      item.service === filters.service

    const matchesTrace =
      filters.traceId === "ALL" ||
      item.traceId === filters.traceId

    const matchesSource =
      filters.source === "ALL" ||
      item.source === filters.source

    const searchableText = [
      item.evidenceId,
      item.evidenceType,
      getEvidenceDefinition(
        item.evidenceType,
      ).label,
      item.description,
      item.service ?? "",
      item.traceId ?? "",
      item.source ?? "",
      formatEvidenceValue(item.details),
    ]
      .join(" ")
      .toLowerCase()

    const matchesSearch =
      !search ||
      searchableText.includes(search)

    return (
      matchesType &&
      matchesService &&
      matchesTrace &&
      matchesSource &&
      matchesSearch
    )
  })
}

export function getEvidenceDetails(
  evidence: EvidenceItem,
): EvidenceDetail[] {
  return Object.entries(
    evidence.details,
  ).map(([key, value]) => ({
    key,
    label: formatEvidenceLabel(key),
    value,
  }))
}

export function formatEvidenceValue(
  value: unknown,
): string {
  if (
    value === null ||
    value === undefined
  ) {
    return "N/A"
  }

  if (typeof value === "string") {
    return value
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No"
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return "N/A"
    }

    return Number.isInteger(value)
      ? String(value)
      : value.toFixed(4)
  }

  try {
    return (
      JSON.stringify(value, null, 2) ??
      "N/A"
    )
  } catch {
    return "Unavailable"
  }
}

export function formatEvidenceTime(
  timestamp: string | null,
): string {
  if (!timestamp) {
    return "N/A"
  }

  const date = new Date(timestamp)

  if (!Number.isFinite(date.getTime())) {
    return "N/A"
  }

  return date.toISOString()
}

function containsEvidenceId(
  input: unknown,
  evidenceId: string,
): boolean {
  return (
    Array.isArray(input) &&
    input.some(
      (item) => item === evidenceId,
    )
  )
}

export function getLinkedHypotheses(
  evidenceId: string,
  hypotheses: unknown,
): EvidenceHypothesisLink[] {
  if (!Array.isArray(hypotheses)) {
    return []
  }

  const links = new Map<
    string,
    EvidenceHypothesisLink
  >()

  for (const item of hypotheses) {
    const data = asRecord(item)

    if (!data) {
      continue
    }

    const hypothesisId = asString(
      data.hypothesis_id,
    )

    const title = asString(data.title)

    if (!hypothesisId || !title) {
      continue
    }

    const supporting =
      containsEvidenceId(
        data.supporting_evidence_ids,
        evidenceId,
      )

    const opposing =
      containsEvidenceId(
        data.opposing_evidence_ids,
        evidenceId,
      )

    if (!supporting && !opposing) {
      continue
    }

    links.set(hypothesisId, {
      hypothesisId,

      title,

      status:
        asString(data.status) ??
        "UNKNOWN",

      relationship:
        supporting && opposing
          ? "BOTH"
          : supporting
            ? "SUPPORTING"
            : "OPPOSING",
    })
  }

  return [...links.values()]
}

export function extractEvidenceHypotheses(
  investigation: unknown,
): unknown[] {
  const data = asRecord(investigation)

  if (!data) {
    return []
  }

  if (Array.isArray(data.hypotheses)) {
    return data.hypotheses
  }

  const state = asRecord(data.state)

  return Array.isArray(
    state?.hypotheses,
  )
    ? state.hypotheses
    : []
}

export function getEvidenceInterpretation(
  type: EvidenceType,
): string {
  switch (type) {
    case "LOG":
      return (
        "Log evidence represents recorded events. " +
        "A log message alone may not establish " +
        "the underlying cause of an incident."
      )

    case "TRACE":
      return (
        "Trace evidence describes correlated " +
        "request events and observed execution behaviour."
      )

    case "GRAPH":
      return (
        "Observed service relationships do not " +
        "independently establish causal dependencies."
      )

    case "FAILURE_PROPAGATION":
      return (
        "Failure sequences indicate observed " +
        "relationships between errors. They do not " +
        "independently prove causal propagation."
      )

    case "ROOT_CAUSE":
      return (
        "Root cause scores represent ranked " +
        "candidate evidence, not confirmed causes " +
        "or statistical probabilities."
      )

    case "ML_ANOMALY":
      return (
        "An anomaly score represents unusual " +
        "trace behaviour relative to the trained model. " +
        "It is not a failure probability."
      )

    default:
      return (
        "Review the original evidence source " +
        "before drawing conclusions."
      )
  }
}

export function paginateEvidence(
  evidence: EvidenceItem[],
  page: number,
  pageSize = 10,
) {
  const safePageSize =
    Number.isFinite(pageSize)
      ? Math.max(1, Math.floor(pageSize))
      : 10

  const totalPages = Math.max(
    1,
    Math.ceil(
      evidence.length / safePageSize,
    ),
  )

  const requestedPage =
    Number.isFinite(page)
      ? Math.floor(page)
      : 1

  const currentPage = Math.min(
    Math.max(1, requestedPage),
    totalPages,
  )

  const start =
    (currentPage - 1) * safePageSize

  return {
    items: evidence.slice(
      start,
      start + safePageSize,
    ),

    currentPage,

    totalPages,

    totalItems: evidence.length,

    hasPrevious: currentPage > 1,

    hasNext: currentPage < totalPages,
  }
}