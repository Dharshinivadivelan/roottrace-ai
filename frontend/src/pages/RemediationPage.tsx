import { useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"

import {
  Wrench,
  ShieldCheck,
  AlertTriangle,
  Fingerprint,
  BrainCircuit,
  Activity,
  Download,
  Search,
  Filter,
  RotateCcw,
  Layers,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Lock,
  Info,
  Link2,
  ListChecks,
} from "lucide-react"

import {
  PageHeader,
  SectionCard,
  MetricCard,
  InvestigationRequired,
} from "@/components/shared"

import {
  useInvestigationStore,
} from "@/stores/investigation.store"

import {
  DEFAULT_REMEDIATION_FILTERS,
  PRIORITY_LEVELS,
  PRIORITY_DEFINITIONS,
  extractRemediationAnalysis,
  getRemediationStatistics,
  getPriorityDistribution,
  filterRecommendations,
  getRecommendationReferences,
  getHighestPriorityRecommendation,
  getPriorityLabel,
  getApprovalLabel,
  getRecommendationSafetyMessage,
  paginateRecommendations,
  downloadRemediationPlan,
  type RecommendationItem,
  type RecommendationPriority,
  type RemediationAnalysis,
  type RemediationFilters,
  type PriorityFilter,
  type ApprovalFilter,
} from "@/components/remediation/remediation-utils"

import {
  formatHypothesisStatus,
} from "@/components/hypotheses/hypothesis-utils"

import {
  getEvidenceDefinition,
} from "@/components/evidence/evidence-utils"

import { ROUTES } from "@/routes/paths"

const INPUT_STYLE =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500"

/* =====================================================
   PRIORITY BADGE
===================================================== */

function PriorityBadge({
  priority,
}: {
  priority: RecommendationPriority | null
}) {
  const style =
    priority === null
      ? "border-slate-700 bg-slate-800 text-slate-400"
      : PRIORITY_DEFINITIONS[priority].style

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${style}`}
    >
      <AlertTriangle className="h-3.5 w-3.5" />

      {getPriorityLabel(priority)}
    </span>
  )
}

/* =====================================================
   APPROVAL BADGE
===================================================== */

function ApprovalBadge({
  required,
}: {
  required: boolean | null
}) {
  const style =
    required === true
      ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
      : "border-slate-700 bg-slate-800 text-slate-400"

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] ${style}`}
    >
      <Lock className="h-3.5 w-3.5" />

      {getApprovalLabel(required)}
    </span>
  )
}

/* =====================================================
   PRIORITY DISTRIBUTION
===================================================== */

function PriorityDistribution({
  recommendations,
  selectedPriority,
  onSelect,
}: {
  recommendations: RecommendationItem[]
  selectedPriority: PriorityFilter
  onSelect: (priority: PriorityFilter) => void
}) {
  const distribution =
    getPriorityDistribution(recommendations)

  const unknownCount =
    recommendations.filter(
      (item) => item.priority === null,
    ).length

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          Recommended action priority distribution
        </p>

        <button
          type="button"
          onClick={() => onSelect("ALL")}
          className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
        >
          Show All
        </button>
      </div>

      <div className="flex h-4 overflow-hidden rounded-full bg-slate-800">
        {distribution.map((item) => {
          if (item.count === 0) {
            return null
          }

          return (
            <div
              key={item.priority}
              title={`${item.label}: ${item.count}`}
              className={
                PRIORITY_DEFINITIONS[item.priority].bar
              }
              style={{
                width: `${(item.count / recommendations.length) * 100}%`,
              }}
            />
          )
        })}

        {unknownCount > 0 && (
          <div
            title={`Unknown: ${unknownCount}`}
            className="bg-slate-500"
            style={{
              width: `${(unknownCount / recommendations.length) * 100}%`,
            }}
          />
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {distribution.map((item) => {
          const definition =
            PRIORITY_DEFINITIONS[item.priority]

          const selected =
            selectedPriority === item.priority

          return (
            <button
              key={item.priority}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                onSelect(
                  selected ? "ALL" : item.priority,
                )
              }
              className={`rounded-xl border p-4 text-left transition-colors ${
                selected
                  ? "border-indigo-500 bg-indigo-500/10"
                  : "border-slate-800 bg-slate-950/40 hover:border-slate-600"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-lg border px-3 py-2 text-sm font-bold ${definition.style}`}
                >
                  P{item.priority}
                </span>

                <span className="text-2xl font-bold text-slate-100">
                  {item.count}
                </span>
              </div>

              <h3 className="mt-4 text-sm font-semibold text-slate-200">
                {item.label}
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                {definition.description}
              </p>
            </button>
          )
        })}
      </div>

      {unknownCount > 0 && (
        <button
          type="button"
          aria-pressed={selectedPriority === "UNKNOWN"}
          onClick={() => onSelect("UNKNOWN")}
          className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400"
        >
          Unknown Priority: {unknownCount}
        </button>
      )}

      <p className="text-xs text-slate-500">
        P1 is the highest recommendation priority.
        Priority does not represent confirmed incident severity.
      </p>
    </div>
  )
}

