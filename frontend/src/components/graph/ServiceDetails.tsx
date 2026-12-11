import {
  Server,
  ArrowDownLeft,
  ArrowUpRight,
  Target,
  AlertTriangle,
  ScrollText,
  MousePointerClick,
  Info,
} from "lucide-react"

import {
  SectionCard,
  StatusBadge,
  EmptyState,
} from "@/components/shared"

import {
  getServiceConnections,
} from "./graph-utils"

import type {
  ServiceGraphData,
  ServiceGraphNode,
} from "./graph-utils"

import type {
  ExplorerLog,
} from "@/components/logs/log-utils"

interface ServiceDetailsProps {
  service: ServiceGraphNode | null
  graph: ServiceGraphData
  logs: ExplorerLog[]
}

export default function ServiceDetails({
  service,
  graph,
  logs,
}: ServiceDetailsProps) {
  if (!service) {
    return (
      <SectionCard
        title="Service Details"
        icon={Server}
      >
        <EmptyState
          title="No Service Selected"
          description="Click a service node in the graph to inspect its investigation details."
          icon={MousePointerClick}
        />
      </SectionCard>
    )
  }

  const connections = getServiceConnections(
    graph,
    service.id,
  )

  const serviceLogs = logs
    .filter((log) => log.service === service.id)
    .sort(
      (first, second) =>
        Date.parse(first.timestamp) -
        Date.parse(second.timestamp),
    )

  const errorLogs = serviceLogs.filter(
    (log) => log.level === "ERROR",
  )

  const firstError = errorLogs[0]

  const errorRate =
    service.totalLogs > 0
      ? (
          (service.errorCount / service.totalLogs) *
          100
        ).toFixed(1)
      : null

  const displayStatus =
    service.status === "HEALTHY"
      ? "INFO ONLY"
      : service.status

  return (
    <div className="min-w-0 space-y-5">

      {/* Service Overview */}

      <SectionCard
        title="Service Details"
        description="Selected service investigation summary."
        icon={Server}
      >
        <div className="space-y-4">

          <div className="flex flex-wrap items-center justify-between gap-3">

            <div className="flex min-w-0 items-center gap-3">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10">

                <Server className="h-5 w-5 text-indigo-400" />

              </div>

              <div className="min-w-0">

                <p className="break-all text-sm font-semibold text-slate-100">
                  {service.label}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  Observed application service
                </p>

              </div>

            </div>

            <StatusBadge status={displayStatus} />

          </div>

          {/* Log Metrics */}

          <div className="grid grid-cols-2 gap-3">

            {[
              {
                label: "Total Logs",
                value: service.totalLogs,
                color: "text-slate-100",
              },
              {
                label: "Error Events",
                value: service.errorCount,
                color: "text-red-400",
              },
              {
                label: "Warning Events",
                value: service.warningCount,
                color: "text-amber-400",
              },
              {
                label: "INFO Events",
                value: service.infoCount,
                color: "text-emerald-400",
              },
            ].map((metric) => (
              <div
                key={metric.label}
                className="rounded-xl border border-slate-800 bg-slate-950/40 p-3"
              >

                <p className="text-xs text-slate-400">
                  {metric.label}
                </p>

                <p
                  className={`mt-2 text-xl font-bold ${metric.color}`}
                >
                  {metric.value}
                </p>

              </div>
            ))}

          </div>

          {/* Observed Error Rate */}

          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">

            <div className="flex items-center justify-between gap-2">

              <p className="text-xs text-slate-400">
                Observed Log Error Rate
              </p>

              <span className="text-sm font-bold text-red-400">
                {errorRate === null
                  ? "Unavailable"
                  : `${errorRate}%`}
              </span>

            </div>

            {errorRate !== null && (
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-800">

                <div
                  className="h-full rounded-full bg-red-500"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.max(0, Number(errorRate)),
                    )}%`,
                  }}
                />

              </div>
            )}

            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              Percentage of available service logs
              classified as errors. This is not a
              request failure rate.
            </p>

          </div>

        </div>
      </SectionCard>

      {/* Root Cause Evidence */}

      <SectionCard
        title="Root Cause Assessment"
        icon={Target}
      >
        {service.isRootCauseCandidate ? (
          <div className="space-y-3">

            <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-4">

              <div className="flex items-center gap-2 text-sm font-medium text-indigo-300">

                <Target className="h-4 w-4" />

                Root Cause Candidate

              </div>

              <p className="mt-3 text-xs text-slate-400">
                Evidence Ranking Score
              </p>

              <p className="mt-1 text-3xl font-bold text-indigo-400">
                {service.rootCauseScore ?? "N/A"}
              </p>

            </div>

            <div className="flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">

              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />

              <p className="text-xs leading-relaxed text-amber-300">
                This service is a suspected root cause
                candidate. The ranking score is not
                a probability or confirmed diagnosis.
              </p>

            </div>

          </div>
        ) : (
          <p className="text-sm leading-relaxed text-slate-400">
            This service is not listed among the
            current root cause candidates. This does
            not rule out its involvement.
          </p>
        )}
      </SectionCard>

      {/* Incoming Connections */}

      <SectionCard
        title="Incoming Connections"
        description={`${connections.incoming.length} observed connections`}
        icon={ArrowDownLeft}
      >
        {connections.incoming.length === 0 ? (
          <p className="text-xs text-slate-500">
            No incoming connections observed.
          </p>
        ) : (
          <div className="space-y-2">

            {connections.incoming.map((edge) => (
              <div
                key={edge.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/40 p-3"
              >

                <div className="flex min-w-0 items-center gap-2">

                  <ArrowDownLeft className="h-4 w-4 shrink-0 text-cyan-400" />

                  <span className="break-all text-xs text-slate-300">
                    {edge.source}
                  </span>

                </div>

                {edge.weight !== null && (
                  <span className="shrink-0 text-xs text-slate-500">
                    Weight: {edge.weight}
                  </span>
                )}

              </div>
            ))}

          </div>
        )}
      </SectionCard>

      {/* Outgoing Connections */}

      <SectionCard
        title="Outgoing Connections"
        description={`${connections.outgoing.length} observed connections`}
        icon={ArrowUpRight}
      >
        {connections.outgoing.length === 0 ? (
          <p className="text-xs text-slate-500">
            No outgoing connections observed.
          </p>
        ) : (
          <div className="space-y-2">

            {connections.outgoing.map((edge) => (
              <div
                key={edge.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950/40 p-3"
              >

                <div className="flex min-w-0 items-center gap-2">

                  <ArrowUpRight className="h-4 w-4 shrink-0 text-indigo-400" />

                  <span className="break-all text-xs text-slate-300">
                    {edge.target}
                  </span>

                </div>

                {edge.weight !== null && (
                  <span className="shrink-0 text-xs text-slate-500">
                    Weight: {edge.weight}
                  </span>
                )}

              </div>
            ))}

          </div>
        )}
      </SectionCard>

      {/* Earliest Service Error */}

      {firstError && (
        <SectionCard
          title="First Observed Service Error"
          icon={AlertTriangle}
        >
          <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">

            <p className="break-words text-sm leading-relaxed text-red-300">
              {firstError.message}
            </p>

            <p className="mt-3 break-all font-mono text-[10px] text-slate-500">
              {firstError.timestamp}
            </p>

          </div>

          <p className="mt-3 text-xs leading-relaxed text-slate-500">
            Earliest recorded error for this service,
            not necessarily the beginning of the incident.
          </p>

        </SectionCard>
      )}

      {/* Service Logs */}

      <SectionCard
        title="Service Logs"
        description={`${serviceLogs.length} available log events`}
        icon={ScrollText}
      >
        {serviceLogs.length === 0 ? (
          <EmptyState
            title="No Logs Available"
            description="Individual log events are unavailable for this service."
            icon={ScrollText}
          />
        ) : (
          <div className="max-h-[450px] space-y-3 overflow-y-auto pr-1">

            {serviceLogs.map((log, index) => (
              <div
                key={`${log.timestamp}-${index}`}
                className={`rounded-lg border p-3 ${
                  log.level === "ERROR"
                    ? "border-red-500/20 bg-red-500/5"
                    : log.level === "WARNING"
                      ? "border-amber-500/20 bg-amber-500/5"
                      : "border-slate-800 bg-slate-950/40"
                }`}
              >

                <StatusBadge status={log.level} />

                <p className="mt-2 break-words text-xs leading-relaxed text-slate-300">
                  {log.message}
                </p>

                <p className="mt-2 break-all font-mono text-[10px] text-slate-500">
                  {log.timestamp}
                </p>

              </div>
            ))}

          </div>
        )}
      </SectionCard>

      <p className="text-[11px] leading-relaxed text-slate-500">
        Connections represent observed service
        transitions, not independently verified
        causal dependencies.
      </p>

    </div>
  )
}