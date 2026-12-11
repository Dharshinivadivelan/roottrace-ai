/* =====================================================
   REPORT TYPES
===================================================== */

export type ReportExportFormat = "JSON" | "TEXT"

export interface ReportSection {
  id: string
  title: string
  content: unknown
}

export interface InvestigationReport {
  reportTitle: string
  reportVersion: string | null
  investigationId: string | null
  sourceInvestigationId: string | null
  generatedAt: string | null
  status: string
  stopReason: string | null
  rootCauseConfirmed: boolean | null
  sections: ReportSection[]
  readableReport: string | null
  rawReport: Record<string, unknown>
}

export interface ReportStatistics {
  totalSections: number
  totalEvidence: number | null
  totalHypotheses: number | null
  totalRecommendations: number | null
  totalContradictions: number | null
  totalAgentExecutions: number | null
  iterationsCompleted: number | null
  processingTimeMs: number | null
  reportAvailable: boolean
}

/* =====================================================
   REPORT SECTION CONFIGURATION
===================================================== */

export const REPORT_SECTION_DEFINITIONS = [
  {
    id: "executive_summary",
    title: "Executive Summary",
  },
  {
    id: "incident_overview",
    title: "Incident Overview",
  },
  {
    id: "evidence_analysis",
    title: "Evidence Analysis",
  },
  {
    id: "root_cause_candidates",
    title: "Root Cause Candidates",
  },
  {
    id: "hypothesis_analysis",
    title: "Hypothesis Analysis",
  },
  {
    id: "contradictions",
    title: "Contradictions",
  },
  {
    id: "missing_information",
    title: "Missing Information",
  },
  {
    id: "recommended_actions",
    title: "Recommended Actions",
  },
  {
    id: "execution_statistics",
    title: "Agent Execution Statistics",
  },
  {
    id: "recovery_summary",
    title: "Agent Recovery Summary",
  },
  {
    id: "investigation_statistics",
    title: "Investigation Statistics",
  },
  {
    id: "investigation_limitations",
    title: "Investigation Limitations",
  },
]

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

function asNumber(
  value: unknown,
): number | null {
  return typeof value === "number" &&
    Number.isFinite(value)
    ? value
    : null
}

function asCount(
  value: unknown,
): number | null {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 0
    ? value
    : null
}

function asBoolean(
  value: unknown,
): boolean | null {
  return typeof value === "boolean"
    ? value
    : null
}

function getCollectionCount(
  value: unknown,
): number | null {
  return Array.isArray(value)
    ? value.length
    : null
}

/* =====================================================
   1. REPORT EXTRACTION
===================================================== */

export function extractInvestigationReport(
  input: unknown,
): InvestigationReport | null {
  const data = asRecord(input)

  if (!data) {
    return null
  }

  const state = asRecord(data.state)

  const report =
    asRecord(data.final_report) ??
    asRecord(state?.final_report)

  if (
    !report ||
    Object.keys(report).length === 0
  ) {
    return null
  }

  const nestedSections =
    asRecord(report.sections)

  const executiveSummary =
    asRecord(report.executive_summary) ??
    asRecord(nestedSections?.executive_summary)

  const sections: ReportSection[] = []

  for (const definition of REPORT_SECTION_DEFINITIONS) {
    const content =
      report[definition.id] ??
      nestedSections?.[definition.id]

    if (
      content !== undefined &&
      content !== null
    ) {
      sections.push({
        id: definition.id,
        title: definition.title,
        content,
      })
    }
  }

  return {
    reportTitle:
      asString(report.report_title) ??
      "RootTrace AI Incident Investigation Report",

    reportVersion:
      asString(report.report_version),

    investigationId:
      asString(report.investigation_id) ??
      asString(data.investigation_id),

    sourceInvestigationId:
      asString(report.source_investigation_id) ??
      asString(data.source_investigation_id),

    generatedAt:
      asString(report.generated_at),

    status:
      asString(report.final_investigation_status) ??
      asString(data.status) ??
      "UNKNOWN",

    stopReason:
      asString(report.stop_reason) ??
      asString(data.stop_reason),

    rootCauseConfirmed:
      asBoolean(
        executiveSummary?.root_cause_confirmed,
      ),

    sections,

    readableReport:
      asString(report.readable_report),

    rawReport: report,
  }
}

