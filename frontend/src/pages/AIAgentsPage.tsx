import { useMemo } from "react"
import { Link } from "react-router-dom"

import {
  Bot,
  Activity,
  Workflow,
  Clock3,
  Repeat2,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
  BarChart3,
  ArrowRight,
  Fingerprint,
  Lightbulb,
  Info,
} from "lucide-react"

import {
  PageHeader,
  SectionCard,
  MetricCard,
  EmptyState,
  InvestigationRequired,
} from "@/components/shared"

import {
  useInvestigationStore,
} from "@/stores/investigation.store"

import {
  AgentPipeline,
  AgentExecutionTimeline,
  AgentIterationHistory,
  AgentPerformanceAnalytics,
  AgentRecoveryPanel,
  AgentReliabilityPanel,
} from "@/components/agents/AgentDashboardComponents"

import {
  extractAgentAnalysis,
  getExecutionStatistics,
  formatAgentLabel,
  formatDuration,
  getStopReasonDescription,
  type AgentAnalysis,
} from "@/components/agents/agent-utils"

import { ROUTES } from "@/routes/paths"

export default function AIAgentsPage() {
  const result = useInvestigationStore(
    (state) => state.result,
  )

  const analysis = useMemo(
    () => extractAgentAnalysis(result),
    [result],
  )

  if (!result) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Multi-Agent AI Investigation"
          description="Explore intelligent agent collaboration and iterative incident investigation."
          icon={Bot}
        />

        <InvestigationRequired
          description="Run an investigation to explore AI agent executions, investigation iterations, recovery statistics and reliability indicators."
        />
      </div>
    )
  }

  if (!analysis) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Multi-Agent AI Investigation"
          description="Inspect the intelligent investigation pipeline."
          icon={Bot}
        />

        <EmptyState
          title="Agent Analysis Unavailable"
          description="The current investigation does not contain valid agent analysis data."
          icon={AlertTriangle}
          action={
            <Link
              to={ROUTES.investigation}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500/10 px-4 py-2 text-sm text-indigo-400 hover:bg-indigo-500/20"
            >
              Run Investigation
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <AgentDashboard
      key={result.investigation_id}
      analysis={analysis}
    />
  )
}

