import { Link } from "react-router-dom"

import {
  LayoutDashboard,
  ScrollText,
  Route,
  Network,
  Activity,
  AlertTriangle,
  Bot,
  Fingerprint,
  BrainCircuit,
  Wrench,
  Target,
  Clock,
  Plus,
  ArrowRight,
  ShieldCheck,
} from "lucide-react"

import {
  PageHeader,
  MetricCard,
  SectionCard,
  StatusBadge,
  InvestigationRequired,
  LoadingState,
  EmptyState,
  ErrorState,
  KeyValueList,
} from "@/components/shared"

import {
  useInvestigationStore,
} from "@/stores/investigation.store"

import { ROUTES } from "@/routes/paths"

export default function OverviewPage() {
  const result = useInvestigationStore(
    (state) => state.result,
  )

  const runStatus = useInvestigationStore(
    (state) => state.runStatus,
  )

  const response = useInvestigationStore(
    (state) => state.response,
  )

  const header = (
    <PageHeader
      title="Incident Overview"
      description="Centralized intelligence for evidence-driven incident investigation."
      icon={LayoutDashboard}
      actions={
        <Link
          to={ROUTES.investigation}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          New Investigation
        </Link>
      }
    />
  )

  if (runStatus === "running") {
    return (
      <div className="space-y-6">
        {header}

        <LoadingState
          title="Investigation in Progress"
          description="The dashboard will display findings when the investigation request completes."
        />
      </div>
    )
  }

  if (!result) {
    return (
      <div className="space-y-6">
        {header}

        {runStatus === "error" && (
          <ErrorState
            title="Investigation Request Failed"
            message="Return to the investigation workspace to review your input and retry."
          />
        )}

        {runStatus === "success" && response && (
          <SectionCard title="Latest Request Status">
            <StatusBadge status={response.status} />
          </SectionCard>
        )}

        <InvestigationRequired
          description="Run a simulated incident, submit application logs or upload a JSON file to populate your incident intelligence dashboard."
        />

        <div className="grid gap-4 md:grid-cols-3">

          <SectionCard
            title="Trace Intelligence"
            icon={Route}
          >
            <p className="text-sm leading-relaxed text-slate-400">
              Correlate distributed application logs
              and reconstruct request execution paths.
            </p>
          </SectionCard>

          <SectionCard
            title="ML Anomaly Detection"
            icon={Activity}
          >
            <p className="text-sm leading-relaxed text-slate-400">
              Identify abnormal request behaviour,
              including anomalies without explicit errors.
            </p>
          </SectionCard>

          <SectionCard
            title="Multi-Agent Investigation"
            icon={Bot}
          >
            <p className="text-sm leading-relaxed text-slate-400">
              Generate hypotheses, verify evidence,
              detect contradictions and recommend actions.
            </p>
          </SectionCard>

        </div>
      </div>
    )
  }

  const investigation = result.investigation

  const summary = investigation.summary

  const anomalyDetection =
    investigation.anomaly_detection

  const rootCauses =
    summary.root_cause_candidates ?? []

  const supportedHypotheses =
    result.hypotheses.filter(
      (item) => item.status === "SUPPORTED",
    )

  const contradictedHypotheses =
    result.hypotheses.filter(
      (item) => item.status === "CONTRADICTED",
    )

  const unresolvedHypotheses =
    result.hypotheses.filter(
      (item) =>
        item.status === "PROPOSED" ||
        item.status === "INSUFFICIENT_EVIDENCE",
    )

  const executionStats =
    result.execution_history.statistics

  return (
    <div className="space-y-6">

      {header}

      {runStatus !== "success" && (
        <div
          role="status"
          className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-300"
        >
          Displaying the retained investigation result.
          The latest request may not have completed successfully.
        </div>
      )}

      {/* Incident Status Banner */}

      <div className="rounded-xl border border-indigo-500/20 bg-gradient-to-r from-indigo-500/10 to-slate-900/50 p-5">

        <div className="flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-4">

            <div className="rounded-xl bg-indigo-500/15 p-3">
              <ShieldCheck className="h-7 w-7 text-indigo-400" />
            </div>

            <div>
              <h2 className="text-lg font-semibold text-slate-100">
                Incident Investigation Summary
              </h2>

              <p className="mt-1 break-all font-mono text-xs text-slate-400">
                {result.investigation_id}
              </p>
            </div>

          </div>

          <div className="flex flex-wrap gap-2">
            <StatusBadge
              status={
                summary.combined_status ??
                summary.status
              }
            />

            <StatusBadge status={result.status} />
          </div>

        </div>

      </div>

      {/* Observability Metrics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <MetricCard
          title="Total Logs"
          value={summary.total_logs}
          icon={ScrollText}
          description="Application logs processed"
          tone="info"
        />

        <MetricCard
          title="Total Traces"
          value={summary.total_traces}
          icon={Route}
          description="Correlated request executions"
        />

        <MetricCard
          title="Failed Traces"
          value={summary.failed_traces}
          icon={AlertTriangle}
          description="Traces containing failure events"
          tone={
            summary.failed_traces > 0
              ? "danger"
              : "success"
          }
        />

        <MetricCard
          title="Observed Services"
          value={summary.total_services}
          icon={Network}
          description="Services identified in the logs"
          tone="info"
        />

        <MetricCard
          title="Healthy Traces"
          value={summary.healthy_traces}
          icon={ShieldCheck}
          tone="success"
        />

        <MetricCard
          title="Warning Traces"
          value={summary.warning_traces}
          icon={AlertTriangle}
          tone="warning"
        />

        <MetricCard
          title="ML Anomalies"
          value={
            anomalyDetection?.summary
              ?.anomalous_traces ?? "N/A"
          }
          icon={Activity}
          description="Abnormal request behaviour"
          tone="warning"
        />

        <MetricCard
          title="Processing Time"
          value={`${result.agent_processing_time_ms.toFixed(2)} ms`}
          icon={Clock}
          description="Agent investigation processing time"
        />

      </div>

      {/* Root Cause Candidates */}

      <SectionCard
        title="Top Root Cause Candidates"
        description="Services ranked using observed failure and graph evidence."
        icon={Target}
        actions={
          <Link
            to={ROUTES.rootCause}
            className="flex items-center gap-2 text-xs font-medium text-indigo-400 hover:text-indigo-300"
          >
            View Analysis
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      >
        {rootCauses.length === 0 ? (
          <EmptyState
            title="No Root Cause Candidates"
            description="No root cause candidates were returned for this investigation."
            icon={Target}
          />
        ) : (
          <div className="space-y-3">

            {rootCauses.slice(0, 5).map(
              (candidate, index) => (
                <div
                  key={`${candidate.trace_id}-${candidate.service}-${index}`}
                  className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
                >
                  <div className="flex items-start justify-between gap-4">

                    <div className="flex min-w-0 items-start gap-3">

                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 font-bold text-indigo-400">
                        {index + 1}
                      </div>

                      <div className="min-w-0">

                        <h3 className="break-all text-sm font-semibold text-slate-100">
                          {candidate.service}
                        </h3>

                        <p className="mt-1 break-all font-mono text-xs text-slate-500">
                          Trace: {candidate.trace_id}
                        </p>

                      </div>

                    </div>

                    <div className="shrink-0 text-right">

                      <p className="text-lg font-bold text-indigo-400">
                        {candidate.score}
                      </p>

                      <p className="text-[10px] text-slate-500">
                        Evidence Score
                      </p>

                    </div>

                  </div>

                  <div className="mt-4 space-y-2">

                    {candidate.reasons.slice(0, 3).map(
                      (reason, reasonIndex) => (
                        <div
                          key={reasonIndex}
                          className="flex items-start gap-2 text-xs leading-relaxed text-slate-400"
                        >
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />

                          {reason}
                        </div>
                      ),
                    )}

                  </div>

                </div>
              ),
            )}

            <p className="text-xs leading-relaxed text-amber-400">
              Ranking scores are evidence-based scores,
              not probabilities or confirmed root causes.
            </p>

          </div>
        )}
      </SectionCard>

      {/* AI Investigation Metrics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <MetricCard
          title="Collected Evidence"
          value={result.evidence.length}
          icon={Fingerprint}
          tone="info"
        />

        <MetricCard
          title="Generated Hypotheses"
          value={result.hypotheses.length}
          icon={BrainCircuit}
        />

        <MetricCard
          title="Contradictions"
          value={result.contradictions.length}
          icon={AlertTriangle}
          tone="warning"
        />

        <MetricCard
          title="Recommended Actions"
          value={result.recommendations.length}
          icon={Wrench}
        />

      </div>

      {/* Agent and Hypothesis Summary */}

      <div className="grid gap-6 xl:grid-cols-2">

        <SectionCard
          title="Hypothesis Verification"
          description="Evidence-based hypothesis assessment."
          icon={BrainCircuit}
          actions={
            <Link
              to={ROUTES.hypotheses}
              className="text-xs text-indigo-400 hover:text-indigo-300"
            >
              View Hypotheses
            </Link>
          }
        >
          <div className="space-y-3">

            <div className="flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">

              <span className="text-sm text-emerald-400">
                Supported
              </span>

              <span className="text-xl font-bold text-emerald-400">
                {supportedHypotheses.length}
              </span>

            </div>

            <div className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-amber-500/5 p-4">

              <span className="text-sm text-amber-400">
                Unresolved
              </span>

              <span className="text-xl font-bold text-amber-400">
                {unresolvedHypotheses.length}
              </span>

            </div>

            <div className="flex items-center justify-between rounded-lg border border-red-500/20 bg-red-500/5 p-4">

              <span className="text-sm text-red-400">
                Contradicted
              </span>

              <span className="text-xl font-bold text-red-400">
                {contradictedHypotheses.length}
              </span>

            </div>

          </div>
        </SectionCard>

        <SectionCard
          title="Agent Execution Summary"
          description="Execution performance and failure recovery."
          icon={Bot}
          actions={
            <Link
              to={ROUTES.agents}
              className="text-xs text-indigo-400 hover:text-indigo-300"
            >
              View Agents
            </Link>
          }
        >
          <KeyValueList
            items={[
              {
                label: "Total Executions",
                value: executionStats.total_executions,
              },
              {
                label: "Successful Executions",
                value: executionStats.successful_executions,
              },
              {
                label: "Failed Attempts",
                value: executionStats.failed_executions,
              },
              {
                label: "Skipped Executions",
                value: executionStats.skipped_executions,
              },
              {
                label: "Recovered Invocations",
                value:
                  result.recovery_summary
                    .recovered_invocations,
              },
              {
                label: "Iterations Completed",
                value: result.iterations_completed,
              },
              {
                label: "Stop Reason",
                value: result.stop_reason,
              },
            ]}
          />
        </SectionCard>

      </div>

      {/* Investigation Limitations */}

      <SectionCard
        title="Investigation Limitations"
        icon={ShieldCheck}
      >
        <div className="space-y-3 text-sm leading-relaxed text-slate-400">

          <p>
            Findings are based on the available logs,
            observed service relationships, machine
            learning predictions and agent assessments.
          </p>

          <p>
            Supported hypotheses do not establish
            definitive causality.
          </p>

          <p>
            Recommended corrective actions require
            human approval. RootTrace AI does not
            automatically modify production systems.
          </p>

        </div>
      </SectionCard>

    </div>
  )
}