/* =====================================================
   2. REPORT STATISTICS
===================================================== */

export function getReportStatistics(
  input: unknown,
): ReportStatistics {
  const data = asRecord(input)
  const state = asRecord(data?.state)
  const summary = asRecord(data?.summary)

  const report =
    extractInvestigationReport(input)

  const executionHistory =
    asRecord(data?.execution_history)

  const executionStatistics =
    asRecord(executionHistory?.statistics)

  return {
    totalSections:
      report?.sections.length ?? 0,

    totalEvidence:
      asCount(summary?.total_evidence) ??
      getCollectionCount(data?.evidence) ??
      getCollectionCount(state?.evidence),

    totalHypotheses:
      asCount(summary?.total_hypotheses) ??
      getCollectionCount(data?.hypotheses) ??
      getCollectionCount(state?.hypotheses),

    totalRecommendations:
      asCount(summary?.total_recommendations) ??
      getCollectionCount(data?.recommendations) ??
      getCollectionCount(state?.recommendations),

    totalContradictions:
      asCount(summary?.total_contradictions) ??
      getCollectionCount(data?.contradictions) ??
      getCollectionCount(state?.contradictions),

    totalAgentExecutions:
      asCount(executionStatistics?.total_executions) ??
      asCount(summary?.total_agent_executions) ??
      getCollectionCount(state?.execution_history),

    iterationsCompleted:
      asCount(data?.iterations_completed) ??
      asCount(summary?.iteration_count),

    processingTimeMs:
      asNumber(data?.agent_processing_time_ms),

    reportAvailable:
      report !== null,
  }
}

/* =====================================================
   3. REPORT SECTION ACCESS
===================================================== */

export function getReportSection(
  report: InvestigationReport,
  sectionId: string,
): ReportSection | null {
  return (
    report.sections.find(
      (section) => section.id === sectionId,
    ) ?? null
  )
}

export function filterReportSections(
  sections: ReportSection[],
  search: string,
): ReportSection[] {
  const query =
    search.trim().toLowerCase()

  if (!query) {
    return sections
  }

  return sections.filter((section) => {
    const content =
      JSON.stringify(section.content) ?? ""

    return [
      section.title,
      section.id,
      content,
    ]
      .join(" ")
      .toLowerCase()
      .includes(query)
  })
}

/* =====================================================
   4. DISPLAY FORMATTING
===================================================== */

export function formatReportLabel(
  value: string,
): string {
  return value
    .replace(/_/g, " ")
    .replace(/-/g, " ")
    .toLowerCase()
    .replace(
      /\b\w/g,
      (character) => character.toUpperCase(),
    )
}

export function formatReportStatus(
  status: string,
): string {
  return formatReportLabel(status)
}

export function formatReportDate(
  value: string | null,
): string {
  if (!value) {
    return "N/A"
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return "Invalid date"
  }

  return `${date.toISOString().replace("T", " ").slice(0, 19)} UTC`
}

