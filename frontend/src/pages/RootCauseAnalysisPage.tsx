import { useMemo, useState } from "react"
import { Link } from "react-router-dom"

import {
  Target,
  Fingerprint,
  Network,
  Search,
  Trophy,
  BrainCircuit,
  ShieldAlert,
  ArrowRight,
  RotateCcw,
  Filter,
  FileSearch,
  GitBranch,
  Activity,
  Info,
} from "lucide-react"

import {
  PageHeader,
  MetricCard,
  SectionCard,
  EmptyState,
  InvestigationRequired,
} from "@/components/shared"

import { useInvestigationStore } from "@/stores/investigation.store"

import RootCauseRanking from "@/components/rca/RootCauseRanking"

import RootCauseEvidence from "@/components/rca/RootCauseEvidence"

import {
  extractRootCauseCandidates,
  getRootCauseStatistics,
  getCandidateTraceIds,
  filterCandidatesByTrace,
  filterCandidatesByService,
  type RootCauseCandidate,
} from "@/components/rca/rca-utils"

import { ROUTES } from "@/routes/paths"

interface HypothesisView {
  id: string
  title: string
  description: string
  service: string | null
  status: string
  supportingCount: number
  opposingCount: number
  missingEvidence: string[]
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

function extractHypotheses(
  input: unknown,
): HypothesisView[] {
  if (!Array.isArray(input)) {
    return []
  }

  const hypotheses: HypothesisView[] = []

  for (const item of input) {
    const hypothesis = asRecord(item)

    if (
      !hypothesis ||
      typeof hypothesis.hypothesis_id !== "string" ||
      typeof hypothesis.title !== "string"
    ) {
      continue
    }

    hypotheses.push({
      id: hypothesis.hypothesis_id,

      title: hypothesis.title,

      description:
        typeof hypothesis.description === "string"
          ? hypothesis.description
          : "",

      service:
        typeof hypothesis.suspected_service === "string"
          ? hypothesis.suspected_service
          : null,

      status:
        typeof hypothesis.status === "string"
          ? hypothesis.status
          : "UNKNOWN",

      supportingCount: Array.isArray(
        hypothesis.supporting_evidence_ids,
      )
        ? hypothesis.supporting_evidence_ids.length
        : 0,

      opposingCount: Array.isArray(
        hypothesis.opposing_evidence_ids,
      )
        ? hypothesis.opposing_evidence_ids.length
        : 0,

      missingEvidence: Array.isArray(
        hypothesis.missing_evidence,
      )
        ? hypothesis.missing_evidence.filter(
            (item): item is string =>
              typeof item === "string",
          )
        : [],
    })
  }

  return hypotheses
}

function getHypothesisStyle(status: string) {
  switch (status) {
    case "SUPPORTED":
      return "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"

    case "CONTRADICTED":
      return "border-rose-500/20 bg-rose-500/10 text-rose-400"

    case "INSUFFICIENT_EVIDENCE":
      return "border-amber-500/20 bg-amber-500/10 text-amber-400"

    default:
      return "border-slate-700 bg-slate-800 text-slate-400"
  }
}

function formatStatus(status: string) {
  return status
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase(),
    )
}

function getCandidateKey(
  candidate: RootCauseCandidate,
) {
  return JSON.stringify([
    candidate.traceId,
    candidate.service,
  ])
}

export default function RootCauseAnalysisPage() {
  const result = useInvestigationStore(
    (state) => state.result,
  )

  if (!result) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Root Cause Analysis"
          description="Investigate suspected failure origins using explainable evidence-based ranking."
          icon={Target}
        />

        <InvestigationRequired
          description="Run an investigation to analyze root cause candidates and their supporting evidence."
        />
      </div>
    )
  }

  return (
    <RootCauseDashboard
      key={result.investigation_id}
      result={result}
    />
  )
}

