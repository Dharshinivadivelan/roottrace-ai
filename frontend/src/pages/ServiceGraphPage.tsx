import { useMemo, useState } from "react"

import {
  ReactFlow,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
} from "@xyflow/react"

import type { NodeTypes } from "@xyflow/react"

import "@xyflow/react/dist/style.css"

import {
  Network,
  Server,
  AlertTriangle,
  Target,
  ArrowRight,
  ArrowDown,
  GitBranch,
  Info,
} from "lucide-react"

import {
  PageHeader,
  MetricCard,
  SectionCard,
  EmptyState,
  InvestigationRequired,
  LoadingState,
} from "@/components/shared"

import {
  useInvestigationStore,
} from "@/stores/investigation.store"

import {
  extractLogs,
} from "@/components/logs/log-utils"

import {
  transformServiceGraph,
  getGraphStatistics,
} from "@/components/graph/graph-utils"

import {
  createGraphLayout,
} from "@/components/graph/graph-layout"

import type {
  LayoutDirection,
  FlowServiceNode,
} from "@/components/graph/graph-layout"

import ServiceNode from "@/components/graph/ServiceNode"

import ServiceDetails from "@/components/graph/ServiceDetails"

import { identifyFailureSequences, highlightFailureEdges, getFailureStatistics } from "@/components/graph/propagation-utils"

const nodeTypes: NodeTypes = {
  service: ServiceNode,
}

const STATUS_COLORS = {
  ERROR: "#ef4444",
  WARNING: "#f59e0b",
  HEALTHY: "#10b981",
  UNKNOWN: "#64748b",
}