/* =====================================================
   FILTER PANEL
===================================================== */

function RemediationFilterPanel({
  analysis,
  filters,
  onChange,
}: {
  analysis: RemediationAnalysis
  filters: RemediationFilters
  onChange: (filters: RemediationFilters) => void
}) {
  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />

        <input
          type="search"
          aria-label="Search recommendations"
          placeholder="Search recommendations, services or hypotheses..."
          value={filters.search}
          onChange={(event) =>
            onChange({
              ...filters,
              search: event.target.value,
            })
          }
          className={`${INPUT_STYLE} pl-10`}
        />
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <select
          aria-label="Recommendation priority"
          value={filters.priority}
          onChange={(event) => {
            const value = event.target.value

            const priority =
              value === "ALL" ||
              value === "HIGH_PRIORITY" ||
              value === "UNKNOWN"
                ? value
                : Number(value) as PriorityFilter

            onChange({
              ...filters,
              priority,
            })
          }}
          className={INPUT_STYLE}
        >
          <option value="ALL">
            All Priorities
          </option>

          <option value="HIGH_PRIORITY">
            High Priority (P1 and P2)
          </option>

          {PRIORITY_LEVELS.map((priority) => (
            <option
              key={priority}
              value={priority}
            >
              {getPriorityLabel(priority)}
            </option>
          ))}

          <option value="UNKNOWN">
            Unknown Priority
          </option>
        </select>

        <select
          aria-label="Approval requirement"
          value={filters.approval}
          onChange={(event) =>
            onChange({
              ...filters,
              approval:
                event.target.value as ApprovalFilter,
            })
          }
          className={INPUT_STYLE}
        >
          <option value="ALL">
            All Approval Requirements
          </option>

          <option value="REQUIRED">
            Human Approval Required
          </option>

          <option value="NOT_REQUIRED">
            Approval Not Marked Required
          </option>

          <option value="UNKNOWN">
            Unknown Requirement
          </option>
        </select>

        <select
          aria-label="Related hypothesis"
          value={filters.hypothesisId}
          onChange={(event) =>
            onChange({
              ...filters,
              hypothesisId: event.target.value,
            })
          }
          className={INPUT_STYLE}
        >
          <option value="ALL">
            All Hypotheses
          </option>

          {analysis.hypotheses.map((item) => (
            <option
              key={item.hypothesisId}
              value={item.hypothesisId}
            >
              {item.title}
            </option>
          ))}
        </select>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() =>
            onChange({
              ...DEFAULT_REMEDIATION_FILTERS,
            })
          }
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400 hover:bg-slate-800"
        >
          <RotateCcw className="h-3.5 w-3.5" />

          Reset Filters
        </button>
      </div>
    </div>
  )
}

/* =====================================================
   RECOMMENDATION COLLECTION
===================================================== */

