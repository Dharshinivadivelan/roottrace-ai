import {
  extractEvidence,
  type EvidenceItem,
} from "@/components/evidence/evidence-utils"

export type HypothesisStatus =
  | "PROPOSED"
  | "SUPPORTED"
  | "CONTRADICTED"
  | "INSUFFICIENT_EVIDENCE"
  | "UNKNOWN"

export type HypothesisFilter =
  | "ALL"
  | HypothesisStatus

export interface HypothesisItem {
  hypothesisId: string
  title: string
  description: string | null
  suspectedService: string | null
  status: HypothesisStatus
  supportingEvidenceIds: string[]
  opposingEvidenceIds: string[]
  missingEvidence: string[]
  reasoning: string | null
  createdAt: string | null
}

export interface ContradictionItem {
  contradictionId: string
  hypothesisId: string
  description: string
  evidenceIds: string[]
}

export interface HypothesisAnalysis {
  hypotheses: HypothesisItem[]
  contradictions: ContradictionItem[]
  evidence: EvidenceItem[]
  missingInformation: string[]
}

export interface HypothesisStatistics {
  totalHypotheses: number
  supportedHypotheses: number
  contradictedHypotheses: number
  proposedHypotheses: number
  insufficientEvidence: number
  unknownHypotheses: number
  unresolvedHypotheses: number
  uniqueServices: number
  totalContradictions: number
  supportRate: number | null
}

export interface HypothesisFilters {
  search: string
  status: HypothesisFilter
  service: string
}

export interface HypothesisEvidenceAnalysis {
  supportingEvidence: EvidenceItem[]
  opposingEvidence: EvidenceItem[]
  missingSupportingIds: string[]
  missingOpposingIds: string[]
  overlappingEvidenceIds: string[]
  totalReferences: number
  resolvedReferences: number
  referenceCoverage: number | null
}

export const DEFAULT_HYPOTHESIS_FILTERS: HypothesisFilters = {
  search: "",
  status: "ALL",
  service: "ALL",
}

export const HYPOTHESIS_STATUSES: HypothesisStatus[] = [
  "PROPOSED",
  "SUPPORTED",
  "CONTRADICTED",
  "INSUFFICIENT_EVIDENCE",
  "UNKNOWN",
]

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

