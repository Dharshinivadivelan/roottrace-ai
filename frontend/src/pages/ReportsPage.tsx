import { useMemo, useState } from "react"
import { Link } from "react-router-dom"

import {
  FileText,
  Download,
  Printer,
  Activity,
  Fingerprint,
  BrainCircuit,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Search,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  Info,
  Code2,
  BookOpen,
  ArrowRight,
  Bot,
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
  extractInvestigationReport,
  getReportStatistics,
  filterReportSections,
  formatReportLabel,
  formatReportStatus,
  formatReportDate,
  formatReportValue,
  getReportStatusMessage,
  getRootCauseConfirmationLabel,
  buildReadableReport,
  downloadInvestigationReport,
  printInvestigationReport,
  type InvestigationReport,
  type ReportSection,
} from "@/components/reports/report-utils"

import { ROUTES } from "@/routes/paths"

/* =====================================================
   CONFIGURATION
===================================================== */

type ReportView =
  | "STRUCTURED"
  | "READABLE"
  | "JSON"

const BUTTON_STYLE =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition-colors hover:bg-slate-800"

const SECTION_ICONS = {
  executive_summary: FileText,
  incident_overview: Activity,
  evidence_analysis: Fingerprint,
  root_cause_candidates: Search,
  hypothesis_analysis: BrainCircuit,
  contradictions: AlertTriangle,
  missing_information: Info,
  recommended_actions: Wrench,
  execution_statistics: Bot,
  recovery_summary: ShieldCheck,
  investigation_statistics: Layers,
  investigation_limitations: AlertTriangle,
}

/* =====================================================
   STATUS BADGE
===================================================== */

function ReportStatusBadge({
  status,
}: {
  status: string
}) {
  const normalized = status.toUpperCase()

  const style =
    normalized === "COMPLETED"
      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
      : normalized === "PARTIAL"
        ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
        : normalized === "FAILED"
          ? "border-rose-500/20 bg-rose-500/10 text-rose-400"
          : "border-slate-700 bg-slate-800 text-slate-400"

  return (
    <span
      className={`inline-flex rounded-full border px-3 py-1 text-xs font-medium ${style}`}
    >
      {formatReportStatus(status)}
    </span>
  )
}

/* =====================================================
   STRUCTURED CONTENT RENDERER
===================================================== */

