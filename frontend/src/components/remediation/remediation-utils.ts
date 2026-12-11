import {
  extractEvidence,
  type EvidenceItem,
} from "@/components/evidence/evidence-utils"

import {
  extractHypothesisAnalysis,
  type HypothesisItem,
} from "@/components/hypotheses/hypothesis-utils"

/* =====================================================
   TYPES
===================================================== */

export type RecommendationPriority =
  | 1
  | 2
  | 3
  | 4
  | 5

export type PriorityFilter =
  | "ALL"
  | "HIGH_PRIORITY"
  | "UNKNOWN"
  | RecommendationPriority

export type ApprovalFilter =
  | "ALL"
  | "REQUIRED"
  | "NOT_REQUIRED"
  | "UNKNOWN"

export interface RecommendationItem {
  recommendationId: string
  hypothesisId: string | null
  title: string
  description: string | null
  priority: RecommendationPriority | null
  evidenceIds: string[]
  requiresHumanApproval: boolean | null
}

export interface RemediationAnalysis {
  recommendations: RecommendationItem[]
  hypotheses: HypothesisItem[]
  evidence: EvidenceItem[]
}

export interface RemediationStatistics {
  totalRecommendations: number
  criticalRecommendations: number
  highPriorityRecommendations: number
  mediumPriorityRecommendations: number
  lowPriorityRecommendations: number
  informationalRecommendations: number
  unknownPriorityRecommendations: number
  approvalRequired: number
  approvalNotRequired: number
  unknownApproval: number
  evidenceLinkedRecommendations: number
  hypothesisLinkedRecommendations: number
  evidenceLinkedRate: number | null
}

export interface RemediationFilters {
  search: string
  priority: PriorityFilter
  approval: ApprovalFilter
  hypothesisId: string
}

export interface RecommendationReferences {
  hypothesis: HypothesisItem | null
  hypothesisReferenceMissing: boolean
  evidence: EvidenceItem[]
  missingEvidenceIds: string[]
  totalReferences: number
  resolvedReferences: number
  referenceCoverage: number | null
}

/* =====================================================
   CONFIGURATION
===================================================== */

export const DEFAULT_REMEDIATION_FILTERS: RemediationFilters = {
  search: "",
  priority: "ALL",
  approval: "ALL",
  hypothesisId: "ALL",
}

export const PRIORITY_LEVELS: RecommendationPriority[] = [
  1, 2, 3, 4, 5,
]

export const PRIORITY_DEFINITIONS = {
  1: {
    label: "Critical",
    description:
      "Highest-ranked recommended investigation or corrective action.",
    style:
      "border-rose-500/20 bg-rose-500/10 text-rose-400",
    bar: "bg-rose-500",
  },

  2: {
    label: "High",
    description:
      "High-priority action requiring timely review.",
    style:
      "border-orange-500/20 bg-orange-500/10 text-orange-400",
    bar: "bg-orange-500",
  },

  3: {
    label: "Medium",
    description:
      "Recommended action with intermediate priority.",
    style:
      "border-amber-500/20 bg-amber-500/10 text-amber-400",
    bar: "bg-amber-500",
  },

  4: {
    label: "Low",
    description:
      "Lower-priority investigation or improvement.",
    style:
      "border-sky-500/20 bg-sky-500/10 text-sky-400",
    bar: "bg-sky-500",
  },

  5: {
    label: "Informational",
    description:
      "Supplementary information or follow-up recommendation.",
    style:
      "border-slate-700 bg-slate-800 text-slate-400",
    bar: "bg-slate-500",
  },
}

/* =====================================================
   VALIDATION HELPERS
===================================================== */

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

function asBoolean(
  value: unknown,
): boolean | null {
  return typeof value === "boolean"
    ? value
    : null
}

/* =====================================================
   1. PRIORITY VALIDATION
===================================================== */

export function normalizePriority(
  value: unknown,
): RecommendationPriority | null {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 5
  ) {
    return null
  }

  return value as RecommendationPriority
}

export function getPriorityLabel(
  priority: RecommendationPriority | null,
): string {
  if (priority === null) {
    return "Unknown Priority"
  }

  return `P${priority} - ${PRIORITY_DEFINITIONS[priority].label}`
}