function asStringArray(
  value: unknown,
): string[] {
  if (!Array.isArray(value)) {
    return []
  }

  return [
    ...new Set(
      value
        .map(asString)
        .filter(
          (item): item is string =>
            item !== null,
        ),
    ),
  ]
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

function getCollection(
  data: Record<string, unknown>,
  key: string,
): unknown[] {
  if (Array.isArray(data[key])) {
    return data[key]
  }

  const state = asRecord(data.state)

  const nested = state?.[key]

  return Array.isArray(nested)
    ? nested
    : []
}

/* =====================================================
   1. HYPOTHESIS TRANSFORMATION
===================================================== */

export function normalizeHypothesisStatus(
  value: unknown,
): HypothesisStatus {
  switch (value) {
    case "PROPOSED":
    case "SUPPORTED":
    case "CONTRADICTED":
    case "INSUFFICIENT_EVIDENCE":
      return value

    default:
      return "UNKNOWN"
  }
}

export function transformHypothesis(
  input: unknown,
): HypothesisItem | null {
  const data = asRecord(input)

  if (!data) {
    return null
  }

  const hypothesisId = asString(
    data.hypothesis_id,
  )

  const title = asString(data.title)

  if (!hypothesisId || !title) {
    return null
  }

  return {
    hypothesisId,

    title,

    description: asString(
      data.description,
    ),

    suspectedService: asString(
      data.suspected_service,
    ),

    status: normalizeHypothesisStatus(
      data.status,
    ),

    supportingEvidenceIds: asStringArray(
      data.supporting_evidence_ids,
    ),

    opposingEvidenceIds: asStringArray(
      data.opposing_evidence_ids,
    ),

    missingEvidence: asStringArray(
      data.missing_evidence,
    ),

    reasoning: asString(
      data.reasoning,
    ),

    createdAt: asTimestamp(
      data.created_at,
    ),
  }
}

export function transformHypotheses(
  input: unknown,
): HypothesisItem[] {
  if (!Array.isArray(input)) {
    return []
  }

  const hypotheses = new Map<
    string,
    HypothesisItem
  >()

  for (const item of input) {
    const hypothesis =
      transformHypothesis(item)

    if (
      hypothesis &&
      !hypotheses.has(
        hypothesis.hypothesisId,
      )
    ) {
      hypotheses.set(
        hypothesis.hypothesisId,
        hypothesis,
      )
    }
  }

  return [...hypotheses.values()]
}

/* =====================================================
   2. CONTRADICTION TRANSFORMATION
===================================================== */

export function transformContradiction(
  input: unknown,
): ContradictionItem | null {
  const data = asRecord(input)

  if (!data) {
    return null
  }

  const contradictionId = asString(
    data.contradiction_id,
  )

  const hypothesisId = asString(
    data.hypothesis_id,
  )

  const description = asString(
    data.description,
  )

  if (
    !contradictionId ||
    !hypothesisId ||
    !description
  ) {
    return null
  }

  return {
    contradictionId,

    hypothesisId,

    description,

    evidenceIds: asStringArray(
      data.evidence_ids,
    ),
  }
}

export function transformContradictions(
  input: unknown,
): ContradictionItem[] {
  if (!Array.isArray(input)) {
    return []
  }

  const contradictions = new Map<
    string,
    ContradictionItem
  >()

  for (const item of input) {
    const contradiction =
      transformContradiction(item)

    if (
      contradiction &&
      !contradictions.has(
        contradiction.contradictionId,
      )
    ) {
      contradictions.set(
        contradiction.contradictionId,
        contradiction,
      )
    }
  }

  return [...contradictions.values()]
}

/* =====================================================
   3. COMPLETE ANALYSIS EXTRACTION
===================================================== */

export function extractHypothesisAnalysis(
  input: unknown,
): HypothesisAnalysis {
  const data = asRecord(input)

  if (!data) {
    return {
      hypotheses: [],
      contradictions: [],
      evidence: [],
      missingInformation: [],
    }
  }

  return {
    hypotheses: transformHypotheses(
      getCollection(data, "hypotheses"),
    ),

    contradictions: transformContradictions(
      getCollection(data, "contradictions"),
    ),

    evidence: extractEvidence(data),

    missingInformation: asStringArray(
      getCollection(
        data,
        "missing_information",
      ),
    ),
  }
}

/* =====================================================
   4. HYPOTHESIS STATISTICS
===================================================== */

export function isUnresolvedHypothesis(
  hypothesis: HypothesisItem,
): boolean {
  return (
    hypothesis.status === "PROPOSED" ||
    hypothesis.status === "INSUFFICIENT_EVIDENCE"
  )
}

export function getHypothesisStatistics(
  hypotheses: HypothesisItem[],
  contradictions: ContradictionItem[] = [],
): HypothesisStatistics {
  const supported = hypotheses.filter(
    (item) =>
      item.status === "SUPPORTED",
  ).length

  const contradicted = hypotheses.filter(
    (item) =>
      item.status === "CONTRADICTED",
  ).length

  const proposed = hypotheses.filter(
    (item) =>
      item.status === "PROPOSED",
  ).length

  const insufficient = hypotheses.filter(
    (item) =>
      item.status === "INSUFFICIENT_EVIDENCE",
  ).length

  const unknown = hypotheses.filter(
    (item) =>
      item.status === "UNKNOWN",
  ).length

  return {
    totalHypotheses: hypotheses.length,

    supportedHypotheses: supported,

    contradictedHypotheses: contradicted,

    proposedHypotheses: proposed,

    insufficientEvidence: insufficient,

    unknownHypotheses: unknown,

    unresolvedHypotheses:
      hypotheses.filter(
        isUnresolvedHypothesis,
      ).length,

    uniqueServices: new Set(
      hypotheses
        .map(
          (item) => item.suspectedService,
        )
        .filter(Boolean),
    ).size,

    totalContradictions:
      contradictions.length,

    supportRate:
      hypotheses.length > 0
        ? (
            supported /
            hypotheses.length
          ) * 100
        : null,
  }
}

/* =====================================================
   5. SEARCH AND FILTERING
===================================================== */

export function getHypothesisServices(
  hypotheses: HypothesisItem[],
): string[] {
  return [
    ...new Set(
      hypotheses
        .map(
          (item) => item.suspectedService,
        )
        .filter(
          (value): value is string =>
            value !== null,
        ),
    ),
  ].sort((first, second) =>
    first.localeCompare(second),
  )
}

export function filterHypotheses(
  hypotheses: HypothesisItem[],
  filters: HypothesisFilters,
): HypothesisItem[] {
  const search =
    filters.search.trim().toLowerCase()

  return hypotheses.filter((item) => {
    const matchesStatus =
      filters.status === "ALL" ||
      item.status === filters.status

    const matchesService =
      filters.service === "ALL" ||
      item.suspectedService === filters.service

    const searchableText = [
      item.hypothesisId,
      item.title,
      item.description ?? "",
      item.suspectedService ?? "",
      item.status,
      formatHypothesisStatus(item.status),
      item.reasoning ?? "",
      ...item.missingEvidence,
      ...item.supportingEvidenceIds,
      ...item.opposingEvidenceIds,
    ]
      .join(" ")
      .toLowerCase()

    const matchesSearch =
      !search ||
      searchableText.includes(search)

    return (
      matchesStatus &&
      matchesService &&
      matchesSearch
    )
  })
}

/* =====================================================
   6. EVIDENCE-TO-HYPOTHESIS TRACEABILITY
===================================================== */

export function getHypothesisEvidence(
  hypothesis: HypothesisItem,
  evidence: EvidenceItem[],
): HypothesisEvidenceAnalysis {
  const evidenceMap = new Map(
    evidence.map((item) => [
      item.evidenceId,
      item,
    ]),
  )

  const supportingIds =
    hypothesis.supportingEvidenceIds

  const opposingIds =
    hypothesis.opposingEvidenceIds

  const supportingEvidence =
    supportingIds
      .map((id) => evidenceMap.get(id))
      .filter(
        (item): item is EvidenceItem =>
          item !== undefined,
      )

  const opposingEvidence =
    opposingIds
      .map((id) => evidenceMap.get(id))
      .filter(
        (item): item is EvidenceItem =>
          item !== undefined,
      )

  const missingSupportingIds =
    supportingIds.filter(
      (id) => !evidenceMap.has(id),
    )

  const missingOpposingIds =
    opposingIds.filter(
      (id) => !evidenceMap.has(id),
    )

  const opposingSet = new Set(
    opposingIds,
  )

  const overlappingEvidenceIds =
    supportingIds.filter(
      (id) => opposingSet.has(id),
    )

  const uniqueReferences = [
    ...new Set([
      ...supportingIds,
      ...opposingIds,
    ]),
  ]

  const resolvedReferences =
    uniqueReferences.filter(
      (id) => evidenceMap.has(id),
    ).length

  return {
    supportingEvidence,

    opposingEvidence,

    missingSupportingIds,

    missingOpposingIds,

    overlappingEvidenceIds,

    totalReferences:
      uniqueReferences.length,

    resolvedReferences,

    referenceCoverage:
      uniqueReferences.length > 0
        ? (
            resolvedReferences /
            uniqueReferences.length
          ) * 100
        : null,
  }
}

/* =====================================================
   7. CONTRADICTION ANALYSIS
===================================================== */

export function getHypothesisContradictions(
  hypothesisId: string,
  contradictions: ContradictionItem[],
): ContradictionItem[] {
  return contradictions.filter(
    (item) =>
      item.hypothesisId === hypothesisId,
  )
}

export function getContradictionEvidence(
  contradiction: ContradictionItem,
  evidence: EvidenceItem[],
): EvidenceItem[] {
  const evidenceIds = new Set(
    contradiction.evidenceIds,
  )

  return evidence.filter(
    (item) =>
      evidenceIds.has(item.evidenceId),
  )
}

/* =====================================================
   8. MISSING EVIDENCE ANALYSIS
===================================================== */

export function getAllMissingEvidence(
  hypotheses: HypothesisItem[],
): string[] {
  return [
    ...new Set(
      hypotheses.flatMap(
        (item) => item.missingEvidence,
      ),
    ),
  ]
}

export function getUnresolvedHypotheses(
  hypotheses: HypothesisItem[],
): HypothesisItem[] {
  return hypotheses.filter(
    isUnresolvedHypothesis,
  )
}

/* =====================================================
   9. STATUS FORMATTING AND INTERPRETATION
===================================================== */

export function formatHypothesisStatus(
  status: string,
): string {
  return status
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(
      /\b\w/g,
      (letter) => letter.toUpperCase(),
    )
}

export function getHypothesisInterpretation(
  status: HypothesisStatus,
): string {
  switch (status) {
    case "SUPPORTED":
      return (
        "The backend identified supporting evidence " +
        "for this hypothesis. This represents a " +
        "supported explanation, not a confirmed root cause."
      )

    case "CONTRADICTED":
      return (
        "The backend identified evidence opposing " +
        "this hypothesis. Review the contradictory " +
        "findings before drawing conclusions."
      )

    case "INSUFFICIENT_EVIDENCE":
      return (
        "Available evidence was insufficient to " +
        "resolve this hypothesis. Additional " +
        "operational information may be required."
      )

    case "PROPOSED":
      return (
        "This hypothesis represents a proposed " +
        "explanation that has not yet been resolved."
      )

    default:
      return (
        "The backend did not provide a recognized " +
        "hypothesis status."
      )
  }
}

export function formatHypothesisTime(
  timestamp: string | null,
): string {
  if (!timestamp) {
    return "N/A"
  }

  const date = new Date(timestamp)

  return Number.isFinite(date.getTime())
    ? date.toISOString()
    : "N/A"
}

/* =====================================================
   10. PAGINATION
===================================================== */

export function paginateHypotheses(
  hypotheses: HypothesisItem[],
  page: number,
  pageSize = 10,
) {
  const safePageSize =
    Number.isFinite(pageSize)
      ? Math.max(
          1,
          Math.floor(pageSize),
        )
      : 10

  const totalPages = Math.max(
    1,
    Math.ceil(
      hypotheses.length / safePageSize,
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
    items: hypotheses.slice(
      start,
      start + safePageSize,
    ),

    currentPage,

    totalPages,

    totalItems: hypotheses.length,

    hasPrevious: currentPage > 1,

    hasNext: currentPage < totalPages,
  }
}