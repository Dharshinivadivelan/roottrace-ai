import { useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"

import {
  Fingerprint,
  Database,
  Activity,
  Network,
  GitBranch,
  AlertTriangle,
  BrainCircuit,
  Search,
  Filter,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  FileJson,
  Download,
  Link2,
  ShieldCheck,
  Info,
  Layers,
  Server,
  ArrowRight,
  CircleHelp,
  FileText,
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
  EVIDENCE_DEFINITIONS,
  DEFAULT_EVIDENCE_FILTERS,
  extractEvidence,
  extractEvidenceHypotheses,
  getEvidenceStatistics,
  getEvidenceDefinition,
  getEvidenceServices,
  getEvidenceTraceIds,
  getEvidenceSources,
  filterEvidence,
  getEvidenceDetails,
  getLinkedHypotheses,
  getEvidenceInterpretation,
  formatEvidenceValue,
  formatEvidenceTime,
  formatEvidenceLabel,
  paginateEvidence,
  type EvidenceItem,
  type EvidenceType,
  type EvidenceFilter,
  type EvidenceFilters,
} from "@/components/evidence/evidence-utils"

import { ROUTES } from "@/routes/paths"

/* =====================================================
   EVIDENCE CONFIGURATION
===================================================== */

const EVIDENCE_ICONS = {
  LOG: FileText,
  TRACE: Activity,
  GRAPH: Network,
  FAILURE_PROPAGATION: GitBranch,
  ROOT_CAUSE: Fingerprint,
  ML_ANOMALY: BrainCircuit,
  UNKNOWN: CircleHelp,
}

const EVIDENCE_COLORS: Record<
  EvidenceType,
  string
> = {
  LOG: "border-sky-500/20 bg-sky-500/10 text-sky-400",

  TRACE:
    "border-indigo-500/20 bg-indigo-500/10 text-indigo-400",

  GRAPH:
    "border-violet-500/20 bg-violet-500/10 text-violet-400",

  FAILURE_PROPAGATION:
    "border-rose-500/20 bg-rose-500/10 text-rose-400",

  ROOT_CAUSE:
    "border-amber-500/20 bg-amber-500/10 text-amber-400",

  ML_ANOMALY:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",

  UNKNOWN:
    "border-slate-700 bg-slate-800 text-slate-400",
}

const EVIDENCE_BAR_COLORS: Record<
  EvidenceType,
  string
> = {
  LOG: "bg-sky-500",
  TRACE: "bg-indigo-500",
  GRAPH: "bg-violet-500",
  FAILURE_PROPAGATION: "bg-rose-500",
  ROOT_CAUSE: "bg-amber-500",
  ML_ANOMALY: "bg-emerald-500",
  UNKNOWN: "bg-slate-500",
}

const INPUT_STYLE =
  "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500"

/* =====================================================
   EVIDENCE BADGE
===================================================== */

function EvidenceBadge({
  type,
}: {
  type: EvidenceType
}) {
  const Icon = EVIDENCE_ICONS[type]

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${EVIDENCE_COLORS[type]}`}
    >
      <Icon className="h-3.5 w-3.5" />

      {getEvidenceDefinition(type).label}
    </span>
  )
}

/* =====================================================
   EVIDENCE EXPORT
===================================================== */

function downloadEvidence(
  evidence: EvidenceItem,
) {
  const payload = {
    evidence_id: evidence.evidenceId,
    evidence_type: evidence.evidenceType,
    source: evidence.source,
    description: evidence.description,
    service: evidence.service,
    trace_id: evidence.traceId,
    details: evidence.details,
    created_at: evidence.createdAt,
  }

  const blob = new Blob(
    [JSON.stringify(payload, null, 2)],
    {
      type: "application/json",
    },
  )

  const url = URL.createObjectURL(blob)

  const anchor =
    document.createElement("a")

  const safeId = evidence.evidenceId.replace(
    /[^a-zA-Z0-9_-]/g,
    "_",
  )

  anchor.href = url

  anchor.download =
    `roottrace-evidence-${safeId}.json`

  document.body.appendChild(anchor)

  anchor.click()

  anchor.remove()

  window.setTimeout(
    () => URL.revokeObjectURL(url),
    1000,
  )
}

/* =====================================================
   EVIDENCE DISTRIBUTION
===================================================== */

function EvidenceDistribution({
  evidence,
  selectedType,
  onSelectType,
}: {
  evidence: EvidenceItem[]
  selectedType: EvidenceFilter
  onSelectType: (
    type: EvidenceFilter,
  ) => void
}) {
  const statistics =
    getEvidenceStatistics(evidence)

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          Evidence classification distribution
        </p>

        <button
          type="button"
          onClick={() =>
            onSelectType("ALL")
          }
          className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
        >
          Show All
        </button>
      </div>

      <div className="flex h-4 overflow-hidden rounded-full bg-slate-800">
        {EVIDENCE_DEFINITIONS.map(
          (definition) => {
            const count =
              statistics.typeCounts[
                definition.type
              ]

            const percentage =
              evidence.length > 0
                ? (
                    count /
                    evidence.length
                  ) * 100
                : 0

            if (count === 0) {
              return null
            }

            return (
              <div
                key={definition.type}
                title={`${definition.label}: ${count}`}
                className={
                  EVIDENCE_BAR_COLORS[
                    definition.type
                  ]
                }
                style={{
                  width: `${percentage}%`,
                }}
              />
            )
          },
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {EVIDENCE_DEFINITIONS.filter(
          (definition) =>
            definition.type !== "UNKNOWN" ||
            statistics.typeCounts.UNKNOWN > 0,
        ).map((definition) => {
          const count =
            statistics.typeCounts[
              definition.type
            ]

          const Icon =
            EVIDENCE_ICONS[
              definition.type
            ]

          const selected =
            selectedType === definition.type

          return (
            <button
              key={definition.type}
              type="button"
              aria-pressed={selected}
              onClick={() =>
                onSelectType(
                  selected
                    ? "ALL"
                    : definition.type,
                )
              }
              className={`rounded-xl border p-4 text-left transition-colors ${
                selected
                  ? "border-indigo-500 bg-indigo-500/10"
                  : "border-slate-800 bg-slate-950/40 hover:border-slate-600"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div
                  className={`rounded-lg border p-2.5 ${EVIDENCE_COLORS[definition.type]}`}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <span className="text-2xl font-bold text-slate-100">
                  {count}
                </span>
              </div>

              <h3 className="mt-4 text-sm font-semibold text-slate-200">
                {definition.label}
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                {definition.description}
              </p>
            </button>
          )
        })}
      </div>

      <p className="text-xs text-slate-500">
        Select an evidence category to filter
        the evidence collection.
      </p>
    </div>
  )
}