export function isHighPriority(
  recommendation: RecommendationItem,
): boolean {
  return (
    recommendation.priority === 1 ||
    recommendation.priority === 2
  )
}

/* =====================================================
   2. RECOMMENDATION TRANSFORMATION
===================================================== */

export function transformRecommendation(
  input: unknown,
): RecommendationItem | null {
  const data = asRecord(input)

  if (!data) {
    return null
  }

  const recommendationId = asString(
    data.recommendation_id,
  )

  const title = asString(data.title)

  if (!recommendationId || !title) {
    return null
  }

  return {
    recommendationId,

    hypothesisId: asString(
      data.hypothesis_id,
    ),

    title,

    description: asString(
      data.description,
    ),

    priority: normalizePriority(
      data.priority,
    ),

    evidenceIds: asStringArray(
      data.evidence_ids,
    ),

    requiresHumanApproval: asBoolean(
      data.requires_human_approval,
    ),
  }
}

export function sortRecommendations(
  recommendations: RecommendationItem[],
): RecommendationItem[] {
  return [...recommendations].sort(
    (first, second) => {
      const firstPriority =
        first.priority ?? 6

      const secondPriority =
        second.priority ?? 6

      return (
        firstPriority - secondPriority ||
        first.title.localeCompare(
          second.title,
        ) ||
        first.recommendationId.localeCompare(
          second.recommendationId,
        )
      )
    },
  )
}

export function transformRecommendations(
  input: unknown,
): RecommendationItem[] {
  if (!Array.isArray(input)) {
    return []
  }

  const recommendations = new Map<
    string,
    RecommendationItem
  >()

  for (const item of input) {
    const recommendation =
      transformRecommendation(item)

    if (
      recommendation &&
      !recommendations.has(
        recommendation.recommendationId,
      )
    ) {
      recommendations.set(
        recommendation.recommendationId,
        recommendation,
      )
    }
  }

  return sortRecommendations(
    [...recommendations.values()],
  )
}

/* =====================================================
   3. COMPLETE REMEDIATION EXTRACTION
===================================================== */

export function extractRemediationAnalysis(
  input: unknown,
): RemediationAnalysis {
  const data = asRecord(input)

  if (!data) {
    return {
      recommendations: [],
      hypotheses: [],
      evidence: [],
    }
  }

  const state = asRecord(data.state)

  const rawRecommendations =
    Array.isArray(data.recommendations)
      ? data.recommendations
      : state?.recommendations

  const hypothesisAnalysis =
    extractHypothesisAnalysis(data)

  return {
    recommendations:
      transformRecommendations(
        rawRecommendations,
      ),

    hypotheses:
      hypothesisAnalysis.hypotheses,

    evidence:
      extractEvidence(data),
  }
}

/* =====================================================
   4. REMEDIATION STATISTICS
===================================================== */

export function getRemediationStatistics(
  recommendations: RecommendationItem[],
): RemediationStatistics {
  const total =
    recommendations.length

  const evidenceLinked =
    recommendations.filter(
      (item) =>
        item.evidenceIds.length > 0,
    ).length

  return {
    totalRecommendations: total,

    criticalRecommendations:
      recommendations.filter(
        (item) => item.priority === 1,
      ).length,

    highPriorityRecommendations:
      recommendations.filter(
        isHighPriority,
      ).length,

    mediumPriorityRecommendations:
      recommendations.filter(
        (item) => item.priority === 3,
      ).length,

    lowPriorityRecommendations:
      recommendations.filter(
        (item) => item.priority === 4,
      ).length,

    informationalRecommendations:
      recommendations.filter(
        (item) => item.priority === 5,
      ).length,

    unknownPriorityRecommendations:
      recommendations.filter(
        (item) => item.priority === null,
      ).length,

    approvalRequired:
      recommendations.filter(
        (item) =>
          item.requiresHumanApproval === true,
      ).length,

    approvalNotRequired:
      recommendations.filter(
        (item) =>
          item.requiresHumanApproval === false,
      ).length,

    unknownApproval:
      recommendations.filter(
        (item) =>
          item.requiresHumanApproval === null,
      ).length,

    evidenceLinkedRecommendations:
      evidenceLinked,

    hypothesisLinkedRecommendations:
      recommendations.filter(
        (item) => item.hypothesisId !== null,
      ).length,

    evidenceLinkedRate:
      total > 0
        ? (evidenceLinked / total) * 100
        : null,
  }
}