function StructuredContent({
  value,
  depth = 0,
}: {
  value: unknown
  depth?: number
}) {
  if (
    value === null ||
    value === undefined
  ) {
    return (
      <span className="text-sm text-slate-500">
        N/A
      </span>
    )
  }

  if (depth > 8) {
    return (
      <pre className="overflow-x-auto whitespace-pre-wrap break-all text-xs text-slate-400">
        {formatReportValue(value)}
      </pre>
    )
  }

  if (typeof value === "boolean") {
    return (
      <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-300">
        {value ? "Yes" : "No"}
      </span>
    )
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return (
        <div className="rounded-lg border border-dashed border-slate-700 p-4 text-sm text-slate-500">
          No records reported.
        </div>
      )
    }

    return (
      <div className="space-y-3">
        {value.map((item, index) => (
          <div
            key={index}
            className="rounded-lg border border-slate-800 bg-slate-950/40 p-4"
          >
            <div className="mb-3 text-[10px] font-medium uppercase tracking-wider text-indigo-400">
              Item {index + 1}
            </div>

            <StructuredContent
              value={item}
              depth={depth + 1}
            />
          </div>
        ))}
      </div>
    )
  }

  if (typeof value === "object") {
    const entries = Object.entries(
      value as Record<string, unknown>,
    )

    if (entries.length === 0) {
      return (
        <p className="text-sm text-slate-500">
          No details reported.
        </p>
      )
    }

    return (
      <div className="space-y-3">
        {entries.map(([key, item]) => {
          const isComplex =
            typeof item === "object" &&
            item !== null

          return (
            <div
              key={key}
              className="rounded-lg border border-slate-800 bg-slate-950/30 p-4"
            >
              <p className="mb-2 break-words text-xs font-medium text-slate-500">
                {formatReportLabel(key)}
              </p>

              <div
                className={
                  isComplex ? "mt-3" : ""
                }
              >
                <StructuredContent
                  value={item}
                  depth={depth + 1}
                />
              </div>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-300">
      {formatReportValue(value)}
    </p>
  )
}

/* =====================================================
   COLLAPSIBLE REPORT SECTION
===================================================== */

function ReportSectionCard({
  section,
  index,
  expanded,
  onToggle,
}: {
  section: ReportSection
  index: number
  expanded: boolean
  onToggle: () => void
}) {
  const Icon =
    SECTION_ICONS[
      section.id as keyof typeof SECTION_ICONS
    ] ?? FileText

  return (
    <div
      id={`report-section-${section.id}`}
      className="scroll-mt-6 overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60"
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={`report-content-${section.id}`}
        onClick={onToggle}
        className="flex w-full items-center gap-4 p-5 text-left hover:bg-slate-800/40"
      >
        <div className="rounded-xl bg-indigo-500/10 p-3">
          <Icon className="h-5 w-5 text-indigo-400" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-medium uppercase tracking-wider text-slate-500">
            Section {index + 1}
          </p>

          <h3 className="mt-1 text-sm font-semibold text-slate-200">
            {section.title}
          </h3>
        </div>

        {expanded ? (
          <ChevronUp className="h-5 w-5 text-slate-500" />
        ) : (
          <ChevronDown className="h-5 w-5 text-slate-500" />
        )}
      </button>

      {expanded && (
        <div
          id={`report-content-${section.id}`}
          className="border-t border-slate-800 p-5"
        >
          <StructuredContent
            value={section.content}
          />
        </div>
      )}
    </div>
  )
}

/* =====================================================
   REPORT COVER
===================================================== */

function ReportCover({
  report,
}: {
  report: InvestigationReport
}) {
  return (
    <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-6">
      <div className="flex flex-wrap items-start gap-5">
        <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-5">
          <FileText className="h-10 w-10 text-indigo-400" />
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
            RootTrace AI Intelligence Report
          </p>

          <h2 className="mt-3 text-2xl font-bold leading-relaxed text-slate-100">
            {report.reportTitle}
          </h2>

          <p className="mt-2 text-sm text-slate-400">
            Consolidated incident findings, analytical
            evidence, hypothesis assessments and
            recommended actions.
          </p>

          <div className="mt-4 flex flex-wrap gap-2">
            <ReportStatusBadge
              status={report.status}
            />

            <span className="rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-xs text-indigo-400">
              Version {report.reportVersion ?? "N/A"}
            </span>

            <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400">
              Backend-Generated Findings
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-2">
        {[
          {
            label: "Generated At",
            value: formatReportDate(
              report.generatedAt,
            ),
          },
          {
            label: "Investigation Status",
            value: formatReportStatus(
              report.status,
            ),
          },
          {
            label: "Investigation ID",
            value:
              report.investigationId ?? "N/A",
          },
          {
            label: "Source Investigation ID",
            value:
              report.sourceInvestigationId ?? "N/A",
          },
          {
            label: "Investigation Stop Reason",
            value: report.stopReason
              ? formatReportLabel(
                  report.stopReason,
                )
              : "N/A",
          },
          {
            label: "Root Cause Confirmation",
            value:
              getRootCauseConfirmationLabel(
                report.rootCauseConfirmed,
              ),
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
          >
            <p className="text-xs text-slate-500">
              {item.label}
            </p>

            <p className="mt-2 break-all text-sm font-medium text-slate-200">
              {item.value}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}

/* =====================================================
   REPORT STATUS NOTICE
===================================================== */

function ReportStatusNotice({
  report,
}: {
  report: InvestigationReport
}) {
  const completed =
    report.status.toUpperCase() === "COMPLETED"

  const failed =
    report.status.toUpperCase() === "FAILED"

  const Icon = completed
    ? CheckCircle2
    : AlertTriangle

  const containerStyle = completed
    ? "border-emerald-500/20 bg-emerald-500/5"
    : failed
      ? "border-rose-500/20 bg-rose-500/5"
      : "border-amber-500/20 bg-amber-500/5"

  const textStyle = completed
    ? "text-emerald-400"
    : failed
      ? "text-rose-400"
      : "text-amber-400"

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border p-5 ${containerStyle}`}
    >
      <Icon
        className={`mt-0.5 h-6 w-6 shrink-0 ${textStyle}`}
      />

      <div>
        <h3
          className={`text-sm font-semibold ${textStyle}`}
        >
          {formatReportStatus(report.status)}
          {" "}Investigation Report
        </h3>

        <p className="mt-2 text-xs leading-relaxed text-slate-400">
          {getReportStatusMessage(report.status)}
        </p>

        {report.rootCauseConfirmed !== true && (
          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            Root cause confirmation has not been
            established by the available report.
          </p>
        )}
      </div>
    </div>
  )
}

/* =====================================================
   REPORT VIEWER
===================================================== */

function ReportViewer({
  report,
}: {
  report: InvestigationReport
}) {
  const [view, setView] =
    useState<ReportView>("STRUCTURED")

  const [search, setSearch] =
    useState("")

  const [expandedIds, setExpandedIds] =
    useState<string[]>([
      "executive_summary",
    ])

  const [copied, setCopied] =
    useState(false)

  const [copyError, setCopyError] =
    useState<string | null>(null)

  const filteredSections = useMemo(
    () =>
      filterReportSections(
        report.sections,
        search,
      ),
    [report.sections, search],
  )

  const readableReport = useMemo(
    () => buildReadableReport(report),
    [report],
  )

  const rawJson = useMemo(
    () =>
      JSON.stringify(
        report.rawReport,
        null,
        2,
      ),
    [report],
  )

  function toggleSection(id: string) {
    setExpandedIds((previous) =>
      previous.includes(id)
        ? previous.filter(
            (item) => item !== id,
          )
        : [...previous, id],
    )
  }

  function openSection(id: string) {
    setExpandedIds((previous) =>
      previous.includes(id)
        ? previous
        : [...previous, id],
    )

    document
      .getElementById(
        `report-section-${id}`,
      )
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      })
  }

  async function copyReport() {
    setCopyError(null)
    setCopied(false)

    try {
      const content =
        view === "JSON"
          ? rawJson
          : readableReport

      await navigator.clipboard.writeText(
        content,
      )

      setCopied(true)

      window.setTimeout(
        () => setCopied(false),
        2000,
      )
    } catch {
      setCopyError(
        "Clipboard access failed. Use the download option instead.",
      )
    }
  }

  const views = [
    {
      id: "STRUCTURED" as const,
      label: "Structured Report",
      icon: Layers,
    },
    {
      id: "READABLE" as const,
      label: "Readable Report",
      icon: BookOpen,
    },
    {
      id: "JSON" as const,
      label: "Raw JSON",
      icon: Code2,
    },
  ]

  return (
    <div className="space-y-6">

      {/* View controls */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {views.map((item) => {
            const Icon = item.icon

            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={view === item.id}
                onClick={() => {
                  setView(item.id)
                  setCopied(false)
                  setCopyError(null)
                }}
                className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-medium ${
                  view === item.id
                    ? "border-indigo-500/40 bg-indigo-500/10 text-indigo-400"
                    : "border-slate-700 text-slate-400 hover:bg-slate-800"
                }`}
              >
                <Icon className="h-4 w-4" />

                {item.label}
              </button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={copyReport}
          className={BUTTON_STYLE}
        >
          {copied ? (
            <Check className="h-4 w-4 text-emerald-400" />
          ) : (
            <Copy className="h-4 w-4" />
          )}

          {copied ? "Copied" : "Copy Report"}
        </button>
      </div>

      {copyError && (
        <p
          role="alert"
          className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-400"
        >
          {copyError}
        </p>
      )}

      {/* Structured report */}

      {view === "STRUCTURED" && (
        <div className="space-y-5">

          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />

            <input
              type="search"
              aria-label="Search report sections"
              placeholder="Search findings, services, evidence or recommendations..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-200 outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {filteredSections.length} of{" "}
              {report.sections.length} report sections
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setExpandedIds(
                    report.sections.map(
                      (item) => item.id,
                    ),
                  )
                }
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400 hover:bg-slate-800"
              >
                Expand All
              </button>

              <button
                type="button"
                onClick={() =>
                  setExpandedIds([])
                }
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400 hover:bg-slate-800"
              >
                Collapse All
              </button>
            </div>
          </div>

          <div className="grid items-start gap-5 2xl:grid-cols-[240px_minmax(0,1fr)]">

            {/* Table of contents */}

            <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
              <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
                <BookOpen className="h-4 w-4 text-indigo-400" />

                Table of Contents
              </h3>

              <div className="space-y-1">
                {filteredSections.map(
                  (section) => (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() =>
                        openSection(section.id)
                      }
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-xs text-slate-400 hover:bg-indigo-500/10 hover:text-indigo-400"
                    >
                      <span>
                        {section.title}
                      </span>

                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  ),
                )}
              </div>
            </div>

            {/* Report sections */}

            <div className="min-w-0 space-y-4">
              {filteredSections.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-700 p-10 text-center">
                  <Search className="mx-auto mb-4 h-8 w-8 text-slate-500" />

                  <h3 className="text-sm font-semibold text-slate-300">
                    No Matching Report Sections
                  </h3>

                  <p className="mt-2 text-xs text-slate-500">
                    Try another search or switch to
                    Readable Report or Raw JSON.
                  </p>
                </div>
              ) : (
                filteredSections.map(
                  (section) => (
                    <ReportSectionCard
                      key={section.id}
                      section={section}
                      index={
                        report.sections.findIndex(
                          (item) =>
                            item.id === section.id,
                        )
                      }
                      expanded={
                        expandedIds.includes(
                          section.id,
                        )
                      }
                      onToggle={() =>
                        toggleSection(section.id)
                      }
                    />
                  ),
                )
              )}
            </div>
          </div>
        </div>
      )}

      {/* Readable report */}

      {view === "READABLE" && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-6">
          <div className="mb-5 flex items-center gap-2 border-b border-slate-800 pb-4">
            <BookOpen className="h-5 w-5 text-indigo-400" />

            <h3 className="text-sm font-semibold text-slate-200">
              Human-Readable Investigation Report
            </h3>
          </div>

          <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-slate-300">
            {readableReport}
          </pre>
        </div>
      )}

      {/* Raw JSON */}

      {view === "JSON" && (
        <div className="rounded-xl border border-slate-800 bg-slate-950 p-5">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-800 pb-4">
            <Code2 className="h-5 w-5 text-indigo-400" />

            <h3 className="text-sm font-semibold text-slate-200">
              Backend Report Payload
            </h3>
          </div>

          <pre className="max-h-[750px] overflow-auto whitespace-pre-wrap break-all font-mono text-xs leading-6 text-emerald-400">
            {rawJson}
          </pre>
        </div>
      )}
    </div>
  )
}

/* =====================================================
   MAIN REPORTS PAGE
===================================================== */

export default function ReportsPage() {
  const result = useInvestigationStore(
    (state) => state.result,
  )

  if (!result) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Investigation Reports"
          description="Review consolidated incident findings and export investigation reports."
          icon={FileText}
        />

        <InvestigationRequired
          description="Run an investigation to generate a comprehensive incident report."
        />
      </div>
    )
  }

  return (
    <ReportsDashboard
      key={result.investigation_id}
      investigation={result}
    />
  )
}

