import { useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"

import {
  BrainCircuit,
  CheckCircle2,
  XCircle,
  CircleHelp,
  AlertTriangle,
  Activity,
  Fingerprint,
  Search,
  Filter,
  RotateCcw,
  Server,
  GitBranch,
  ShieldCheck,
  Info,
  Layers,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileText,
  Link2,
  Clock,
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
  DEFAULT_HYPOTHESIS_FILTERS,
  HYPOTHESIS_STATUSES,
  extractHypothesisAnalysis,
  getHypothesisStatistics,
  getHypothesisServices,
  filterHypotheses,
  getHypothesisEvidence,
  getHypothesisContradictions,
  getContradictionEvidence,
  getAllMissingEvidence,
  formatHypothesisStatus,
  formatHypothesisTime,
  getHypothesisInterpretation,
  paginateHypotheses,
  type HypothesisItem,
  type HypothesisStatus,
  type HypothesisFilter,
  type HypothesisFilters,
  type HypothesisAnalysis,
} from "@/components/hypotheses/hypothesis-utils"

import {
  getEvidenceDefinition,
  type EvidenceItem,
} from "@/components/evidence/evidence-utils"

import { ROUTES } from "@/routes/paths"

/* =====================================================
   STATUS CONFIGURATION
===================================================== */

const STATUS_CONFIG = {
  PROPOSED: {
    icon: CircleHelp,
    style:
      "border-sky-500/20 bg-sky-500/10 text-sky-400",
    bar: "bg-sky-500",
  },

  SUPPORTED: {
    icon: CheckCircle2,
    style:
      "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
    bar: "bg-emerald-500",
  },

  CONTRADICTED: {
    icon: XCircle,
    style:
      "border-rose-500/20 bg-rose-500/10 text-rose-400",
    bar: "bg-rose-500",
  },

  INSUFFICIENT_EVIDENCE: {
    icon: AlertTriangle,
    style:
      "border-amber-500/20 bg-amber-500/10 text-amber-400",
    bar: "bg-amber-500",
  },

  UNKNOWN: {
    icon: CircleHelp,
    style:
      "border-slate-700 bg-slate-800 text-slate-400",
    bar: "bg-slate-500",
  },
}

const INPUT_STYLE =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500"

/* =====================================================
   STATUS BADGE
===================================================== */

function HypothesisBadge({
  status,
}: {
  status: HypothesisStatus
}) {
  const config = STATUS_CONFIG[status]
  const Icon = config.icon

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${config.style}`}
    >
      <Icon className="h-3.5 w-3.5" />

      {formatHypothesisStatus(status)}
    </span>
  )
}

/* =====================================================
   STATUS DISTRIBUTION
===================================================== */

function HypothesisDistribution({
  hypotheses,
  selectedStatus,
  onSelect,
}: {
  hypotheses: HypothesisItem[]
  selectedStatus: HypothesisFilter
  onSelect: (status: HypothesisFilter) => void
}) {
  const distribution = HYPOTHESIS_STATUSES.map(
    (status) => ({
      status,
      count: hypotheses.filter(
        (item) => item.status === status,
      ).length,
    }),
  )

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-400">
          Backend hypothesis assessments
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
        {distribution.map(({ status, count }) => {
          if (count === 0) {
            return null
          }

          return (
            <div
              key={status}
              title={`${formatHypothesisStatus(status)}: ${count}`}
              className={STATUS_CONFIG[status].bar}
              style={{
                width: `${(count / hypotheses.length) * 100}%`,
              }}
            />
          )
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {distribution
          .filter(
            ({ status, count }) =>
              status !== "UNKNOWN" || count > 0,
          )
          .map(({ status, count }) => {
            const config = STATUS_CONFIG[status]
            const Icon = config.icon

            const selected =
              selectedStatus === status

            return (
              <button
                key={status}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  onSelect(
                    selected ? "ALL" : status,
                  )
                }
                className={`rounded-xl border p-4 text-left transition-colors ${
                  selected
                    ? "border-indigo-500 bg-indigo-500/10"
                    : "border-slate-800 bg-slate-950/40 hover:border-slate-600"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`rounded-lg border p-2.5 ${config.style}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <span className="text-2xl font-bold text-slate-100">
                    {count}
                  </span>
                </div>

                <h3 className="mt-4 text-sm font-semibold text-slate-200">
                  {formatHypothesisStatus(status)}
                </h3>
              </button>
            )
          })}
      </div>

      <p className="text-xs text-slate-500">
        Select a status to filter hypotheses.
        Supported hypotheses are not necessarily
        confirmed root causes.
      </p>
    </div>
  )
}

/* =====================================================
   FILTER PANEL
===================================================== */

function HypothesisFilterPanel({
  hypotheses,
  filters,
  onChange,
}: {
  hypotheses: HypothesisItem[]
  filters: HypothesisFilters
  onChange: (filters: HypothesisFilters) => void
}) {
  const services =
    getHypothesisServices(hypotheses)

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />

        <input
          type="search"
          aria-label="Search hypotheses"
          placeholder="Search hypotheses, services or reasoning..."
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

      <div className="grid gap-3 sm:grid-cols-2">
        <select
          aria-label="Hypothesis status"
          value={filters.status}
          onChange={(event) =>
            onChange({
              ...filters,
              status: event.target
                .value as HypothesisFilter,
            })
          }
          className={INPUT_STYLE}
        >
          <option value="ALL">
            All Statuses
          </option>

          {HYPOTHESIS_STATUSES.map((status) => (
            <option key={status} value={status}>
              {formatHypothesisStatus(status)}
            </option>
          ))}
        </select>

        <select
          aria-label="Suspected service"
          value={filters.service}
          onChange={(event) =>
            onChange({
              ...filters,
              service: event.target.value,
            })
          }
          className={INPUT_STYLE}
        >
          <option value="ALL">
            All Services
          </option>

          {services.map((service) => (
            <option key={service} value={service}>
              {service}
            </option>
          ))}
        </select>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() =>
            onChange({
              ...DEFAULT_HYPOTHESIS_FILTERS,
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
   HYPOTHESIS COLLECTION
===================================================== */

function HypothesisCollection({
  hypotheses,
  total,
  selectedId,
  onSelect,
  page,
  onPageChange,
}: {
  hypotheses: HypothesisItem[]
  total: number
  selectedId: string | null
  onSelect: (id: string) => void
  page: number
  onPageChange: (page: number) => void
}) {
  const pagination =
    paginateHypotheses(hypotheses, page, 10)

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-500">
        {hypotheses.length} matching hypotheses
        out of {total}
      </p>

      {pagination.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">
          <Search className="mx-auto mb-4 h-9 w-9 text-slate-500" />

          <h3 className="text-sm font-semibold text-slate-300">
            No Matching Hypotheses
          </h3>

          <p className="mt-2 text-xs text-slate-500">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        pagination.items.map((item) => {
          const selected =
            selectedId === item.hypothesisId

          return (
            <button
              key={item.hypothesisId}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                onSelect(item.hypothesisId)
              }
              className={`w-full rounded-xl border p-4 text-left transition-colors ${
                selected
                  ? "border-indigo-500/70 bg-indigo-500/10"
                  : "border-slate-800 bg-slate-950/40 hover:border-slate-600"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <HypothesisBadge
                  status={item.status}
                />

                <span className="inline-flex items-center gap-1.5 text-xs text-indigo-400">
                  Inspect
                  <ArrowRight className="h-4 w-4" />
                </span>
              </div>

              <h3 className="mt-4 break-words text-sm font-semibold leading-relaxed text-slate-200">
                {item.title}
              </h3>

              {item.description && (
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-400">
                  {item.description}
                </p>
              )}

              <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                <Server className="h-4 w-4 shrink-0 text-indigo-400" />

                <span className="break-all">
                  {item.suspectedService ??
                    "No specific service"}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2">
                <div className="rounded-lg bg-emerald-500/5 p-2 text-center">
                  <p className="text-lg font-bold text-emerald-400">
                    {item.supportingEvidenceIds.length}
                  </p>

                  <p className="text-[10px] text-slate-500">
                    Supporting
                  </p>
                </div>

                <div className="rounded-lg bg-rose-500/5 p-2 text-center">
                  <p className="text-lg font-bold text-rose-400">
                    {item.opposingEvidenceIds.length}
                  </p>

                  <p className="text-[10px] text-slate-500">
                    Opposing
                  </p>
                </div>

                <div className="rounded-lg bg-amber-500/5 p-2 text-center">
                  <p className="text-lg font-bold text-amber-400">
                    {item.missingEvidence.length}
                  </p>

                  <p className="text-[10px] text-slate-500">
                    Missing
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
   EVIDENCE RECORD
===================================================== */

function EvidenceReference({
  evidence,
}: {
  evidence: EvidenceItem
}) {
  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950/40 p-4">
      <div className="flex items-center gap-2">
        <Fingerprint className="h-4 w-4 shrink-0 text-indigo-400" />

        <span className="text-xs font-medium text-indigo-400">
          {getEvidenceDefinition(
            evidence.evidenceType,
          ).label}
        </span>
      </div>

      <p className="mt-3 break-words text-xs leading-relaxed text-slate-300">
        {evidence.description}
      </p>

      <p className="mt-3 break-all text-[11px] text-slate-500">
        Source: {evidence.source ?? "N/A"}
      </p>

      <p className="mt-1 break-all text-[11px] text-slate-500">
        Service: {evidence.service ?? "N/A"}
      </p>

      <p className="mt-2 break-all font-mono text-[10px] text-slate-500">
        ID: {evidence.evidenceId}
      </p>
    </div>
  )
}

/* =====================================================
   EVIDENCE COMPARISON
===================================================== */

function EvidenceComparison({
  hypothesis,
  evidence,
}: {
  hypothesis: HypothesisItem
  evidence: EvidenceItem[]
}) {
  const analysis =
    getHypothesisEvidence(hypothesis, evidence)

  const supporting =
    hypothesis.supportingEvidenceIds.length

  const opposing =
    hypothesis.opposingEvidenceIds.length

  const total = supporting + opposing

  const missingIds = [
    ...new Set([
      ...analysis.missingSupportingIds,
      ...analysis.missingOpposingIds,
    ]),
  ]

  return (
    <div className="space-y-5">
      <h3 className="text-sm font-semibold text-slate-200">
        Supporting vs Opposing Evidence
      </h3>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
          <CheckCircle2 className="h-5 w-5 text-emerald-400" />

          <p className="mt-3 text-2xl font-bold text-emerald-400">
            {supporting}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Supporting References
          </p>
        </div>

        <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4">
          <XCircle className="h-5 w-5 text-rose-400" />

          <p className="mt-3 text-2xl font-bold text-rose-400">
            {opposing}
          </p>

          <p className="mt-1 text-xs text-slate-400">
            Opposing References
          </p>
        </div>
      </div>

      <div className="flex h-3 overflow-hidden rounded-full bg-slate-800">
        {total > 0 && (
          <>
            <div
              className="bg-emerald-500"
              style={{
                width: `${(supporting / total) * 100}%`,
              }}
            />

            <div
              className="bg-rose-500"
              style={{
                width: `${(opposing / total) * 100}%`,
              }}
            />
          </>
        )}
      </div>

      <p className="text-xs text-slate-500">
        Reference counts do not measure evidence
        strength or hypothesis probability.
      </p>

      {/* Reference coverage */}

      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-indigo-400" />

            <h4 className="text-sm font-semibold text-slate-200">
              Evidence Reference Coverage
            </h4>
          </div>

          <span className="text-xl font-bold text-indigo-400">
            {analysis.referenceCoverage === null
              ? "N/A"
              : `${analysis.referenceCoverage.toFixed(1)}%`}
          </span>
        </div>

        <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-indigo-500"
            style={{
              width: `${analysis.referenceCoverage ?? 0}%`,
            }}
          />
        </div>

        <p className="mt-3 text-xs text-slate-400">
          {analysis.resolvedReferences} of{" "}
          {analysis.totalReferences} unique
          references resolved.
        </p>

        <p className="mt-2 text-[11px] text-slate-500">
          This measures reference availability,
          not AI confidence.
        </p>
      </div>

      {/* Supporting evidence */}

      <div className="space-y-3">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-emerald-400">
          <CheckCircle2 className="h-4 w-4" />

          Supporting Evidence
        </h4>

        {analysis.supportingEvidence.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-700 p-4 text-xs text-slate-500">
            No supporting evidence records resolved.
          </p>
        ) : (
          analysis.supportingEvidence.map((item) => (
            <EvidenceReference
              key={item.evidenceId}
              evidence={item}
            />
          ))
        )}
      </div>

      {/* Opposing evidence */}

      <div className="space-y-3">
        <h4 className="flex items-center gap-2 text-sm font-semibold text-rose-400">
          <XCircle className="h-4 w-4" />

          Opposing Evidence
        </h4>

        {analysis.opposingEvidence.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-700 p-4 text-xs text-slate-500">
            No opposing evidence records resolved.
            Absence of opposing evidence does not
            establish correctness.
          </p>
        ) : (
          analysis.opposingEvidence.map((item) => (
            <EvidenceReference
              key={item.evidenceId}
              evidence={item}
            />
          ))
        )}
      </div>

      {/* Missing references */}

      {missingIds.length > 0 && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <h4 className="text-sm font-semibold text-amber-400">
            Unresolved Evidence References
          </h4>

          {missingIds.map((id) => (
            <p
              key={id}
              className="mt-2 break-all font-mono text-xs text-slate-400"
            >
              {id}
            </p>
          ))}
        </div>
      )}

      {/* Overlapping evidence */}

      {analysis.overlappingEvidenceIds.length > 0 && (
        <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4">
          <h4 className="text-sm font-semibold text-rose-400">
            Overlapping Evidence References
          </h4>

          <p className="mt-2 text-xs text-slate-400">
            The following evidence is referenced
            as both supporting and opposing.
          </p>

          {analysis.overlappingEvidenceIds.map((id) => (
            <p
              key={id}
              className="mt-2 break-all font-mono text-xs text-slate-400"
            >
              {id}
            </p>
          ))}
        </div>
      )}

      <Link
        to="/evidence"
        className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/20 bg-indigo-500/5 px-4 py-2 text-xs text-indigo-400 hover:bg-indigo-500/10"
      >
        <Fingerprint className="h-4 w-4" />

        Open Evidence Explorer

        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  )
}