export function formatReportValue(
  value: unknown,
): string {
  if (
    value === null ||
    value === undefined
  ) {
    return "N/A"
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

  if (typeof value === "string") {
    return value
  }

  return JSON.stringify(value, null, 2) ?? "N/A"
}

/* =====================================================
   5. REPORT STATUS INTERPRETATION
===================================================== */

export function getReportStatusMessage(
  status: string,
): string {
  switch (status.toUpperCase()) {
    case "COMPLETED":
      return (
        "The investigation workflow completed. " +
        "Review the findings and limitations " +
        "before confirming a diagnosis."
      )

    case "PARTIAL":
      return (
        "The investigation produced partial findings. " +
        "Some hypotheses, evidence requirements " +
        "or investigation issues may remain unresolved."
      )

    case "FAILED":
      return (
        "The investigation did not complete successfully. " +
        "Review available findings and execution errors."
      )

    case "RUNNING":
      return "The investigation is still running."

    case "PENDING":
      return "The investigation has not completed."

    default:
      return "The investigation status is unavailable."
  }
}

export function getRootCauseConfirmationLabel(
  confirmed: boolean | null,
): string {
  if (confirmed === true) {
    return "Reported as Confirmed"
  }

  if (confirmed === false) {
    return "Not Confirmed"
  }

  return "Confirmation Status Unknown"
}

/* =====================================================
   6. STRUCTURED CONTENT TO TEXT
===================================================== */

export function renderReportContent(
  value: unknown,
  depth = 0,
): string {
  const indentation =
    "  ".repeat(depth)

  if (
    value === null ||
    value === undefined
  ) {
    return `${indentation}N/A`
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return `${indentation}No records reported.`
    }

    return value
      .map((item, index) => {
        if (
          typeof item === "object" &&
          item !== null
        ) {
          return (
            `${indentation}Item ${index + 1}:\n` +
            renderReportContent(
              item,
              depth + 1,
            )
          )
        }

        return (
          `${indentation}- ` +
          formatReportValue(item)
        )
      })
      .join("\n")
  }

  const record = asRecord(value)

  if (record) {
    const entries =
      Object.entries(record)

    if (entries.length === 0) {
      return `${indentation}No details reported.`
    }

    return entries
      .map(([key, item]) => {
        const label =
          formatReportLabel(key)

        if (
          typeof item === "object" &&
          item !== null
        ) {
          return (
            `${indentation}${label}:\n` +
            renderReportContent(
              item,
              depth + 1,
            )
          )
        }

        return (
          `${indentation}${label}: ` +
          formatReportValue(item)
        )
      })
      .join("\n")
  }

  return (
    indentation +
    formatReportValue(value)
  )
}

/* =====================================================
   7. HUMAN-READABLE REPORT GENERATION
===================================================== */

export function buildReadableReport(
  report: InvestigationReport,
): string {
  const lines: string[] = [
    "=".repeat(70),
    report.reportTitle.toUpperCase(),
    "=".repeat(70),
    "",
    `Report Version: ${report.reportVersion ?? "N/A"}`,
    `Investigation ID: ${report.investigationId ?? "N/A"}`,
    `Source Investigation ID: ${report.sourceInvestigationId ?? "N/A"}`,
    `Generated At: ${formatReportDate(report.generatedAt)}`,
    `Investigation Status: ${formatReportStatus(report.status)}`,
    `Stop Reason: ${report.stopReason ?? "N/A"}`,
    `Root Cause: ${getRootCauseConfirmationLabel(report.rootCauseConfirmed)}`,
    "",
    getReportStatusMessage(report.status),
    "",
  ]

  report.sections.forEach(
    (section, index) => {
      lines.push(
        "-".repeat(70),
        `${index + 1}. ${section.title.toUpperCase()}`,
        "-".repeat(70),
        "",
        renderReportContent(section.content),
        "",
      )
    },
  )

  if (report.readableReport) {
    lines.push(
      "-".repeat(70),
      "BACKEND-GENERATED REPORT",
      "-".repeat(70),
      "",
      report.readableReport,
      "",
    )
  }

  lines.push(
    "=".repeat(70),
    "IMPORTANT NOTICE",
    "=".repeat(70),
    "",
    "Investigation findings are based on available evidence.",
    "Ranked candidates do not establish confirmed causality.",
    "Recommendations are advisory and require operational review.",
    "No automatic remediation is performed.",
    "Review sensitive operational information before sharing.",
    "",
    "Generated by RootTrace AI",
    "Evidence-Driven Incident Intelligence",
    "=".repeat(70),
  )

  return lines.join("\n")
}

/* =====================================================
   8. STRUCTURED JSON EXPORT
===================================================== */