export function getPriorityDistribution(
  recommendations: RecommendationItem[],
) {
  return PRIORITY_LEVELS.map(
    (priority) => ({
      priority,

      label:
        PRIORITY_DEFINITIONS[priority].label,

      count: recommendations.filter(
        (item) =>
          item.priority === priority,
      ).length,
    }),
  )
}

/* =====================================================
   5. SEARCH AND FILTERING
===================================================== */

export function filterRecommendations(
  recommendations: RecommendationItem[],
  filters: RemediationFilters,
  hypotheses: HypothesisItem[] = [],
): RecommendationItem[] {
  const search =
    filters.search.trim().toLowerCase()

  const hypothesisMap = new Map(
    hypotheses.map((item) => [
      item.hypothesisId,
      item,
    ]),
  )

  return recommendations.filter(
    (item) => {
      const matchesPriority =
        filters.priority === "ALL" ||
        (
          filters.priority === "HIGH_PRIORITY" &&
          isHighPriority(item)
        ) ||
        (
          filters.priority === "UNKNOWN" &&
          item.priority === null
        ) ||
        item.priority === filters.priority

      const matchesApproval =
        filters.approval === "ALL" ||
        (
          filters.approval === "REQUIRED" &&
          item.requiresHumanApproval === true
        ) ||
        (
          filters.approval === "NOT_REQUIRED" &&
          item.requiresHumanApproval === false
        ) ||
        (
          filters.approval === "UNKNOWN" &&
          item.requiresHumanApproval === null
        )

      const matchesHypothesis =
        filters.hypothesisId === "ALL" ||
        item.hypothesisId ===
          filters.hypothesisId

      const hypothesis =
        item.hypothesisId
          ? hypothesisMap.get(
              item.hypothesisId,
            )
          : undefined

      const searchableText = [
        item.recommendationId,
        item.title,
        item.description ?? "",
        item.hypothesisId ?? "",
        getPriorityLabel(item.priority),
        hypothesis?.title ?? "",
        hypothesis?.suspectedService ?? "",
        ...item.evidenceIds,
      ]
        .join(" ")
        .toLowerCase()

      return (
        matchesPriority &&
        matchesApproval &&
        matchesHypothesis &&
        (
          !search ||
          searchableText.includes(search)
        )
      )
    },
  )
}

/* =====================================================
   6. EVIDENCE AND HYPOTHESIS TRACEABILITY
===================================================== */

export function getRecommendationReferences(
  recommendation: RecommendationItem,
  analysis: RemediationAnalysis,
): RecommendationReferences {
  const hypothesis =
    analysis.hypotheses.find(
      (item) =>
        item.hypothesisId ===
        recommendation.hypothesisId,
    ) ?? null

  const evidenceMap = new Map(
    analysis.evidence.map((item) => [
      item.evidenceId,
      item,
    ]),
  )

  const uniqueIds = [
    ...new Set(
      recommendation.evidenceIds,
    ),
  ]

  const evidence = uniqueIds
    .map((id) => evidenceMap.get(id))
    .filter(
      (item): item is EvidenceItem =>
        item !== undefined,
    )

  const missingEvidenceIds =
    uniqueIds.filter(
      (id) => !evidenceMap.has(id),
    )

  return {
    hypothesis,

    hypothesisReferenceMissing:
      recommendation.hypothesisId !== null &&
      hypothesis === null,

    evidence,

    missingEvidenceIds,

    totalReferences:
      uniqueIds.length,

    resolvedReferences:
      evidence.length,

    referenceCoverage:
      uniqueIds.length > 0
        ? (
            evidence.length /
            uniqueIds.length
          ) * 100
        : null,
  }
}

export function getHighestPriorityRecommendation(
  recommendations: RecommendationItem[],
): RecommendationItem | null {
  const validRecommendations =
    recommendations.filter(
      (item) => item.priority !== null,
    )

  return (
    sortRecommendations(
      validRecommendations,
    )[0] ?? null
  )
}