/* =====================================================
   HYPOTHESIS INSPECTOR
===================================================== */

function HypothesisInspector({
  hypothesis,
  analysis,
}: {
  hypothesis: HypothesisItem | null
  analysis: HypothesisAnalysis
}) {
  if (!hypothesis) {
    return (
      <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">
        <BrainCircuit className="mx-auto mb-4 h-10 w-10 text-slate-500" />

        <h3 className="text-sm font-semibold text-slate-300">
          Select a Hypothesis
        </h3>

        <p className="mt-2 text-xs text-slate-500">
          Inspect reasoning, evidence and
          verification results.
        </p>
      </div>
    )
  }

  const contradictions =
    getHypothesisContradictions(
      hypothesis.hypothesisId,
      analysis.contradictions,
    )

  return (
    <div className="space-y-6">
      {/* Selected hypothesis */}

      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-5">
        <HypothesisBadge status={hypothesis.status} />

        <h2 className="mt-4 break-words text-lg font-bold text-slate-100">
          {hypothesis.title}
        </h2>

        <p className="mt-3 break-words text-sm leading-relaxed text-slate-400">
          {hypothesis.description ??
            "No description provided."}
        </p>

        <div className="mt-5 space-y-3 border-t border-slate-800 pt-4">
          <div className="flex items-start gap-2 text-xs text-slate-400">
            <Server className="h-4 w-4 shrink-0 text-indigo-400" />

            <span className="break-all">
              Suspected Service:{" "}
              {hypothesis.suspectedService ?? "N/A"}
            </span>
          </div>

          <div className="flex items-start gap-2 text-xs text-slate-400">
            <Clock className="h-4 w-4 shrink-0 text-sky-400" />

            <span>
              Created:{" "}
              {formatHypothesisTime(
                hypothesis.createdAt,
              )}
            </span>
          </div>

          <p className="break-all font-mono text-[10px] text-slate-500">
            ID: {hypothesis.hypothesisId}
          </p>
        </div>
      </div>

      {/* Backend reasoning */}

      <div>
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
          <BrainCircuit className="h-4 w-4 text-violet-400" />

          Investigation Reasoning
        </h3>

        <div className="rounded-xl border border-violet-500/20 bg-violet-500/5 p-5">
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300">
            {hypothesis.reasoning ??
              "No textual reasoning was provided by the backend."}
          </p>

          <p className="mt-4 text-[11px] text-slate-500">
            Reasoning is displayed from the
            recorded hypothesis assessment.
          </p>
        </div>
      </div>

      {/* Evidence comparison */}

      <EvidenceComparison
        hypothesis={hypothesis}
        evidence={analysis.evidence}
      />

      {/* Missing evidence */}

      <div>
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-amber-400">
          <AlertTriangle className="h-4 w-4" />

          Missing Evidence Requirements

          <span className="rounded-full bg-amber-500/10 px-2 py-1 text-[10px]">
            {hypothesis.missingEvidence.length}
          </span>
        </h3>

        {hypothesis.missingEvidence.length === 0 ? (
          <p className="rounded-lg border border-slate-800 p-4 text-xs text-slate-500">
            No additional evidence requirements
            were recorded for this hypothesis.
          </p>
        ) : (
          <div className="space-y-3">
            {hypothesis.missingEvidence.map(
              (item, index) => (
                <div
                  key={item}
                  className="flex items-start gap-3 rounded-lg border border-amber-500/20 bg-amber-500/5 p-4"
                >
                  <span className="rounded-md bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-400">
                    {index + 1}
                  </span>

                  <p className="break-words text-xs leading-relaxed text-slate-300">
                    {item}
                  </p>
                </div>
              ),
            )}
          </div>
        )}
      </div>

      {/* Contradictions */}

      <div>
        <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
          <GitBranch className="h-4 w-4 text-rose-400" />

          Contradiction Analysis
        </h3>

        {contradictions.length === 0 ? (
          <div className="rounded-lg border border-slate-800 p-4">
            <p className="text-xs text-slate-400">
              No contradictions recorded for
              this hypothesis.
            </p>

            <p className="mt-2 text-xs text-slate-500">
              This does not independently confirm
              the hypothesis.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {contradictions.map((item) => {
              const relatedEvidence =
                getContradictionEvidence(
                  item,
                  analysis.evidence,
                )

              return (
                <div
                  key={item.contradictionId}
                  className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4"
                >
                  <p className="break-words text-sm leading-relaxed text-slate-300">
                    {item.description}
                  </p>

                  <p className="mt-3 text-xs text-slate-500">
                    Resolved evidence:{" "}
                    {relatedEvidence.length} /{" "}
                    {item.evidenceIds.length}
                  </p>

                  <div className="mt-4 space-y-3">
                    {relatedEvidence.map((evidence) => (
                      <EvidenceReference
                        key={evidence.evidenceId}
                        evidence={evidence}
                      />
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Interpretation */}

      <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

        <div>
          <h3 className="text-sm font-semibold text-amber-400">
            Verification Interpretation
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {getHypothesisInterpretation(
              hypothesis.status,
            )}
          </p>
        </div>
      </div>
    </div>
  )
}

/* =====================================================
   INVESTIGATION INFORMATION GAPS
===================================================== */

function InformationGaps({
  analysis,
}: {
  analysis: HypothesisAnalysis
}) {
  const hypothesisGaps =
    getAllMissingEvidence(analysis.hypotheses)

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-200">
            Hypothesis Evidence Gaps
          </h3>

          <span className="text-xl font-bold text-amber-400">
            {hypothesisGaps.length}
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {hypothesisGaps.length === 0 ? (
            <p className="text-xs text-slate-500">
              No hypothesis evidence gaps recorded.
            </p>
          ) : (
            hypothesisGaps.map((item) => (
              <div
                key={item}
                className="flex items-start gap-2 text-xs leading-relaxed text-slate-400"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

                <span className="break-words">
                  {item}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-200">
            Investigation-Level Missing Information
          </h3>

          <span className="text-xl font-bold text-sky-400">
            {analysis.missingInformation.length}
          </span>
        </div>

        <div className="mt-4 space-y-3">
          {analysis.missingInformation.length === 0 ? (
            <p className="text-xs leading-relaxed text-slate-500">
              No investigation-level missing
              information was recorded. Individual
              hypotheses may still require
              additional evidence.
            </p>
          ) : (
            analysis.missingInformation.map((item) => (
              <div
                key={item}
                className="flex items-start gap-2 text-xs leading-relaxed text-slate-400"
              >
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />

                <span className="break-words">
                  {item}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

/* =====================================================
   MAIN PAGE
===================================================== */

export default function HypothesisAnalysisPage() {
  const result = useInvestigationStore(
    (state) => state.result,
  )

  if (!result) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Hypothesis Analysis"
          description="Explore generated hypotheses and evidence-based verification."
          icon={BrainCircuit}
        />

        <InvestigationRequired
          description="Run an investigation to explore hypotheses, reasoning and verification results."
        />
      </div>
    )
  }

  return (
    <HypothesisDashboard
      key={result.investigation_id}
      investigation={result}
    />
  )
}

/* =====================================================
   DASHBOARD
===================================================== */

function HypothesisDashboard({
  investigation,
}: {
  investigation: unknown
}) {
  const [filters, setFilters] =
    useState<HypothesisFilters>({
      ...DEFAULT_HYPOTHESIS_FILTERS,
    })

  const [selectedId, setSelectedId] =
    useState<string | null>(null)

  const [page, setPage] = useState(1)
  const inspectorRef = useRef<HTMLDivElement>(null)

  const analysis = useMemo(
    () => extractHypothesisAnalysis(investigation),
    [investigation],
  )

  const statistics = useMemo(
    () =>
      getHypothesisStatistics(
        analysis.hypotheses,
        analysis.contradictions,
      ),
    [analysis],
  )

  const filteredHypotheses = useMemo(
    () =>
      filterHypotheses(
        analysis.hypotheses,
        filters,
      ),
    [analysis.hypotheses, filters],
  )

  const pagination =
    paginateHypotheses(
      filteredHypotheses,
      page,
      10,
    )

  const selectedHypothesis =
    pagination.items.find(
      (item) =>
        item.hypothesisId === selectedId,
    ) ??
    pagination.items[0] ??
    null

  function updateFilters(
    nextFilters: HypothesisFilters,
  ) {
    setFilters(nextFilters)
    setPage(1)
    setSelectedId(null)
  }

  function inspectHypothesis(id: string) {
    setSelectedId(id)
    window.requestAnimationFrame(() => {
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
      <PageHeader
        title="Hypothesis Analysis"
        description="Explore generated explanations, supporting evidence, contradictions and verification outcomes."
        icon={BrainCircuit}
        actions={
          <Link
            to={ROUTES.investigation}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            <Activity className="h-4 w-4" />

            Investigation
          </Link>
        }
      />

      {/* Overview banner */}

      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-6">
        <div className="flex items-start gap-4">
          <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4">
            <BrainCircuit className="h-8 w-8 text-indigo-400" />
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
              Evidence-Based Reasoning
            </p>

            <h2 className="mt-2 text-xl font-bold text-slate-100">
              Intelligent Hypothesis Verification
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Examine alternative incident explanations,
              evidence relationships and unresolved
              investigation questions.
            </p>
          </div>
        </div>
      </div>

      {/* Metrics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Hypotheses"
          value={statistics.totalHypotheses}
          icon={BrainCircuit}
          tone="info"
        />

        <MetricCard
          title="Supported"
          value={statistics.supportedHypotheses}
          icon={CheckCircle2}
          tone="success"
        />

        <MetricCard
          title="Contradicted"
          value={statistics.contradictedHypotheses}
          icon={XCircle}
          tone="danger"
        />

        <MetricCard
          title="Unresolved"
          value={statistics.unresolvedHypotheses}
          icon={AlertTriangle}
          tone="warning"
        />

        <MetricCard
          title="Proposed"
          value={statistics.proposedHypotheses}
          icon={CircleHelp}
          tone="info"
        />

        <MetricCard
          title="Insufficient Evidence"
          value={statistics.insufficientEvidence}
          icon={AlertTriangle}
          tone="warning"
        />

        <MetricCard
          title="Suspected Services"
          value={statistics.uniqueServices}
          icon={Server}
          tone="default"
        />

        <MetricCard
          title="Recorded Contradictions"
          value={statistics.totalContradictions}
          icon={GitBranch}
          tone="danger"
        />
      </div>

      {/* Unresolved hypothesis warning */}

      {statistics.unresolvedHypotheses > 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

          <div>
            <h3 className="text-sm font-semibold text-amber-400">
              Unresolved Investigation Hypotheses
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              {statistics.unresolvedHypotheses}{" "}
              hypotheses remain proposed or have
              insufficient evidence. Additional
              operational information may be
              required before confirming a diagnosis.
            </p>
          </div>
        </div>
      )}

      {statistics.unknownHypotheses > 0 && (
        <div className="rounded-xl border border-slate-700 p-4 text-xs text-slate-400">
          {statistics.unknownHypotheses} hypotheses
          have unrecognized statuses and require review.
        </div>
      )}

      {/* Empty state */}

      {analysis.hypotheses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-12 text-center">
          <BrainCircuit className="mx-auto mb-4 h-10 w-10 text-slate-500" />

          <h3 className="text-lg font-semibold text-slate-200">
            No Valid Hypotheses Available
          </h3>

          <p className="mt-3 text-sm text-slate-400">
            The current investigation did not
            provide displayable hypothesis records.
          </p>
        </div>
      ) : (
        <>
          <SectionCard
            title="Hypothesis Status Distribution"
            description="Review the classification of generated explanations."
            icon={Layers}
          >
            <HypothesisDistribution
              hypotheses={analysis.hypotheses}
              selectedStatus={filters.status}
              onSelect={(status) =>
                updateFilters({
                  ...filters,
                  status,
                })
              }
            />
          </SectionCard>

          <SectionCard
            title="Search and Filter Hypotheses"
            description="Find hypotheses by status, service or content."
            icon={Filter}
          >
            <HypothesisFilterPanel
              hypotheses={analysis.hypotheses}
              filters={filters}
              onChange={updateFilters}
            />
          </SectionCard>

          <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <SectionCard
              title="Generated Hypotheses"
              description="Select an explanation to inspect its assessment."
              icon={BrainCircuit}
            >
              <HypothesisCollection
                hypotheses={filteredHypotheses}
                total={analysis.hypotheses.length}
                selectedId={
                  selectedHypothesis?.hypothesisId ??
                  null
                }
                onSelect={inspectHypothesis}
                page={page}
                onPageChange={updatePage}
              />
            </SectionCard>

            <div ref={inspectorRef} className="min-w-0 scroll-mt-6">
              <SectionCard
                title="Hypothesis Inspector"
                description="Inspect reasoning, evidence and verification results."
                icon={Search}
              >
                <HypothesisInspector
                  hypothesis={selectedHypothesis}
                  analysis={analysis}
                />
              </SectionCard>
            </div>
          </div>
        </>
      )}

      {/* Information gaps */}

      <SectionCard
        title="Investigation Information Gaps"
        description="Review additional evidence and information requirements."
        icon={AlertTriangle}
      >
        <InformationGaps analysis={analysis} />
      </SectionCard>

      {/* Related modules */}

      <SectionCard
        title="Explore Related Findings"
        description="Continue reviewing investigation context."
        icon={Link2}
      >
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              path: "/evidence",
              title: "Evidence Explorer",
              description:
                "Inspect original evidence records.",
              icon: Fingerprint,
            },
            {
              path: "/agents",
              title: "AI Agents",
              description:
                "Review agent execution activity.",
              icon: BrainCircuit,
            },
            {
              path: "/remediation",
              title: "Remediation",
              description:
                "Review recommended next actions.",
              icon: FileText,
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
        <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />

        <div>
          <h3 className="text-sm font-semibold text-amber-400">
            Reasoning and Verification Limitations
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Hypothesis statuses reflect recorded
            backend assessments. Supporting evidence,
            reference coverage and absence of
            contradictions do not establish confirmed
            causality. Hypotheses may require additional
            telemetry, operational checks and human
            validation before corrective action.
          </p>
        </div>
      </div>
    </div>
  )
}