/* =====================================================
   REPORTS DASHBOARD
===================================================== */

function ReportsDashboard({
  investigation,
}: {
  investigation: unknown
}) {
  const [exportError, setExportError] =
    useState<string | null>(null)

  const report = useMemo(
    () =>
      extractInvestigationReport(
        investigation,
      ),
    [investigation],
  )

  const statistics = useMemo(
    () =>
      getReportStatistics(
        investigation,
      ),
    [investigation],
  )

  if (!report) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Investigation Reports"
          description="Review consolidated investigation findings."
          icon={FileText}
        />

        <div className="rounded-xl border border-dashed border-slate-700 p-12 text-center">
          <FileText className="mx-auto mb-5 h-12 w-12 text-slate-500" />

          <h2 className="text-lg font-semibold text-slate-200">
            Final Report Not Available
          </h2>

          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-400">
            The current investigation did not provide
            a final report. Review the investigation
            outcome and agent execution results.
          </p>

          <Link
            to={ROUTES.investigation}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white hover:bg-indigo-500"
          >
            <Activity className="h-4 w-4" />

            Open Investigation
          </Link>
        </div>
      </div>
    )
  }

  const currentReport = report

  function handleDownload(
    format: "JSON" | "TEXT",
  ) {
    setExportError(null)

    try {
      downloadInvestigationReport(
        currentReport,
        format,
      )
    } catch {
      setExportError(
        "Report download failed. Please try again.",
      )
    }
  }

  function handlePrint() {
    setExportError(null)

    try {
      const opened =
        printInvestigationReport(
          currentReport,
        )

      if (!opened) {
        setExportError(
          "The print window was blocked. Allow pop-ups and try again.",
        )
      }
    } catch {
      setExportError(
        "Unable to open the print preview.",
      )
    }
  }

  return (
    <div className="space-y-6">

      {/* Page header */}

      <PageHeader
        title="Investigation Reports"
        description="Review consolidated incident findings, analytical evidence and exportable investigation reports."
        icon={FileText}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              to={ROUTES.investigation}
              className={BUTTON_STYLE}
            >
              <Activity className="h-4 w-4" />

              Investigation
            </Link>

            <button
              type="button"
              onClick={() =>
                handleDownload("JSON")
              }
              className={BUTTON_STYLE}
            >
              <Download className="h-4 w-4" />

              JSON
            </button>

            <button
              type="button"
              onClick={() =>
                handleDownload("TEXT")
              }
              className={BUTTON_STYLE}
            >
              <Download className="h-4 w-4" />

              TXT
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
            >
              <Printer className="h-4 w-4" />

              Print / PDF
            </button>
          </div>
        }
      />

      {exportError && (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-400"
        >
          {exportError}
        </div>
      )}

      {/* Report cover */}

      <ReportCover report={report} />

      {/* Report statistics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Report Sections"
          value={statistics.totalSections}
          icon={Layers}
          tone="info"
        />

        <MetricCard
          title="Collected Evidence"
          value={
            statistics.totalEvidence ?? "N/A"
          }
          icon={Fingerprint}
          tone="info"
        />

        <MetricCard
          title="Generated Hypotheses"
          value={
            statistics.totalHypotheses ?? "N/A"
          }
          icon={BrainCircuit}
          tone="default"
        />

        <MetricCard
          title="Recommended Actions"
          value={
            statistics.totalRecommendations ??
            "N/A"
          }
          icon={Wrench}
          tone="warning"
        />

        <MetricCard
          title="Agent Executions"
          value={
            statistics.totalAgentExecutions ??
            "N/A"
          }
          icon={Bot}
          tone="info"
        />

        <MetricCard
          title="Iterations Completed"
          value={
            statistics.iterationsCompleted ??
            "N/A"
          }
          icon={Activity}
          tone="default"
        />

        <MetricCard
          title="Recorded Contradictions"
          value={
            statistics.totalContradictions ??
            "N/A"
          }
          icon={AlertTriangle}
          tone="warning"
        />

        <MetricCard
          title="Agent Processing Time"
          value={
            statistics.processingTimeMs === null
              ? "N/A"
              : `${statistics.processingTimeMs.toFixed(2)} ms`
          }
          icon={Clock}
          tone="info"
        />
      </div>

      {/* Investigation outcome */}

      <ReportStatusNotice report={report} />

      {/* Interactive report viewer */}

      <SectionCard
        title="Incident Investigation Report"
        description="Explore structured findings, readable documentation and original report data."
        icon={FileText}
      >
        <ReportViewer report={report} />
      </SectionCard>

      {/* Export options */}

      <SectionCard
        title="Export Investigation Report"
        description="Download the report for documentation, analysis or operational review."
        icon={Download}
      >
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            {
              title: "Structured JSON",
              description:
                "Machine-readable investigation report with structured backend findings.",
              extension: ".json",
              icon: Code2,
              action: () =>
                handleDownload("JSON"),
              button: "Download JSON",
            },
            {
              title: "Readable Text",
              description:
                "Consolidated plain-text report for documentation and review.",
              extension: ".txt",
              icon: FileText,
              action: () =>
                handleDownload("TEXT"),
              button: "Download Text",
            },
            {
              title: "Print / Save as PDF",
              description:
                "Print-friendly report using the browser's PDF saving functionality.",
              extension: "PDF",
              icon: Printer,
              action: handlePrint,
              button: "Open Print Preview",
            },
          ].map((item) => {
            const Icon = item.icon

            return (
              <div
                key={item.title}
                className="flex flex-col rounded-xl border border-slate-800 bg-slate-950/40 p-5"
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-xl bg-indigo-500/10 p-3">
                    <Icon className="h-6 w-6 text-indigo-400" />
                  </div>

                  <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400">
                    {item.extension}
                  </span>
                </div>

                <h3 className="mt-5 text-sm font-semibold text-slate-200">
                  {item.title}
                </h3>

                <p className="mb-5 mt-2 flex-1 text-xs leading-relaxed text-slate-500">
                  {item.description}
                </p>

                <button
                  type="button"
                  onClick={item.action}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-500/20 bg-indigo-500/10 px-4 py-2.5 text-xs font-medium text-indigo-400 hover:bg-indigo-500/20"
                >
                  <Download className="h-4 w-4" />

                  {item.button}
                </button>
              </div>
            )
          })}
        </div>
      </SectionCard>

      {/* Related investigation modules */}

      <SectionCard
        title="Explore Investigation Details"
        description="Access specialized dashboards for deeper investigation analysis."
        icon={Activity}
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              title: "Root Cause Analysis",
              path: "/root-cause",
              icon: Search,
            },
            {
              title: "Evidence Explorer",
              path: "/evidence",
              icon: Fingerprint,
            },
            {
              title: "Hypothesis Analysis",
              path: "/hypotheses",
              icon: BrainCircuit,
            },
            {
              title: "Remediation",
              path: "/remediation",
              icon: Wrench,
            },
          ].map((item) => {
            const Icon = item.icon

            return (
              <Link
                key={item.title}
                to={item.path}
                className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-4 hover:border-indigo-500/50"
              >
                <div className="rounded-lg bg-indigo-500/10 p-3">
                  <Icon className="h-5 w-5 text-indigo-400" />
                </div>

                <span className="flex-1 text-xs font-medium text-slate-300">
                  {item.title}
                </span>

                <ArrowRight className="h-4 w-4 shrink-0 text-slate-500" />
              </Link>
            )
          })}
        </div>
      </SectionCard>

      {/* Report limitations */}

      <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
        <ShieldCheck className="mt-0.5 h-6 w-6 shrink-0 text-amber-400" />

        <div>
          <h3 className="text-sm font-semibold text-amber-400">
            Report Reliability and Responsible Use
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            This report reflects available investigation
            evidence and recorded agent findings.
            Ranked root cause candidates, supported
            hypotheses and anomaly scores do not
            independently establish confirmed causality.
            Remediation recommendations require
            operational review. Review sensitive
            information before exporting or sharing
            investigation reports.
          </p>
        </div>
      </div>

      {/* Report footer */}

      <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-6 text-center">
        <Activity className="mx-auto mb-3 h-7 w-7 text-indigo-400" />

        <h3 className="text-sm font-semibold text-slate-200">
          RootTrace AI
        </h3>

        <p className="mt-2 text-xs text-slate-500">
          Evidence-Driven Incident Intelligence
        </p>

        <p className="mt-1 text-xs text-slate-600">
          Multi-Agent AI Investigation Platform
        </p>
      </div>
    </div>
  )
}