/* =====================================================
   7. HUMAN APPROVAL AND SAFETY
===================================================== */

export function getApprovalLabel(
  value: boolean | null,
): string {
  if (value === true) {
    return "Human Approval Required"
  }

  if (value === false) {
    return "Approval Not Marked as Required"
  }

  return "Approval Requirement Unknown"
}

export function getRecommendationSafetyMessage(
  recommendation: RecommendationItem,
): string {
  if (
    recommendation.requiresHumanApproval === true
  ) {
    return (
      "Human approval is required before " +
      "implementing this recommendation. " +
      "Review the evidence, operational impact " +
      "and rollback requirements."
    )
  }

  if (
    recommendation.requiresHumanApproval === false
  ) {
    return (
      "The backend did not mark approval as " +
      "required. This does not authorize execution. " +
      "Operational review remains necessary."
    )
  }

  return (
    "The approval requirement is unknown. " +
    "Treat this recommendation as requiring " +
    "manual review before implementation."
  )
}

/* =====================================================
   8. PAGINATION
===================================================== */

export function paginateRecommendations(
  recommendations: RecommendationItem[],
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
      recommendations.length /
      safePageSize,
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
    items: recommendations.slice(
      start,
      start + safePageSize,
    ),

    currentPage,

    totalPages,

    totalItems:
      recommendations.length,

    hasPrevious:
      currentPage > 1,

    hasNext:
      currentPage < totalPages,
  }
}

/* =====================================================
   9. REMEDIATION PLAN EXPORT
===================================================== */

export function buildRemediationPlan(
  investigationId: string,
  analysis: RemediationAnalysis,
) {
  const recommendations =
    sortRecommendations(
      analysis.recommendations,
    )

  return {
    plan_version: "1.0.0",

    plan_title:
      "RootTrace AI Remediation Plan",

    investigation_id:
      investigationId,

    exported_at:
      new Date().toISOString(),

    execution_mode:
      "ADVISORY_ONLY",

    automatic_execution:
      false,

    human_review_required:
      true,

    total_recommendations:
      recommendations.length,

    recommendations:
      recommendations.map((item) => {
        const references =
          getRecommendationReferences(
            item,
            analysis,
          )

        return {
          recommendation_id:
            item.recommendationId,

          title:
            item.title,

          description:
            item.description,

          priority:
            item.priority,

          priority_label:
            getPriorityLabel(
              item.priority,
            ),

          hypothesis_id:
            item.hypothesisId,

          hypothesis_title:
            references.hypothesis?.title ??
            null,

          hypothesis_status:
            references.hypothesis?.status ??
            null,

          evidence_ids:
            item.evidenceIds,

          resolved_evidence_ids:
            references.evidence.map(
              (evidence) =>
                evidence.evidenceId,
            ),

          missing_evidence_ids:
            references.missingEvidenceIds,

          evidence_reference_coverage:
            references.referenceCoverage,

          requires_human_approval:
            item.requiresHumanApproval,

          execution_authorized:
            false,
        }
      }),

    limitations: [
      "Recommendations are advisory and require operational review.",
      "Priority is not a probability of successful remediation.",
      "Evidence references do not establish confirmed causality.",
      "No production changes are executed by this exported plan.",
      "Review sensitive operational information before sharing.",
    ],
  }
}

export function downloadRemediationPlan(
  investigationId: string,
  analysis: RemediationAnalysis,
): void {
  const plan =
    buildRemediationPlan(
      investigationId,
      analysis,
    )

  const blob = new Blob(
    [JSON.stringify(plan, null, 2)],
    {
      type: "application/json",
    },
  )

  const url =
    URL.createObjectURL(blob)

  const anchor =
    document.createElement("a")

  const safeId =
    investigationId.replace(
      /[^a-zA-Z0-9_-]/g,
      "_",
    )

  anchor.href = url

  anchor.download =
    `roottrace-remediation-${safeId}.json`

  document.body.appendChild(anchor)

  anchor.click()

  anchor.remove()

  window.setTimeout(
    () => URL.revokeObjectURL(url),
    1000,
  )
}