function RecommendationCollection({
  recommendations,
  total,
  selectedId,
  onSelect,
  page,
  onPageChange,
}: {
  recommendations: RecommendationItem[]
  total: number
  selectedId: string | null
  onSelect: (id: string) => void
  page: number
  onPageChange: (page: number) => void
}) {
  const pagination =
    paginateRecommendations(
      recommendations,
      page,
      10,
    )

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-500">
        {recommendations.length} matching recommendations
        out of {total}
      </p>

      {pagination.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">
          <Search className="mx-auto mb-4 h-9 w-9 text-slate-500" />

          <h3 className="text-sm font-semibold text-slate-300">
            No Matching Recommendations
          </h3>

          <p className="mt-2 text-xs text-slate-500">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        pagination.items.map((item) => {
          const selected =
            selectedId === item.recommendationId

          return (
            <button
              key={item.recommendationId}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                onSelect(item.recommendationId)
              }
              className={`w-full rounded-xl border p-4 text-left transition-colors ${
                selected
                  ? "border-indigo-500/70 bg-indigo-500/10"
                  : "border-slate-800 bg-slate-950/40 hover:border-slate-600"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <PriorityBadge
                  priority={item.priority}
                />

                <span className="inline-flex items-center gap-1 text-xs text-indigo-400">
                  Inspect
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>

              <h3 className="mt-4 break-words text-sm font-semibold leading-relaxed text-slate-200">
                {item.title}
              </h3>

              <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-400">
                {item.description ??
                  "No description provided."}
              </p>

              <div className="mt-4">
                <ApprovalBadge
                  required={item.requiresHumanApproval}
                />
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-indigo-500/5 p-3 text-center">
                  <p className="text-lg font-bold text-indigo-400">
                    {item.evidenceIds.length}
                  </p>

                  <p className="text-[10px] text-slate-500">
                    Evidence References
                  </p>
                </div>

                <div className="rounded-lg bg-violet-500/5 p-3 text-center">
                  <p className="text-lg font-bold text-violet-400">
                    {item.hypothesisId ? 1 : 0}
                  </p>

                  <p className="text-[10px] text-slate-500">
                    Hypothesis Reference
                  </p>
                </div>
              </div>
            </button>
          )
        })
      )}

      {pagination.totalItems > 0 && (
        <div className="flex items-center justify-between border-t border-slate-800 pt-4">
          <button
            type="button"
            disabled={!pagination.hasPrevious}
            onClick={() =>
              onPageChange(
                pagination.currentPage - 1,
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />

            Previous
          </button>

          <span className="text-xs text-slate-400">
            Page {pagination.currentPage} of{" "}
            {pagination.totalPages}
          </span>

          <button
            type="button"
            disabled={!pagination.hasNext}
            onClick={() =>
              onPageChange(
                pagination.currentPage + 1,
              )
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 disabled:opacity-40"
          >
            Next

            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  )
}

/* =====================================================
   RECOMMENDATION INSPECTOR
===================================================== */

function RecommendationInspector({
  recommendation,
  analysis,
}: {
  recommendation: RecommendationItem | null
  analysis: RemediationAnalysis
}) {
  if (!recommendation) {
    return (
      <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">
        <Wrench className="mx-auto mb-4 h-10 w-10 text-slate-500" />

        <h3 className="text-sm font-semibold text-slate-300">
          Select a Recommendation
        </h3>

        <p className="mt-2 text-xs text-slate-500">
          Inspect recommended actions and their evidence.
        </p>
      </div>
    )
  }

  const references =
    getRecommendationReferences(
      recommendation,
      analysis,
    )

  return (
    <div className="space-y-6">

      {/* Selected recommendation */}

      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-5">
        <div className="flex flex-wrap gap-2">
          <PriorityBadge
            priority={recommendation.priority}
          />

          <ApprovalBadge
            required={recommendation.requiresHumanApproval}
          />
        </div>

        <h2 className="mt-4 break-words text-lg font-bold text-slate-100">
          {recommendation.title}
        </h2>

        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-400">
          {recommendation.description ??
            "No action description provided."}
        </p>

        <p className="mt-5 break-all border-t border-slate-800 pt-4 font-mono text-[10px] text-slate-500">
          ID: {recommendation.recommendationId}
        </p>
      </div>

      {/* Related hypothesis */}

      <div>
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
          <BrainCircuit className="h-4 w-4 text-violet-400" />

          Related Hypothesis
        </h3>

        {references.hypothesis ? (
          <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-5">
            <span className="rounded-full bg-violet-500/10 px-2.5 py-1 text-[11px] text-violet-400">
              {formatHypothesisStatus(
                references.hypothesis.status,
              )}
            </span>

            <h4 className="mt-4 break-words text-sm font-semibold text-slate-200">
              {references.hypothesis.title}
            </h4>

            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              {references.hypothesis.description ??
                "No description provided."}
            </p>

            <p className="mt-3 break-all text-xs text-slate-500">
              Suspected Service:{" "}
              {references.hypothesis.suspectedService ??
                "N/A"}
            </p>

            <Link
              to="/hypotheses"
              className="mt-4 inline-flex items-center gap-2 text-xs text-violet-400 hover:text-violet-300"
            >
              Open Hypothesis Analysis

              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-700 p-4">
            <p className="text-xs text-slate-400">
              {references.hypothesisReferenceMissing
                ? "The referenced hypothesis could not be resolved."
                : "No specific hypothesis reference was provided."}
            </p>

            {references.hypothesisReferenceMissing && (
              <p className="mt-2 break-all font-mono text-xs text-amber-400">
                {recommendation.hypothesisId}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Evidence reference coverage */}

      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-200">
            <Link2 className="h-4 w-4 text-indigo-400" />

            Evidence Reference Coverage
          </h3>

          <span className="text-xl font-bold text-indigo-400">
            {references.referenceCoverage === null
              ? "N/A"
              : `${references.referenceCoverage.toFixed(1)}%`}
          </span>
        </div>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-500"
            style={{
              width: `${references.referenceCoverage ?? 0}%`,
            }}
          />
        </div>

        <p className="mt-3 text-xs text-slate-400">
          {references.resolvedReferences} of{" "}
          {references.totalReferences} evidence
          references resolved.
        </p>

        <p className="mt-2 text-[11px] text-slate-500">
          Reference coverage does not measure the
          probability of successful remediation.
        </p>
      </div>

      {/* Linked evidence */}

      <div>
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
          <Fingerprint className="h-4 w-4 text-indigo-400" />

          Linked Evidence
        </h3>

        {references.evidence.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-700 p-4 text-xs text-slate-500">
            No linked evidence records could be resolved.
          </p>
        ) : (
          <div className="space-y-3">
            {references.evidence.map((item) => (
              <div
                key={item.evidenceId}
                className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
              >
                <span className="rounded-full bg-indigo-500/10 px-2.5 py-1 text-[11px] text-indigo-400">
                  {getEvidenceDefinition(
                    item.evidenceType,
                  ).label}
                </span>

                <p className="mt-4 break-words text-xs leading-relaxed text-slate-300">
                  {item.description}
                </p>

                <p className="mt-3 break-all text-xs text-slate-500">
                  Source: {item.source ?? "N/A"}
                </p>

                <p className="mt-1 break-all text-xs text-slate-500">
                  Service: {item.service ?? "N/A"}
                </p>

                <p className="mt-3 break-all font-mono text-[10px] text-slate-500">
                  {item.evidenceId}
                </p>
              </div>
            ))}
          </div>
        )}

        <Link
          to="/evidence"
          className="mt-4 inline-flex items-center gap-2 text-xs text-indigo-400 hover:text-indigo-300"
        >
          Open Evidence Explorer

          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Missing evidence references */}

      {references.missingEvidenceIds.length > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <h3 className="text-sm font-semibold text-amber-400">
            Unresolved Evidence References
          </h3>

          {references.missingEvidenceIds.map((id) => (
            <p
              key={id}
              className="mt-3 break-all font-mono text-xs text-slate-400"
            >
              {id}
            </p>
          ))}
        </div>
      )}

      {/* Safety requirements */}

      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-400">
          <ShieldCheck className="h-5 w-5" />

          Human Review and Safety
        </h3>

        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          {getRecommendationSafetyMessage(
            recommendation,
          )}
        </p>

        <div className="mt-4 flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/40 p-3 text-xs text-slate-400">
          <Lock className="h-4 w-4 shrink-0 text-amber-400" />

          Automatic execution is disabled.
        </div>
      </div>
    </div>
  )
}

/* =====================================================
   HUMAN REVIEW CHECKLIST
===================================================== */

function HumanReviewChecklist() {
  const [checked, setChecked] =
    useState<string[]>([])

  const checklist = [
    {
      id: "evidence",
      title: "Review supporting evidence",
      description:
        "Validate the evidence and related hypothesis.",
    },
    {
      id: "impact",
      title: "Assess operational impact",
      description:
        "Identify affected services and potential downtime.",
    },
    {
      id: "rollback",
      title: "Prepare rollback procedures",
      description:
        "Ensure recovery options are available.",
    },
    {
      id: "authorization",
      title: "Obtain operational authorization",
      description:
        "Consult the responsible system owner.",
    },
    {
      id: "validation",
      title: "Plan post-action validation",
      description:
        "Define health checks and success criteria.",
    },
  ]

  const progress =
    (checked.length / checklist.length) * 100

  function toggleItem(id: string) {
    setChecked((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id],
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">
          Manual review preparation
        </p>

        <span className="text-sm font-semibold text-indigo-400">
          {checked.length} / {checklist.length}
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-indigo-500 transition-all"
          style={{
            width: `${progress}%`,
          }}
        />
      </div>

      {checklist.map((item) => {
        const completed =
          checked.includes(item.id)

        return (
          <label
            key={item.id}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 ${
              completed
                ? "border-emerald-500/20 bg-emerald-500/5"
                : "border-slate-800 bg-slate-950/40"
            }`}
          >
            <input
              type="checkbox"
              checked={completed}
              onChange={() => toggleItem(item.id)}
              className="mt-1 h-4 w-4 shrink-0 accent-indigo-500"
            />

            <div>
              <h3 className="text-sm font-medium text-slate-200">
                {item.title}
              </h3>

              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                {item.description}
              </p>
            </div>

            {completed && (
              <CheckCircle2 className="ml-auto h-4 w-4 shrink-0 text-emerald-400" />
            )}
          </label>
        )
      })}

      <div className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

        <p className="text-xs leading-relaxed text-slate-400">
          This checklist is a temporary review aid.
          Checking items does not grant authorization,
          record formal approval or execute any action.
          Checklist selections are not saved.
        </p>
      </div>

      <button
        type="button"
        onClick={() => setChecked([])}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400 hover:bg-slate-800"
      >
        <RotateCcw className="h-3.5 w-3.5" />

        Reset Checklist
      </button>
    </div>
  )
}