function AgentDashboard({
  analysis,
}: {
  analysis: AgentAnalysis
}) {
  const statistics = useMemo(
    () =>
      getExecutionStatistics(
        analysis.executions,
      ),
    [analysis.executions],
  )

  const statusStyle =
    analysis.status === "COMPLETED"
      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
      : analysis.status === "PARTIAL"
        ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
        : analysis.status === "FAILED"
          ? "border-rose-500/20 bg-rose-500/10 text-rose-400"
          : "border-slate-700 bg-slate-800 text-slate-400"

  return (
    <div className="space-y-6">
      {/* Page header */}

      <PageHeader
        title="Multi-Agent AI Investigation"
        description="Explore agent collaboration, iterative reasoning, execution performance and investigation reliability."
        icon={Bot}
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

      {/* Agent system overview */}

      <div className="rounded-xl border border-indigo-500/20 bg-linear-to-br from-indigo-500/10 to-slate-950/40 p-6">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10">
              <Bot className="h-8 w-8 text-indigo-400" />
            </div>

            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
                RootTrace AI Intelligence Engine
              </p>

              <h2 className="mt-2 text-xl font-bold text-slate-100">
                Multi-Agent Investigation System
              </h2>

              <p className="mt-2 text-sm text-slate-400">
                Six specialized agents with
                iterative investigation,
                evidence verification and
                controlled finalization.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${statusStyle}`}
                >
                  {formatAgentLabel(
                    analysis.status,
                  )}
                </span>

                <span className="rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-xs text-indigo-400">
                  Version{" "}
                  {analysis.version ?? "N/A"}
                </span>

                <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400">
                  Recorded Execution Data
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Investigation metadata */}

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
            <p className="text-xs text-slate-500">
              Configured Pipeline Agents
            </p>

            <p className="mt-2 text-xl font-bold text-indigo-400">
              6
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
            <p className="text-xs text-slate-500">
              Executed Agents
            </p>

            <p className="mt-2 text-xl font-bold text-slate-100">
              {statistics.uniqueAgents}
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
            <p className="text-xs text-slate-500">
              Investigation Iterations
            </p>

            <p className="mt-2 text-xl font-bold text-slate-100">
              {analysis.iterationsCompleted ?? "N/A"}
              {" / "}
              {analysis.maxIterations ?? "N/A"}
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
            <p className="text-xs text-slate-500">
              Agent Processing Time
            </p>

            <p className="mt-2 text-xl font-bold text-sky-400">
              {formatDuration(
                analysis.processingTimeMs,
              )}
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-slate-800 bg-slate-950/40 p-3">
          <p className="text-xs text-slate-500">
            Investigation ID
          </p>

          <p className="mt-1 break-all font-mono text-xs text-slate-300">
            {analysis.investigationId ?? "Unavailable"}
          </p>
        </div>
      </div>

      {/* Execution metrics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Agent Executions"
          value={statistics.totalExecutions}
          icon={Activity}
          tone="info"
        />

        <MetricCard
          title="Successful Executions"
          value={statistics.successfulExecutions}
          icon={CheckCircle2}
          tone="success"
        />

        <MetricCard
          title="Failed Executions"
          value={statistics.failedExecutions}
          icon={AlertTriangle}
          tone="danger"
        />

        <MetricCard
          title="Execution Success Rate"
          value={
            statistics.successRate !== null
              ? `${statistics.successRate.toFixed(1)}%`
              : "N/A"
          }
          icon={BarChart3}
          tone="success"
        />
      </div>

      {/* Investigation status explanation */}

      {analysis.status === "PARTIAL" && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

          <div>
            <h3 className="text-sm font-semibold text-amber-400">
              Partial Investigation Results
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              The backend reported a partial
              investigation outcome. This may
              indicate unresolved hypotheses,
              incomplete evidence or other
              investigation limitations.
              Successful agent execution does
              not guarantee a complete diagnosis.
            </p>
          </div>
        </div>
      )}

      {/* Multi-agent pipeline */}

      <SectionCard
        title="Multi-Agent Investigation Pipeline"
        description="Inspect specialized agents and their latest recorded execution status."
        icon={Workflow}
      >
        <AgentPipeline
          executions={analysis.executions}
        />
      </SectionCard>

      {/* Investigation stop reason */}

      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-5">
        <div className="flex items-start gap-4">
          <div className="rounded-lg bg-indigo-500/10 p-3">
            <Repeat2 className="h-6 w-6 text-indigo-400" />
          </div>

          <div>
            <p className="text-xs text-slate-400">
              Iteration Controller Decision
            </p>

            <h3 className="mt-2 text-lg font-semibold text-slate-100">
              {analysis.stopReason
                ? formatAgentLabel(
                    analysis.stopReason,
                  )
                : "Unavailable"}
            </h3>

            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {getStopReasonDescription(
                analysis.stopReason,
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Execution and iteration history */}

      <div className="grid items-start gap-6 2xl:grid-cols-2">
        <SectionCard
          title="Agent Execution Timeline"
          description="Search and inspect recorded agent executions, statuses and durations."
          icon={Clock3}
        >
          <AgentExecutionTimeline
            executions={analysis.executions}
          />
        </SectionCard>

        <SectionCard
          title="Investigation Iteration History"
          description="Explore investigation cycles, controller evaluations and finalization results."
          icon={Repeat2}
        >
          <AgentIterationHistory
            analysis={analysis}
          />
        </SectionCard>
      </div>

      {/* Performance analytics */}

      <SectionCard
        title="Agent Performance Analytics"
        description="Compare recorded execution counts, success rates and agent processing durations."
        icon={BarChart3}
      >
        <AgentPerformanceAnalytics
          executions={analysis.executions}
        />
      </SectionCard>

      {/* Failure recovery */}

      <SectionCard
        title="Failure Recovery and Retry Monitoring"
        description="Inspect retry attempts, recovered invocations and unresolved agent failures."
        icon={RefreshCw}
      >
        <AgentRecoveryPanel
          analysis={analysis}
        />
      </SectionCard>

      {/* Reliability analysis */}

      <SectionCard
        title="Investigation Reliability"
        description="Review backend-reported evidence grounding and recommendation safety indicators."
        icon={ShieldCheck}
      >
        <AgentReliabilityPanel
          analysis={analysis}
        />
      </SectionCard>

      {/* Related investigation modules */}

      <SectionCard
        title="Continue Investigation"
        description="Explore additional incident evidence and analytical findings."
        icon={Fingerprint}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Link
            to="/traces"
            className="group flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-4 hover:border-indigo-500/50"
          >
            <div className="rounded-lg bg-indigo-500/10 p-3">
              <Fingerprint className="h-5 w-5 text-indigo-400" />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-slate-200">
                Trace Explorer
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Inspect correlated request events.
              </p>
            </div>

            <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-indigo-400" />
          </Link>

          <Link
            to="/anomalies"
            className="group flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-4 hover:border-sky-500/50"
          >
            <div className="rounded-lg bg-sky-500/10 p-3">
              <Activity className="h-5 w-5 text-sky-400" />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-slate-200">
                ML Anomaly Detection
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Explore abnormal trace behaviour.
              </p>
            </div>

            <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-sky-400" />
          </Link>

          <Link
            to={ROUTES.investigation}
            className="group flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-4 hover:border-emerald-500/50 md:col-span-2"
          >
            <div className="rounded-lg bg-emerald-500/10 p-3">
              <Lightbulb className="h-5 w-5 text-emerald-400" />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-slate-200">
                Start Another Investigation
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Analyze another incident using
                the multi-agent investigation engine.
              </p>
            </div>

            <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-emerald-400" />
          </Link>
        </div>
      </SectionCard>

      {/* Responsible agentic AI */}

      <SectionCard
        title="Agentic AI Interpretation"
        description="Understand the capabilities and limitations of the investigation system."
        icon={Info}
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">
            <h3 className="text-sm font-semibold text-indigo-400">
              Evidence-Based Investigation
            </h3>

            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Specialized agents process available
              evidence, generate hypotheses,
              evaluate supporting information and
              identify contradictions through
              controlled investigation iterations.
            </p>
          </div>

          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <h3 className="text-sm font-semibold text-amber-400">
              Important Limitations
            </h3>

            <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-slate-400">
              <li>
                Agent execution success is not
                equivalent to diagnosis accuracy.
              </li>

              <li>
                Hypotheses require supporting
                operational evidence.
              </li>

              <li>
                Missing or incomplete logs may
                limit investigation conclusions.
              </li>

              <li>
                The investigation engine supports
                deterministic processing and
                optional LLM integration.
                Provider usage is not established
                by execution statistics alone.
              </li>

              <li>
                This dashboard displays recorded
                execution history, not live
                agent streaming.
              </li>

              <li>
                Remediation recommendations
                require human review and approval.
                Automatic operational changes
                are not performed.
              </li>
            </ul>
          </div>
        </div>
      </SectionCard>
    </div>
  )
}