function RootCauseDashboard({
  result,
}: {
  result: unknown
}) {
  const data = asRecord(result)

  const investigation = data?.investigation

  const [traceFilter, setTraceFilter] =
    useState<string | null>(null)

  const [serviceSearch, setServiceSearch] =
    useState("")

  const [selectedKey, setSelectedKey] =
    useState<string | null>(null)

  const candidates = useMemo(
    () =>
      extractRootCauseCandidates(investigation),
    [investigation],
  )

  const statistics = useMemo(
    () => getRootCauseStatistics(candidates),
    [candidates],
  )

  const traceIds = useMemo(
    () => getCandidateTraceIds(candidates),
    [candidates],
  )

  const filteredCandidates = useMemo(() => {
    let filtered = candidates

    if (traceFilter !== null) {
      filtered = filterCandidatesByTrace(
        filtered,
        traceFilter,
      )
    }

    return filterCandidatesByService(
      filtered,
      serviceSearch,
    )
  }, [candidates, traceFilter, serviceSearch])

  const selectedCandidate =
    filteredCandidates.find(
      (candidate) =>
        getCandidateKey(candidate) === selectedKey,
    ) ??
    filteredCandidates[0] ??
    null

  const hypotheses = useMemo(
    () => extractHypotheses(data?.hypotheses),
    [data?.hypotheses],
  )

  const relatedHypotheses = useMemo(() => {
    if (!selectedCandidate) {
      return []
    }

    return hypotheses.filter(
      (hypothesis) =>
        hypothesis.service ===
        selectedCandidate.service,
    )
  }, [hypotheses, selectedCandidate])

  const primaryCandidate =
    statistics.primaryCandidate

  function resetFilters() {
    setTraceFilter(null)
    setServiceSearch("")
    setSelectedKey(null)
  }

  return (
    <div className="space-y-6">
      {/* Page header */}

      <PageHeader
        title="Root Cause Analysis"
        description="Identify suspected failure origins, inspect ranking evidence and review AI-generated hypotheses."
        icon={Target}
        actions={
          <Link
            to={ROUTES.investigation}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition-colors hover:bg-slate-800"
          >
            <Activity className="h-4 w-4" />
            Investigation
          </Link>
        }
      />

      {/* Metrics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Root Cause Candidates"
          value={statistics.totalCandidates}
          icon={Target}
          tone="info"
        />

        <MetricCard
          title="Suspected Services"
          value={statistics.uniqueServices}
          icon={Network}
          tone="warning"
        />

        <MetricCard
          title="Traces with Candidates"
          value={statistics.analyzedTraces}
          icon={Fingerprint}
          tone="info"
        />

        <MetricCard
          title="Highest Ranking Score"
          value={statistics.highestScore ?? "N/A"}
          icon={Trophy}
          tone="default"
        />
      </div>

      {/* Primary root cause candidate */}

      {primaryCandidate && (
        <div className="rounded-xl border border-indigo-500/30 bg-linear-to-br from-indigo-500/10 to-slate-900 p-6">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10">
                <Trophy className="h-7 w-7 text-indigo-400" />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
                  Primary Root Cause Candidate
                </p>

                <h2 className="mt-2 break-all text-2xl font-bold text-slate-100">
                  {primaryCandidate.service}
                </h2>

                <p className="mt-2 break-all text-xs text-slate-400">
                  Trace: {primaryCandidate.traceId}
                </p>

                <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs text-amber-400">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Suspected — Not Confirmed
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/50 px-6 py-4 text-center">
              <p className="text-xs text-slate-400">
                Evidence Ranking Score
              </p>

              <p className="mt-2 text-4xl font-bold tabular-nums text-indigo-400">
                {primaryCandidate.score}
              </p>

              <p className="mt-2 text-[10px] text-slate-500">
                Not a confidence percentage
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-slate-400">
            This service has the highest reported
            evidence ranking score among the
            available trace-level candidates.
            Additional verification is required
            to establish the actual failure cause.
          </p>

          <button
            type="button"
            onClick={() => {
              setTraceFilter(null)
              setServiceSearch("")
              setSelectedKey(
                getCandidateKey(primaryCandidate),
              )
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-indigo-500/10 px-4 py-2 text-sm font-medium text-indigo-400 transition-colors hover:bg-indigo-500/20"
          >
            Select Primary Candidate
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Candidate filters */}

      <SectionCard
        title="Candidate Filters"
        description="Filter available root cause candidates by trace or service."
        icon={Filter}
        actions={
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        }
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="rca-service-search"
              className="mb-2 block text-xs font-medium text-slate-400"
            >
              Search Service
            </label>

            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />

              <input
                id="rca-service-search"
                type="search"
                value={serviceSearch}
                onChange={(event) =>
                  setServiceSearch(
                    event.target.value,
                  )
                }
                placeholder="Search service name..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-200 outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="rca-trace-filter"
              className="mb-2 block text-xs font-medium text-slate-400"
            >
              Trace Filter
            </label>

            <select
              id="rca-trace-filter"
              value={
                traceFilter === null
                  ? ""
                  : `trace:${traceFilter}`
              }
              onChange={(event) =>
                setTraceFilter(
                  event.target.value === ""
                    ? null
                    : event.target.value.slice(6),
                )
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500"
            >
              <option value="">
                All Traces
              </option>

              {traceIds.map((traceId) => (
                <option
                  key={traceId}
                  value={`trace:${traceId}`}
                >
                  {traceId}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          Showing {filteredCandidates.length} of{" "}
          {candidates.length} available candidates
        </p>
      </SectionCard>

      {/* Ranking and evidence */}

      <div className="grid items-start gap-6 2xl:grid-cols-2">
        <SectionCard
          title="Root Cause Candidate Ranking"
          description="Top reported candidates from individual failed traces."
          icon={Trophy}
        >
          <RootCauseRanking
            candidates={filteredCandidates}
            selectedCandidate={selectedCandidate}
            onSelect={(candidate) =>
              setSelectedKey(
                getCandidateKey(candidate),
              )
            }
          />
        </SectionCard>

        <SectionCard
          title="Explainable Evidence Analysis"
          description="Inspect ranking reasons and score contributions."
          icon={FileSearch}
        >
          <RootCauseEvidence
            candidate={selectedCandidate}
          />
        </SectionCard>
      </div>

      {/* AI hypothesis assessment */}

      <SectionCard
        title="AI Hypothesis Assessment"
        description="Review investigation hypotheses associated with the selected service."
        icon={BrainCircuit}
      >
        {!selectedCandidate ? (
          <EmptyState
            title="No Candidate Selected"
            description="Select a root cause candidate to inspect related hypotheses."
            icon={BrainCircuit}
          />
        ) : relatedHypotheses.length === 0 ? (
          <EmptyState
            title="No Related Hypotheses"
            description="No service-matched hypotheses were reported for this candidate."
            icon={BrainCircuit}
          />
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-2 rounded-lg border border-indigo-500/20 bg-indigo-500/5 p-3">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />

              <p className="text-xs leading-relaxed text-slate-400">
                Hypotheses are matched by suspected
                service, not necessarily by trace.
                Supported hypotheses are not
                independently confirmed root causes.
              </p>
            </div>

            {relatedHypotheses.map(
              (hypothesis) => (
                <div
                  key={hypothesis.id}
                  className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <h3 className="text-sm font-semibold text-slate-200">
                      {hypothesis.title}
                    </h3>

                    <span
                      className={`rounded-full border px-3 py-1 text-xs ${getHypothesisStyle(
                        hypothesis.status,
                      )}`}
                    >
                      {formatStatus(
                        hypothesis.status,
                      )}
                    </span>
                  </div>

                  {hypothesis.description && (
                    <p className="mt-3 text-sm leading-relaxed text-slate-400">
                      {hypothesis.description}
                    </p>
                  )}

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg bg-slate-900 p-3">
                      <p className="text-xs text-slate-500">
                        Supporting Evidence
                      </p>

                      <p className="mt-1 text-xl font-semibold text-emerald-400">
                        {hypothesis.supportingCount}
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-900 p-3">
                      <p className="text-xs text-slate-500">
                        Opposing Evidence
                      </p>

                      <p className="mt-1 text-xl font-semibold text-rose-400">
                        {hypothesis.opposingCount}
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-900 p-3">
                      <p className="text-xs text-slate-500">
                        Missing Evidence
                      </p>

                      <p className="mt-1 text-xl font-semibold text-amber-400">
                        {
                          hypothesis.missingEvidence
                            .length
                        }
                      </p>
                    </div>
                  </div>

                  {hypothesis.missingEvidence.length >
                    0 && (
                    <div className="mt-4 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                      <p className="text-xs font-semibold text-amber-400">
                        Additional Evidence Required
                      </p>

                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-400">
                        {hypothesis.missingEvidence.map(
                          (item, index) => (
                            <li key={`${index}-${item}`}>
                              {item}
                            </li>
                          ),
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              ),
            )}
          </div>
        )}
      </SectionCard>

      {/* Related investigation modules */}

      <SectionCard
        title="Continue Investigation"
        description="Explore additional incident evidence before confirming a root cause."
        icon={GitBranch}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Link
            to="/traces"
            className="group flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-4 transition-colors hover:border-indigo-500/50"
          >
            <div className="rounded-lg bg-indigo-500/10 p-3">
              <Fingerprint className="h-5 w-5 text-indigo-400" />
            </div>

            <div className="flex-1">
              <h3 className="text-sm font-semibold text-slate-200">
                Trace Explorer
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Inspect request timelines and
                observed errors.
              </p>
            </div>

            <ArrowRight className="h-4 w-4 text-slate-500 group-hover:text-indigo-400" />
          </Link>

          <Link
            to="/service-graph"
            className="group flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-4 transition-colors hover:border-indigo-500/50"
          >
            <div className="rounded-lg bg-sky-500/10 p-3">
              <Network className="h-5 w-5 text-sky-400" />
            </div>

            <div className="flex-1">
              <h3 className="text-sm font-semibold text-slate-200">
                Service Graph
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Inspect service relationships
                and failure patterns.
              </p>
            </div>

            <ArrowRight className="h-4 w-4 text-slate-500 group-hover:text-sky-400" />
          </Link>
        </div>
      </SectionCard>

      {/* Analysis scope */}

      <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

        <div>
          <h3 className="text-sm font-semibold text-amber-400">
            Analysis Scope
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            This dashboard displays summary-level
            root cause candidates reported by the
            investigation engine. It does not
            currently display every service from
            the complete per-trace ranking.
            Ranking and hypothesis assessments
            require additional evidence and human
            verification before operational action.
          </p>
        </div>
      </div>
    </div>
  )
}