/* =====================================================
   EVIDENCE FILTERS
===================================================== */

function EvidenceFilterPanel({
  evidence,
  filters,
  onChange,
}: {
  evidence: EvidenceItem[]
  filters: EvidenceFilters
  onChange: (
    filters: EvidenceFilters,
  ) => void
}) {
  const services =
    getEvidenceServices(evidence)

  const traces =
    getEvidenceTraceIds(evidence)

  const sources =
    getEvidenceSources(evidence)

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />

        <input
          type="search"
          aria-label="Search evidence"
          placeholder="Search evidence, services, descriptions or details..."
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

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <select
          aria-label="Evidence type"
          value={filters.type}
          onChange={(event) =>
            onChange({
              ...filters,
              type: event.target
                .value as EvidenceFilter,
            })
          }
          className={INPUT_STYLE}
        >
          <option value="ALL">
            All Evidence Types
          </option>

          {EVIDENCE_DEFINITIONS.map(
            (definition) => (
              <option
                key={definition.type}
                value={definition.type}
              >
                {definition.label}
              </option>
            ),
          )}
        </select>

        <select
          aria-label="Evidence service"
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
            <option
              key={service}
              value={service}
            >
              {service}
            </option>
          ))}
        </select>

        <select
          aria-label="Evidence trace"
          value={filters.traceId}
          onChange={(event) =>
            onChange({
              ...filters,
              traceId: event.target.value,
            })
          }
          className={INPUT_STYLE}
        >
          <option value="ALL">
            All Traces
          </option>

          {traces.map((traceId) => (
            <option
              key={traceId}
              value={traceId}
            >
              {traceId}
            </option>
          ))}
        </select>

        <select
          aria-label="Evidence source"
          value={filters.source}
          onChange={(event) =>
            onChange({
              ...filters,
              source: event.target.value,
            })
          }
          className={INPUT_STYLE}
        >
          <option value="ALL">
            All Sources
          </option>

          {sources.map((source) => (
            <option
              key={source}
              value={source}
            >
              {source}
            </option>
          ))}
        </select>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() =>
            onChange({
              ...DEFAULT_EVIDENCE_FILTERS,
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
   EVIDENCE COLLECTION
===================================================== */

function EvidenceCollection({
  evidence,
  totalEvidence,
  selectedEvidence,
  onSelect,
  page,
  onPageChange,
}: {
  evidence: EvidenceItem[]
  totalEvidence: number
  selectedEvidence: EvidenceItem | null
  onSelect: (
    evidence: EvidenceItem,
  ) => void
  page: number
  onPageChange: (page: number) => void
}) {
  const pagination =
    paginateEvidence(evidence, page, 10)

  return (
    <div className="space-y-4">
      <p className="text-xs text-slate-500">
        Showing {evidence.length} of{" "}
        {totalEvidence} evidence records
      </p>

      {pagination.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">
          <Search className="mx-auto mb-4 h-9 w-9 text-slate-500" />

          <h3 className="text-sm font-semibold text-slate-300">
            No Matching Evidence
          </h3>

          <p className="mt-2 text-xs text-slate-500">
            Try changing your search or filters.
          </p>
        </div>
      ) : (
        pagination.items.map((item) => {
          const selected =
            selectedEvidence?.evidenceId ===
            item.evidenceId

          return (
            <button
              key={item.evidenceId}
              type="button"
              aria-pressed={selected}
              onClick={() => onSelect(item)}
              className={`w-full rounded-xl border p-4 text-left transition-colors ${
                selected
                  ? "border-indigo-500/70 bg-indigo-500/10"
                  : "border-slate-800 bg-slate-950/40 hover:border-slate-600"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <EvidenceBadge
                  type={item.evidenceType}
                />

                <span className="inline-flex items-center gap-1 text-xs text-indigo-400">
                  Inspect
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>

              <p className="mt-4 break-words text-sm font-medium leading-relaxed text-slate-200">
                {item.description}
              </p>

              <div className="mt-4 space-y-2 text-xs text-slate-400">
                <div className="flex items-start gap-2">
                  <Server className="h-3.5 w-3.5 shrink-0 text-indigo-400" />

                  <span className="break-all">
                    {item.service ??
                      "No specific service"}
                  </span>
                </div>

                <div className="flex items-start gap-2">
                  <Activity className="h-3.5 w-3.5 shrink-0 text-sky-400" />

                  <span className="break-all">
                    {item.traceId ??
                      "No specific trace"}
                  </span>
                </div>

                <div className="flex items-start gap-2">
                  <Database className="h-3.5 w-3.5 shrink-0 text-violet-400" />

                  <span className="break-all">
                    {item.source ??
                      "Unknown source"}
                  </span>
                </div>
              </div>

              <p className="mt-4 truncate border-t border-slate-800 pt-3 font-mono text-[10px] text-slate-500">
                ID: {item.evidenceId}
              </p>
            </button>
          )
        })
      )}

      {pagination.totalItems > 0 && (
        <div className="flex items-center justify-between border-t border-slate-800 pt-4">
          <button
            type="button"
            disabled={
              !pagination.hasPrevious
            }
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
   EVIDENCE INSPECTOR
===================================================== */

function EvidenceInspector({
  evidence,
  hypotheses,
}: {
  evidence: EvidenceItem | null
  hypotheses: unknown[]
}) {
  if (!evidence) {
    return (
      <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">
        <Fingerprint className="mx-auto mb-4 h-10 w-10 text-slate-500" />

        <h3 className="text-sm font-semibold text-slate-300">
          Select Evidence
        </h3>

        <p className="mt-2 text-xs text-slate-500">
          Select an evidence record to inspect
          its source, details and relationships.
        </p>
      </div>
    )
  }

  const details =
    getEvidenceDetails(evidence)

  const linkedHypotheses =
    getLinkedHypotheses(
      evidence.evidenceId,
      hypotheses,
    )

  const metadata = [
    {
      label: "Evidence ID",
      value: evidence.evidenceId,
    },
    {
      label: "Evidence Source",
      value: evidence.source ?? "N/A",
    },
    {
      label: "Associated Service",
      value: evidence.service ?? "N/A",
    },
    {
      label: "Associated Trace",
      value: evidence.traceId ?? "N/A",
    },
    {
      label: "Created At (UTC)",
      value: formatEvidenceTime(
        evidence.createdAt,
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Selected evidence */}

      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <EvidenceBadge
            type={evidence.evidenceType}
          />

          <button
            type="button"
            onClick={() =>
              downloadEvidence(evidence)
            }
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
          >
            <Download className="h-4 w-4" />

            Export JSON
          </button>
        </div>

        <h3 className="mt-5 text-sm font-semibold text-indigo-400">
          Evidence Description
        </h3>

        <p className="mt-3 break-words text-sm leading-relaxed text-slate-200">
          {evidence.description}
        </p>
      </div>

      {/* Evidence metadata */}

      <div>
        <h3 className="mb-4 text-sm font-semibold text-slate-200">
          Evidence Metadata
        </h3>

        <div className="space-y-3">
          {metadata.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-slate-800 bg-slate-950/40 p-3"
            >
              <p className="text-xs text-slate-500">
                {item.label}
              </p>

              <p className="mt-2 break-all text-xs font-medium text-slate-300">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Structured evidence details */}

      <div>
        <div className="mb-4 flex items-center gap-2">
          <Layers className="h-4 w-4 text-indigo-400" />

          <h3 className="text-sm font-semibold text-slate-200">
            Structured Evidence Details
          </h3>
        </div>

        {details.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-700 p-5 text-xs text-slate-500">
            No additional structured details
            were provided.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {details.map((detail) => (
              <div
                key={detail.key}
                className="min-w-0 rounded-lg border border-slate-800 bg-slate-950/40 p-4"
              >
                <p className="break-words text-xs text-slate-500">
                  {detail.label}
                </p>

                <pre className="mt-3 max-h-60 overflow-auto whitespace-pre-wrap break-all font-sans text-xs leading-relaxed text-slate-300">
                  {formatEvidenceValue(
                    detail.value,
                  )}
                </pre>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Hypothesis relationships */}

      <div>
        <div className="mb-4 flex items-center gap-2">
          <Link2 className="h-4 w-4 text-violet-400" />

          <h3 className="text-sm font-semibold text-slate-200">
            Linked Hypotheses
          </h3>

          <span className="rounded-full bg-violet-500/10 px-2 py-1 text-[10px] text-violet-400">
            {linkedHypotheses.length}
          </span>
        </div>

        {linkedHypotheses.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-700 p-5">
            <p className="text-xs leading-relaxed text-slate-500">
              No explicit hypothesis references
              were found for this evidence.
              This does not necessarily mean
              the evidence is irrelevant.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {linkedHypotheses.map((item) => {
              const relationshipStyle =
                item.relationship ===
                "SUPPORTING"
                  ? "bg-emerald-500/10 text-emerald-400"
                  : item.relationship ===
                      "OPPOSING"
                    ? "bg-rose-500/10 text-rose-400"
                    : "bg-amber-500/10 text-amber-400"

              return (
                <div
                  key={item.hypothesisId}
                  className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
                >
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-medium ${relationshipStyle}`}
                  >
                    {item.relationship ===
                    "BOTH"
                      ? "Supporting & Opposing"
                      : item.relationship ===
                          "SUPPORTING"
                        ? "Supporting Evidence"
                        : "Opposing Evidence"}
                  </span>

                  <h4 className="mt-4 break-words text-sm font-semibold text-slate-200">
                    {item.title}
                  </h4>

                  <p className="mt-2 text-xs text-slate-400">
                    Status:{" "}
                    {formatEvidenceLabel(
                      item.status.toLowerCase(),
                    )}
                  </p>

                  <p className="mt-2 break-all font-mono text-[10px] text-slate-500">
                    {item.hypothesisId}
                  </p>
                </div>
              )
            })}
          </div>
        )}

        <p className="mt-3 text-xs text-slate-500">
          Relationships are based on explicit
          backend evidence identifiers.
        </p>
      </div>

      {/* Evidence interpretation */}

      <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

        <div>
          <h3 className="text-sm font-semibold text-amber-400">
            Evidence Interpretation
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            {getEvidenceInterpretation(
              evidence.evidenceType,
            )}
          </p>
        </div>
      </div>

      {/* Raw structured details */}

      <details className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
        <summary className="cursor-pointer text-sm font-semibold text-slate-300">
          <span className="inline-flex items-center gap-2">
            <FileJson className="h-4 w-4 text-indigo-400" />

            View Evidence Details JSON
          </span>
        </summary>

        <pre className="mt-4 max-h-96 overflow-auto whitespace-pre-wrap break-all text-xs leading-relaxed text-slate-400">
          {JSON.stringify(
            evidence.details,
            null,
            2,
          )}
        </pre>
      </details>
    </div>
  )
}