export default function ServiceGraphPage() {
  const result = useInvestigationStore(
    (state) => state.result,
  )

  const runStatus = useInvestigationStore(
    (state) => state.runStatus,
  )

  const [direction, setDirection] =
    useState<LayoutDirection>("LR")

  const [showFailureTransitions, setShowFailureTransitions] = useState(true)

  const [selectedServiceId, setSelectedServiceId] =
    useState<string | null>(null)

  const logs = useMemo(
    () => extractLogs(result?.investigation) ?? [],
    [result],
  )

  const graph = useMemo(
    () =>
      transformServiceGraph(
        result?.investigation.service_graph,
        logs,
        result?.investigation.summary
          .root_cause_candidates ?? [],
      ),
    [result, logs],
  )

  const statistics = useMemo(
    () => getGraphStatistics(graph),
    [graph],
  )

  const layout = useMemo(
    () => createGraphLayout(graph, direction),
    [graph, direction],
  )

  const failureSequences = useMemo(() => identifyFailureSequences(graph, logs), [graph, logs])
  const failureStatistics = useMemo(() => getFailureStatistics(failureSequences), [failureSequences])
  const displayEdges = useMemo(() => highlightFailureEdges(layout.edges, failureSequences, showFailureTransitions), [layout.edges, failureSequences, showFailureTransitions])

  const selectedService =
    graph.nodes.find(
      (node) => node.id === selectedServiceId,
    ) ?? null

  const nodes = useMemo(
    () =>
      layout.nodes.map((node) => ({
        ...node,

        selected: node.id === selectedService?.id,
      })),
    [layout.nodes, selectedService],
  )

  const header = (
    <PageHeader
      title="Service Graph"
      description="Explore observed service connections, error events and suspected root cause services."
      icon={Network}
    />
  )

  if (runStatus === "running") {
    return (
      <div className="space-y-6">

        {header}

        <LoadingState
          title="Investigation in Progress"
          description="The service graph will be available when investigation completes."
        />

      </div>
    )
  }

  if (!result) {
    return (
      <div className="space-y-6">

        {header}

        <InvestigationRequired
          description="Run an investigation to visualize observed application service connections."
        />

      </div>
    )
  }

  return (
    <div className="space-y-6">

      {header}

      {runStatus !== "success" && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-300">

          Displaying the retained investigation graph.

        </div>
      )}

      {/* Graph Metrics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

        <MetricCard
          title="Observed Services"
          value={statistics.totalServices}
          icon={Server}
          tone="info"
        />

        <MetricCard
          title="Service Connections"
          value={statistics.totalConnections}
          icon={GitBranch}
          tone="info"
        />

        <MetricCard
          title="Services with Errors"
          value={statistics.errorServices}
          icon={AlertTriangle}
          tone="danger"
        />

        <MetricCard
          title="Root Cause Candidates"
          value={statistics.rootCauseCandidates}
          icon={Target}
          tone="warning"
        />

      </div>

      {/* Graph Legend */}

      <SectionCard
        title="Graph Legend"
        description="Node indicators represent available investigation evidence."
        icon={Info}
      >
        <div className="flex flex-wrap gap-x-6 gap-y-3">

          {[
            {
              label: "Error Detected",
              color: "bg-red-400",
            },
            {
              label: "Warning Events",
              color: "bg-amber-400",
            },
            {
              label: "INFO Only",
              color: "bg-emerald-400",
            },
            {
              label: "Unknown Status",
              color: "bg-slate-400",
            },
            {
              label: "Root Cause Candidate",
              color: "bg-indigo-400",
            },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-2"
            >

              <span
                className={`h-2.5 w-2.5 rounded-full ${item.color}`}
              />

              <span className="text-xs text-slate-300">
                {item.label}
              </span>

            </div>
          ))}

        </div>
      </SectionCard>

      {/* Graph Workspace */}

      <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_360px]">

        <div className="min-w-0 space-y-5">

          <SectionCard
            title="Interactive Service Graph"
            description="Select a service to inspect its logs, connections and investigation evidence."
            icon={Network}
          >

            {/* Layout Controls */}

            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">

              <div className="flex flex-wrap gap-2">

                <button
                  type="button"
                  aria-pressed={direction === "LR"}
                  onClick={() => setDirection("LR")}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                    direction === "LR"
                      ? "border-indigo-500/40 bg-indigo-500/10 text-indigo-300"
                      : "border-slate-700 text-slate-400 hover:bg-slate-800"
                  }`}
                >

                  <ArrowRight className="h-4 w-4" />

                  Horizontal

                </button>

                <button
                  type="button"
                  aria-pressed={direction === "TB"}
                  onClick={() => setDirection("TB")}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-colors ${
                    direction === "TB"
                      ? "border-indigo-500/40 bg-indigo-500/10 text-indigo-300"
                      : "border-slate-700 text-slate-400 hover:bg-slate-800"
                  }`}
                >

                  <ArrowDown className="h-4 w-4" />

                  Vertical

                </button>

              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedServiceId(null)
                }
                disabled={!selectedService}
                className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >

                Clear Selection

              </button>

            </div>

            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-slate-800 p-4">
              <div>
                <p className="text-sm font-medium text-slate-200">Failure Transitions</p>
                <p className="text-xs text-slate-400">{failureStatistics.highlightedConnections} matching observed connections</p>
              </div>
              <button type="button" role="switch" aria-label="Show failure transitions" aria-checked={showFailureTransitions} onClick={() => setShowFailureTransitions(previous => !previous)} className={`rounded-lg border px-3 py-2 text-xs ${showFailureTransitions ? "border-red-500 bg-red-500/10 text-red-300" : "border-slate-700 text-slate-400"}`}>
                {showFailureTransitions ? "ON" : "OFF"}
              </button>
            </div>

            {/* Graph Canvas */}

            {graph.nodes.length === 0 ? (
              <EmptyState
                title="No Service Graph Available"
                description="The investigation does not contain usable service graph data."
                icon={Network}
              />
            ) : (
              <div className="h-[580px] w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-950">

                <ReactFlow<FlowServiceNode>
                  key={`${result.investigation_id}-${direction}`}
                  nodes={nodes}
                  edges={displayEdges}
                  nodeTypes={nodeTypes}

                  fitView

                  fitViewOptions={{
                    padding: 0.2,
                    maxZoom: 1.2,
                  }}

                  minZoom={0.1}
                  maxZoom={2}

                  nodesDraggable={false}
                  nodesConnectable={false}
                  elementsSelectable

                  panOnDrag
                  zoomOnScroll
                  zoomOnPinch

                  className="dark"

                  onNodeClick={(_, node) => {
                    setSelectedServiceId(node.id)
                  }}

                  onPaneClick={() => {
                    setSelectedServiceId(null)
                  }}
                >

                  <Background
                    variant={BackgroundVariant.Dots}
                    gap={22}
                    size={1}
                    color="#263244"
                  />

                  <Controls
                    position="bottom-left"
                    showInteractive={false}
                  />

                  <MiniMap
                    position="bottom-right"
                    pannable
                    zoomable
                    nodeColor={(node) => {
                      const status = node.data.status
                      if (status === "ERROR" || status === "WARNING" || status === "HEALTHY" || status === "UNKNOWN") {
                        return STATUS_COLORS[status]
                      }
                      return STATUS_COLORS.UNKNOWN
                    }}
                    nodeStrokeWidth={2}
                    maskColor="rgba(2, 6, 23, 0.75)"
                    style={{
                      backgroundColor: "#0f172a",
                      border: "1px solid #334155",
                      borderRadius: 8,
                    }}
                  />

                </ReactFlow>

              </div>
            )}

            <div className="mt-4 flex items-start gap-2 rounded-lg border border-indigo-500/15 bg-indigo-500/5 p-3">

              <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />

              <p className="text-xs leading-relaxed text-slate-400">

                Directed connections represent observed
                service transitions. They do not establish
                independently verified causal dependencies.

                Root cause highlights indicate candidates,
                not confirmed diagnoses.

              </p>

            </div>

          </SectionCard>

          <SectionCard title="Observed Failure Sequences" description="Chronological error events within correlated traces." icon={AlertTriangle}>
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                {[
                  { label: "Traces with Errors", value: failureStatistics.failedTraces },
                  { label: "Services with Errors", value: failureStatistics.observedErrorServices.length },
                  { label: "Matching Connections", value: failureStatistics.highlightedConnections },
                ].map(metric => (
                  <div key={metric.label} className="rounded-xl border border-red-500/20 bg-red-500/5 p-3">
                    <p className="text-xs text-slate-400">{metric.label}</p>
                    <p className="mt-2 text-xl font-bold text-red-400">{metric.value}</p>
                  </div>
                ))}
              </div>
              {failureSequences.length === 0 ? (
                <EmptyState title="No Correlated Error Sequences" description="No correlated error events are available." icon={AlertTriangle} />
              ) : (
                <div className="max-h-[500px] space-y-3 overflow-y-auto">
                  {failureSequences.map(sequence => (
                    <div key={sequence.traceId} className="rounded-xl border border-slate-800 p-4">
                      <p className="break-all font-mono text-xs text-indigo-300">{sequence.traceId}</p>
                      <p className="mt-3 text-xs text-red-400">First Observed Error Service</p>
                      <p className="mt-1 break-all text-sm text-slate-200">{sequence.firstErrorService}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {sequence.observedServices.map((service, index) => (
                          <div key={`${service}-${index}`} className="flex items-center gap-2">
                            {index > 0 && <ArrowRight className="h-4 w-4 text-slate-500" />}
                            <button type="button" disabled={!graph.nodes.some(node => node.id === service)} onClick={() => setSelectedServiceId(service)} className="rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-300 disabled:opacity-50">{service}</button>
                          </div>
                        ))}
                      </div>
                      <p className="mt-3 text-xs text-slate-500">{sequence.edgeIds.length} matching graph connections</p>
                    </div>
                  ))}
                </div>
              )}
              <p className="text-xs text-amber-300">Chronological error observations do not establish causal propagation or confirm the root cause.</p>
            </div>
          </SectionCard>

          {/* Service Status Distribution */}

          <SectionCard
            title="Service Status Distribution"
            description="Classification based on available application logs."
            icon={Server}
          >

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">

              {[
                {
                  label: "Error Services",
                  value: statistics.errorServices,
                  color: "text-red-400",
                },
                {
                  label: "Warning Services",
                  value: statistics.warningServices,
                  color: "text-amber-400",
                },
                {
                  label: "INFO-only Services",
                  value: statistics.healthyServices,
                  color: "text-emerald-400",
                },
                {
                  label: "Unknown Services",
                  value: statistics.unknownServices,
                  color: "text-slate-400",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
                >

                  <p className="text-xs text-slate-400">
                    {item.label}
                  </p>

                  <p
                    className={`mt-2 text-2xl font-bold ${item.color}`}
                  >
                    {item.value}
                  </p>

                </div>
              ))}

            </div>

          </SectionCard>

        </div>

        {/* Selected Service Details */}

        <ServiceDetails
          service={selectedService}
          graph={graph}
          logs={logs}
        />

      </div>

    </div>
  )
}