/* =====================================================
   MAIN PAGE
===================================================== */

export default function RemediationPage() {
  const result = useInvestigationStore(
    (state) => state.result,
  )

  if (!result) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Intelligent Remediation"
          description="Explore recommended investigation and corrective actions."
          icon={Wrench}
        />

        <InvestigationRequired
          description="Run an investigation to generate evidence-linked remediation recommendations."
        />
      </div>
    )
  }

  return (
    <RemediationDashboard
      key={result.investigation_id}
      investigationId={result.investigation_id}
      investigation={result}
    />
  )
}

/* =====================================================
   REMEDIATION DASHBOARD
===================================================== */

function RemediationDashboard({
  investigationId,
  investigation,
}: {
  investigationId: string
  investigation: unknown
}) {
  const [filters, setFilters] =
    useState<RemediationFilters>({
      ...DEFAULT_REMEDIATION_FILTERS,
    })

  const [selectedId, setSelectedId] =
    useState<string | null>(null)

  const [page, setPage] = useState(1)
  const inspectorRef = useRef<HTMLDivElement>(null)

  const analysis = useMemo(
    () => extractRemediationAnalysis(investigation),
    [investigation],
  )

  const statistics = useMemo(
    () =>
      getRemediationStatistics(
        analysis.recommendations,
      ),
    [analysis],
  )

  const highestPriority = useMemo(
    () =>
      getHighestPriorityRecommendation(
        analysis.recommendations,
      ),
    [analysis],
  )

  const filteredRecommendations = useMemo(
    () =>
      filterRecommendations(
        analysis.recommendations,
        filters,
        analysis.hypotheses,
      ),
    [analysis, filters],
  )

  const pagination =
    paginateRecommendations(
      filteredRecommendations,
      page,
      10,
    )

  const selectedRecommendation =
    pagination.items.find(
      (item) =>
        item.recommendationId === selectedId,
    ) ??
    pagination.items[0] ??
    null

  function updateFilters(
    nextFilters: RemediationFilters,
  ) {
    setFilters(nextFilters)
    setPage(1)
    setSelectedId(null)
  }

  function inspectRecommendation(id: string) {
    setSelectedId(id)
    requestAnimationFrame(() => {
      inspectorRef.current?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
        block: "start",
      })
    })
  }

  function updatePage(nextPage: number) {
    setPage(nextPage)
    setSelectedId(null)
  }

  return (
    <div className="space-y-6">

      {/* Page header */}

      <PageHeader
        title="Intelligent Remediation"
        description="Explore prioritized recommendations, evidence-linked actions and human review requirements."
        icon={Wrench}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to={ROUTES.investigation}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
            >
              <Activity className="h-4 w-4" />

              Investigation
            </Link>

            <button
              type="button"
              disabled={
                analysis.recommendations.length === 0
              }
              onClick={() =>
                downloadRemediationPlan(
                  investigationId,
                  analysis,
                )
              }
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 disabled:opacity-40"
            >
              <Download className="h-4 w-4" />

              Export Plan
            </button>
          </div>
        }
      />

      {/* Overview banner */}

      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-6">
        <div className="flex items-start gap-4">
          <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4">
            <Wrench className="h-8 w-8 text-indigo-400" />
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
              Intelligent Incident Resolution
            </p>

            <h2 className="mt-2 text-xl font-bold text-slate-100">
              Evidence-Driven Remediation Engine
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Prioritized investigation and corrective
              action recommendations generated from
              incident evidence and hypothesis assessments.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">
                Advisory Only
              </span>

              <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs text-amber-400">
                Human Review Required
              </span>

              <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400">
                Automatic Execution Disabled
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Recommendations"
          value={statistics.totalRecommendations}
          icon={Wrench}
          tone="info"
        />

        <MetricCard
          title="High Priority (P1–P2)"
          value={statistics.highPriorityRecommendations}
          icon={AlertTriangle}
          tone="danger"
        />

        <MetricCard
          title="P1 Recommendations"
          value={statistics.criticalRecommendations}
          icon={AlertTriangle}
          tone="warning"
        />

        <MetricCard
          title="Approval Required"
          value={statistics.approvalRequired}
          icon={Lock}
          tone="warning"
        />

        <MetricCard
          title="Evidence References Present"
          value={statistics.evidenceLinkedRecommendations}
          icon={Fingerprint}
          tone="info"
        />

        <MetricCard
          title="Hypothesis References Present"
          value={statistics.hypothesisLinkedRecommendations}
          icon={BrainCircuit}
          tone="info"
        />

        <MetricCard
          title="Evidence Reference Rate"
          value={
            statistics.evidenceLinkedRate === null
              ? "N/A"
              : `${statistics.evidenceLinkedRate.toFixed(1)}%`
          }
          icon={Link2}
          tone="default"
        />

        <MetricCard
          title="Unknown Approval"
          value={statistics.unknownApproval}
          icon={ShieldCheck}
          tone="default"
        />
      </div>

      {/* Safety notice */}

      <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
        <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />

        <div>
          <h3 className="text-sm font-semibold text-amber-400">
            Human-in-the-Loop Remediation
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            RootTrace AI provides advisory recommendations.
            It does not automatically restart services,
            modify databases, change configurations or
            execute production commands. All actions
            require appropriate operational review.
          </p>
        </div>
      </div>

      {/* Highest priority recommendation */}

      {highestPriority && (
        <SectionCard
          title="Highest-Ranked Recommendation"
          description="One of the actions with the highest available priority."
          icon={AlertTriangle}
        >
          <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-5">
            <PriorityBadge
              priority={highestPriority.priority}
            />

            <h3 className="mt-4 text-lg font-semibold text-slate-100">
              {highestPriority.title}
            </h3>

            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-400">
              {highestPriority.description ??
                "No description provided."}
            </p>

            <div className="mt-4">
              <ApprovalBadge
                required={
                  highestPriority.requiresHumanApproval
                }
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setFilters({
                  ...DEFAULT_REMEDIATION_FILTERS,
                })

                setPage(1)

                inspectRecommendation(highestPriority.recommendationId)
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-indigo-500/20 bg-indigo-500/10 px-4 py-2 text-xs text-indigo-400 hover:bg-indigo-500/20"
            >
              Inspect Recommendation

              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </SectionCard>
      )}

      {/* Recommendation workspace */}

      {analysis.recommendations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-12 text-center">
          <Wrench className="mx-auto mb-4 h-10 w-10 text-slate-500" />

          <h3 className="text-lg font-semibold text-slate-200">
            No Recommendations Available
          </h3>

          <p className="mt-3 text-sm text-slate-400">
            The current investigation did not provide
            displayable remediation recommendations.
          </p>
        </div>
      ) : (
        <>
          <SectionCard
            title="Recommendation Priority Distribution"
            description="Explore the relative priority of recommended actions."
            icon={Layers}
          >
            <PriorityDistribution
              recommendations={analysis.recommendations}
              selectedPriority={filters.priority}
              onSelect={(priority) =>
                updateFilters({
                  ...filters,
                  priority,
                })
              }
            />
          </SectionCard>

          <SectionCard
            title="Search and Filter Recommendations"
            description="Find recommended actions by priority, approval requirement or related hypothesis."
            icon={Filter}
          >
            <RemediationFilterPanel
              analysis={analysis}
              filters={filters}
              onChange={updateFilters}
            />
          </SectionCard>

          <div
            id="recommendation-workspace"
            className="grid scroll-mt-6 items-start gap-6 2xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]"
          >
            <SectionCard
              title="Recommended Actions"
              description="Actions ordered by recommendation priority."
              icon={Wrench}
            >
              <RecommendationCollection
                recommendations={filteredRecommendations}
                total={analysis.recommendations.length}
                selectedId={
                  selectedRecommendation?.recommendationId ??
                  null
                }
                onSelect={inspectRecommendation}
                page={page}
                onPageChange={updatePage}
              />
            </SectionCard>

            <div ref={inspectorRef} className="min-w-0 scroll-mt-6">
              <SectionCard
                title="Recommendation Inspector"
                description="Inspect action details, evidence and approval requirements."
                icon={Search}
              >
                <RecommendationInspector
                  recommendation={selectedRecommendation}
                  analysis={analysis}
                />
              </SectionCard>
            </div>
          </div>

          <SectionCard
            title="Human Review Checklist"
            description="Prepare for responsible operational review before implementing recommendations."
            icon={ListChecks}
          >
            <HumanReviewChecklist />
          </SectionCard>
        </>
      )}

      {/* Related modules */}

      <SectionCard
        title="Explore Related Findings"
        description="Review investigation context before taking action."
        icon={Link2}
      >
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              path: "/hypotheses",
              title: "Hypothesis Analysis",
              description:
                "Review alternative explanations.",
              icon: BrainCircuit,
            },
            {
              path: "/evidence",
              title: "Evidence Explorer",
              description:
                "Inspect recommendation evidence.",
              icon: Fingerprint,
            },
            {
              path: "/reports",
              title: "Investigation Reports",
              description:
                "Review the final incident report.",
              icon: ListChecks,
            },
          ].map((item) => {
            const Icon = item.icon

            return (
              <Link
                key={item.path}
                to={item.path}
                className="group flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-4 hover:border-indigo-500/50"
              >
                <div className="rounded-lg bg-indigo-500/10 p-3">
                  <Icon className="h-5 w-5 text-indigo-400" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-slate-200">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-xs text-slate-500">
                    {item.description}
                  </p>
                </div>

                <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-indigo-400" />
              </Link>
            )
          })}
        </div>
      </SectionCard>

      {/* Limitations */}

      <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

        <div>
          <h3 className="text-sm font-semibold text-amber-400">
            Remediation Limitations
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Recommendations are based on available
            investigation findings. Priority labels,
            evidence references and hypothesis assessments
            do not guarantee successful remediation.
            Validate operational conditions and review
            sensitive information before sharing
            exported remediation plans.
          </p>
        </div>
      </div>
    </div>
  )
}
