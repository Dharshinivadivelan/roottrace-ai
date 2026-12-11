import { describe, expect, it } from "vitest"

import { renderToStaticMarkup } from "react-dom/server"

import { MemoryRouter } from "react-router-dom"

import { Activity } from "lucide-react"

import {
  PageHeader,
  MetricCard,
  StatusBadge,
  SectionCard,
  EmptyState,
  LoadingState,
  ErrorState,
  SkeletonGrid,
  InvestigationRequired,
  KeyValueList,
} from "../src/components/shared"

describe("Shared dashboard components", () => {
  it("renders page title and description", () => {
    const html = renderToStaticMarkup(
      <PageHeader
        title="Overview"
        description="Incident summary"
        icon={Activity}
      />,
    )

    expect(html).toContain("Overview")
    expect(html).toContain("Incident summary")
  })

  it("renders page actions", () => {
    const html = renderToStaticMarkup(
      <PageHeader
        title="Overview"
        description="Summary"
        icon={Activity}
        actions={<button>Refresh</button>}
      />,
    )

    expect(html).toContain("Refresh")
  })

  it("renders metric values", () => {
    const html = renderToStaticMarkup(
      <MetricCard
        title="Total Logs"
        value={125}
        icon={Activity}
      />,
    )

    expect(html).toContain("Total Logs")
    expect(html).toContain("125")
  })

  it("preserves zero metric values", () => {
    const html = renderToStaticMarkup(
      <MetricCard
        title="Failed Traces"
        value={0}
        icon={Activity}
      />,
    )

    expect(html).toContain(">0<")
  })

  it("renders successful status", () => {
    const html = renderToStaticMarkup(
      <StatusBadge status="COMPLETED" />,
    )

    expect(html).toContain("COMPLETED")
    expect(html).toContain("text-emerald-400")
  })

  it("renders failed status", () => {
    const html = renderToStaticMarkup(
      <StatusBadge status="FAILED" />,
    )

    expect(html).toContain("text-red-400")
  })

  it("formats status labels", () => {
    const html = renderToStaticMarkup(
      <StatusBadge status="INSUFFICIENT_EVIDENCE" />,
    )

    expect(html).toContain("INSUFFICIENT EVIDENCE")
  })

  it("supports unknown statuses", () => {
    const html = renderToStaticMarkup(
      <StatusBadge status="UNKNOWN_STATUS" />,
    )

    expect(html).toContain("UNKNOWN STATUS")
    expect(html).toContain("text-slate-400")
  })

  it("renders section content", () => {
    const html = renderToStaticMarkup(
      <SectionCard title="Evidence">
        <p>Collected evidence</p>
      </SectionCard>,
    )

    expect(html).toContain("Evidence")
    expect(html).toContain("Collected evidence")
  })

  it("renders empty state messages", () => {
    const html = renderToStaticMarkup(
      <EmptyState
        title="No Data"
        description="Start an investigation"
      />,
    )

    expect(html).toContain("No Data")
    expect(html).toContain("Start an investigation")
  })

  it("renders accessible loading status", () => {
    const html = renderToStaticMarkup(
      <LoadingState title="Investigating" />,
    )

    expect(html).toContain('role="status"')
    expect(html).toContain("Investigating")
  })

  it("renders accessible error messages", () => {
    const html = renderToStaticMarkup(
      <ErrorState message="Backend unavailable" />,
    )

    expect(html).toContain('role="alert"')
    expect(html).toContain("Backend unavailable")
  })

  it("renders retry action when supplied", () => {
    const html = renderToStaticMarkup(
      <ErrorState
        message="Connection failed"
        onRetry={() => undefined}
      />,
    )

    expect(html).toContain("Try Again")
  })

  it("does not render unnecessary retry actions", () => {
    const html = renderToStaticMarkup(
      <ErrorState message="Invalid data" />,
    )

    expect(html).not.toContain("Try Again")
  })

  it("renders requested skeleton count", () => {
    const html = renderToStaticMarkup(
      <SkeletonGrid count={3} />,
    )

    expect(
      html.match(/animate-pulse/g),
    ).toHaveLength(3)
  })

  it("links to investigation workspace", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <InvestigationRequired />
      </MemoryRouter>,
    )

    expect(html).toContain('href="/investigation"')
    expect(html).toContain("Start Investigation")
  })

  it("renders key-value information", () => {
    const html = renderToStaticMarkup(
      <KeyValueList
        items={[
          {
            label: "Model",
            value: "LOF",
          },
        ]}
      />,
    )

    expect(html).toContain("Model")
    expect(html).toContain("LOF")
  })

  it("handles missing values", () => {
    const html = renderToStaticMarkup(
      <KeyValueList
        items={[
          {
            label: "Model",
            value: null,
          },
        ]}
      />,
    )

    expect(html).toContain("Not available")
  })
})