export function buildReportExport(
  report: InvestigationReport,
) {
  return {
    export_version: "1.0.0",

    exported_at:
      new Date().toISOString(),

    application:
      "RootTrace AI",

    investigation_id:
      report.investigationId,

    investigation_status:
      report.status,

    root_cause_confirmed:
      report.rootCauseConfirmed,

    automatic_remediation:
      false,

    human_review_required:
      true,

    report:
      report.rawReport,

    limitations: [
      "Findings depend on available investigation evidence.",
      "Ranked root cause candidates are not confirmed diagnoses.",
      "Recommendations require operational review.",
      "Review sensitive information before sharing this report.",
    ],
  }
}

/* =====================================================
   9. REPORT FILE DOWNLOAD
===================================================== */

export function getReportFilename(
  report: InvestigationReport,
  format: ReportExportFormat,
): string {
  const safeId = (
    report.investigationId ??
    "unknown-investigation"
  ).replace(
    /[^a-zA-Z0-9_-]/g,
    "_",
  )

  const extension =
    format === "JSON"
      ? "json"
      : "txt"

  return (
    `roottrace-investigation-${safeId}.${extension}`
  )
}

export function downloadInvestigationReport(
  report: InvestigationReport,
  format: ReportExportFormat,
): void {
  const content =
    format === "JSON"
      ? JSON.stringify(
          buildReportExport(report),
          null,
          2,
        )
      : buildReadableReport(report)

  const mimeType =
    format === "JSON"
      ? "application/json;charset=utf-8"
      : "text/plain;charset=utf-8"

  const blob = new Blob(
    [content],
    {
      type: mimeType,
    },
  )

  const url =
    URL.createObjectURL(blob)

  const anchor =
    document.createElement("a")

  anchor.href = url

  anchor.download =
    getReportFilename(
      report,
      format,
    )

  document.body.appendChild(anchor)

  anchor.click()

  anchor.remove()

  window.setTimeout(
    () => URL.revokeObjectURL(url),
    1000,
  )
}

/* =====================================================
   10. PRINT / SAVE AS PDF
===================================================== */

export function printInvestigationReport(
  report: InvestigationReport,
): boolean {
  const printWindow =
    window.open(
      "",
      "_blank",
      "width=1000,height=800",
    )

  if (!printWindow) {
    return false
  }

  printWindow.opener = null

  const document =
    printWindow.document

  document.title =
    report.reportTitle

  const style =
    document.createElement("style")

  style.textContent = `
    @page {
      size: A4;
      margin: 18mm;
    }

    body {
      margin: 0;
      padding: 32px;
      color: #172033;
      background: #ffffff;
      font-family: Arial, sans-serif;
    }

    .report-header {
      border-bottom: 2px solid #4f46e5;
      padding-bottom: 18px;
      margin-bottom: 24px;
    }

    .brand {
      color: #4f46e5;
      font-size: 14px;
      font-weight: bold;
      letter-spacing: 2px;
    }

    h1 {
      font-size: 24px;
      line-height: 1.4;
    }

    .subtitle {
      font-size: 12px;
      color: #64748b;
    }

    pre {
      font-family: Arial, sans-serif;
      font-size: 10.5pt;
      line-height: 1.65;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
    }

    @media print {
      body {
        padding: 0;
      }
    }
  `

  document.head.appendChild(style)

  const header =
    document.createElement("header")

  header.className =
    "report-header"

  const brand =
    document.createElement("div")

  brand.className = "brand"
  brand.textContent = "ROOTTRACE AI"

  const title =
    document.createElement("h1")

  title.textContent =
    report.reportTitle

  const subtitle =
    document.createElement("p")

  subtitle.className = "subtitle"

  subtitle.textContent =
    "Evidence-Driven Incident Intelligence"

  header.append(
    brand,
    title,
    subtitle,
  )

  const content =
    document.createElement("pre")

  content.textContent =
    buildReadableReport(report)

  document.body.append(
    header,
    content,
  )

  printWindow.focus()

  printWindow.setTimeout(() => {
    printWindow.print()
  }, 250)

  return true
}