/* =====================================================
   MAIN EVIDENCE EXPLORER PAGE
===================================================== */

export default function EvidenceExplorerPage() {
  const result = useInvestigationStore(
    (state) => state.result,
  )

  if (!result) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Evidence Explorer"
          description="Inspect evidence collected during intelligent incident investigations."
          icon={Fingerprint}
        />

        <InvestigationRequired
          description="Run an investigation to explore collected evidence, supporting information and hypothesis relationships."
        />
      </div>
    )
  }

  return (
    <EvidenceDashboard
      key={result.investigation_id}
      investigation={result}
    />
  )
}

function EvidenceDashboard({
  investigation,
}: {
  investigation: unknown
}) {
  const [filters, setFilters] =
    useState<EvidenceFilters>({
      ...DEFAULT_EVIDENCE_FILTERS,
    })

  const [selectedId, setSelectedId] =
    useState<string | null>(null)

  const [page, setPage] = useState(1)
  const inspectorRef = useRef<HTMLDivElement>(null)

  function inspectEvidence(item: EvidenceItem) {
    setSelectedId(item.evidenceId)
    inspectorRef.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
      inline: "nearest",
    })
  }

  const evidence = useMemo(
    () => extractEvidence(investigation),
    [investigation],
  )

  const hypotheses = useMemo(
    () =>
      extractEvidenceHypotheses(
        investigation,
      ),
    [investigation],
  )

  const statistics = useMemo(
    () =>
      getEvidenceStatistics(evidence),
    [evidence],
  )

  const filteredEvidence = useMemo(
    () =>
      filterEvidence(
        evidence,
        filters,
      ),
    [evidence, filters],
  )

  const selectedEvidence =
    filteredEvidence.find(
      (item) =>
        item.evidenceId === selectedId,
    ) ??
    filteredEvidence[0] ??
    null

  function updateFilters(
    nextFilters: EvidenceFilters,
  ) {
    setFilters(nextFilters)

    setPage(1)

    setSelectedId(null)
  }

  return (
    <div className="space-y-6">
      {/* Page header */}

      <PageHeader
        title="Evidence Explorer"
        description="Inspect investigation evidence, source information, analytical findings and hypothesis relationships."
        icon={Fingerprint}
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

      {/* Overview */}

      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-6">
        <div className="flex items-start gap-4">
          <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/10 p-4">
            <Fingerprint className="h-8 w-8 text-indigo-400" />
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
              Evidence-Driven Intelligence
            </p>

            <h2 className="mt-2 text-xl font-bold text-slate-100">
              Investigation Evidence Repository
            </h2>

            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Explore the analytical evidence
              collected by the investigation
              engine and inspect how it relates
              to generated hypotheses.
            </p>
          </div>
        </div>
      </div>

      {/* Evidence metrics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Total Evidence"
          value={statistics.totalEvidence}
          icon={Fingerprint}
          tone="info"
        />

        <MetricCard
          title="Evidence Categories"
          value={statistics.evidenceTypes}
          icon={Layers}
          tone="info"
        />

        <MetricCard
          title="Referenced Services"
          value={statistics.uniqueServices}
          icon={Server}
          tone="default"
        />

        <MetricCard
          title="Referenced Traces"
          value={statistics.uniqueTraces}
          icon={Activity}
          tone="default"
        />

        <MetricCard
          title="Evidence Sources"
          value={statistics.uniqueSources}
          icon={Database}
          tone="info"
        />

        <MetricCard
          title="Root Cause Evidence"
          value={statistics.rootCauseEvidence}
          icon={Fingerprint}
          tone="warning"
        />

        <MetricCard
          title="Failure Propagation"
          value={
            statistics.failurePropagationEvidence
          }
          icon={GitBranch}
          tone="danger"
        />

        <MetricCard
          title="ML Anomaly Evidence"
          value={statistics.mlAnomalyEvidence}
          icon={BrainCircuit}
          tone="success"
        />
      </div>

      {/* Empty evidence collection */}

      {evidence.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-700 p-12 text-center">
          <AlertTriangle className="mx-auto mb-4 h-10 w-10 text-amber-400" />

          <h3 className="text-lg font-semibold text-slate-200">
            No Valid Evidence Available
          </h3>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-400">
            The current investigation did not
            provide evidence records that could
            be displayed. Review the investigation
            outcome or run another scenario.
          </p>
        </div>
      ) : (
        <>
          {/* Evidence distribution */}

          <SectionCard
            title="Evidence Classification"
            description="Explore evidence categories and their distribution."
            icon={Layers}
          >
            <EvidenceDistribution
              evidence={evidence}
              selectedType={filters.type}
              onSelectType={(type) =>
                updateFilters({
                  ...filters,
                  type,
                })
              }
            />
          </SectionCard>

          {/* Evidence filters */}

          <SectionCard
            title="Search and Filter Evidence"
            description="Find evidence using its type, service, trace, source or content."
            icon={Filter}
          >
            <EvidenceFilterPanel
              evidence={evidence}
              filters={filters}
              onChange={updateFilters}
            />
          </SectionCard>

          {/* Evidence workspace */}

          <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
            <SectionCard
              title="Evidence Collection"
              description="Select a record to inspect its details."
              icon={Fingerprint}
            >
              <EvidenceCollection
                evidence={filteredEvidence}
                totalEvidence={evidence.length}
                selectedEvidence={
                  selectedEvidence
                }
                onSelect={inspectEvidence}
                page={page}
                onPageChange={setPage}
              />
            </SectionCard>

            <div ref={inspectorRef} className="min-w-0 scroll-mt-6">
            <SectionCard
              title="Evidence Inspector"
              description="Inspect evidence metadata, structured details and linked hypotheses."
              icon={Search}
            >
              <EvidenceInspector
                evidence={selectedEvidence}
                hypotheses={hypotheses}
              />
            </SectionCard>
            </div>
          </div>
        </>
      )}

      {/* Related modules */}

      <SectionCard
        title="Explore Related Findings"
        description="Review additional investigation context."
        icon={Link2}
      >
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              path: "/traces",
              title: "Trace Explorer",
              description:
                "Inspect request-level events.",
              icon: Activity,
            },
            {
              path: "/service-graph",
              title: "Service Graph",
              description:
                "Explore service relationships.",
              icon: Network,
            },
            {
              path: "/agents",
              title: "AI Agents",
              description:
                "Inspect evidence collection activity.",
              icon: BrainCircuit,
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

      {/* Responsible evidence interpretation */}

      <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
        <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />

        <div>
          <h3 className="text-sm font-semibold text-amber-400">
            Evidence Grounding and Limitations
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Evidence records represent observed
            events and analytical findings.
            Multiple records may originate from
            the same underlying logs and should
            not automatically be treated as
            independent confirmation. Evidence
            relationships and anomaly scores
            do not establish confirmed causality.
            Review exported evidence for sensitive
            operational information before sharing.
          </p>
        </div>
      </div>
    </div>
  )
}