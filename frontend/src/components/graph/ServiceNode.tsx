import { memo } from "react"

import {
  Handle,
  Position,
} from "@xyflow/react"

import type { NodeProps } from "@xyflow/react"

import {
  Server,
  AlertTriangle,
  ShieldCheck,
  Activity,
  Target,
  HelpCircle,
} from "lucide-react"

import type { FlowServiceNode } from "./graph-layout"
import type { ServiceStatus } from "./graph-utils"

const STATUS_CONFIG = {
  ERROR: {
    label: "Error Detected",
    icon: AlertTriangle,
    text: "text-red-400",
    background: "bg-red-500/10",
    border: "border-red-500/40",
    dot: "bg-red-400",
  },

  WARNING: {
    label: "Warning",
    icon: Activity,
    text: "text-amber-400",
    background: "bg-amber-500/10",
    border: "border-amber-500/40",
    dot: "bg-amber-400",
  },

  HEALTHY: {
    label: "INFO Only",
    icon: ShieldCheck,
    text: "text-emerald-400",
    background: "bg-emerald-500/10",
    border: "border-emerald-500/40",
    dot: "bg-emerald-400",
  },

  UNKNOWN: {
    label: "Unknown",
    icon: HelpCircle,
    text: "text-slate-400",
    background: "bg-slate-500/10",
    border: "border-slate-700",
    dot: "bg-slate-400",
  },
} satisfies Record<
  ServiceStatus,
  {
    label: string
    icon: typeof Server
    text: string
    background: string
    border: string
    dot: string
  }
>

function ServiceNode({
  data,
  selected,
  sourcePosition,
  targetPosition,
}: NodeProps<FlowServiceNode>) {
  const config =
    STATUS_CONFIG[data.status] ??
    STATUS_CONFIG.UNKNOWN

  const StatusIcon = config.icon

  return (
    <div
      className={`
        relative h-[150px] w-[240px]
        rounded-xl border bg-slate-900 p-3
        transition-colors
        ${config.border}
        ${
          selected
            ? "ring-2 ring-indigo-400"
            : ""
        }
        ${
          data.isRootCauseCandidate
            ? "shadow-[0_0_20px_rgba(99,102,241,0.25)]"
            : ""
        }
      `}
    >
      <Handle
        type="target"
        position={targetPosition ?? Position.Left}
        isConnectable={false}
        className="!h-3 !w-3 !border-slate-900 !bg-slate-400"
      />

      {/* Service Header */}

      <div className="flex items-center gap-2">

        <div
          className={`
            flex h-9 w-9 shrink-0
            items-center justify-center
            rounded-lg
            ${config.background}
          `}
        >
          <Server
            className={`h-5 w-5 ${config.text}`}
          />
        </div>

        <div className="min-w-0 flex-1">

          <p
            title={data.label}
            className="truncate text-xs font-semibold text-slate-100"
          >
            {data.label}
          </p>

          <div
            className={`mt-1 flex items-center gap-1.5 text-[10px] ${config.text}`}
          >
            <StatusIcon className="h-3 w-3" />

            {config.label}
          </div>

        </div>

        <span
          className={`h-2 w-2 shrink-0 rounded-full ${config.dot}`}
        />

      </div>

      {/* Log Statistics */}

      <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg border border-slate-800 bg-slate-950/60 p-2">

        <div className="text-center">

          <p className="text-xs font-bold text-slate-200">
            {data.totalLogs}
          </p>

          <p className="text-[9px] text-slate-500">
            Logs
          </p>

        </div>

        <div className="border-x border-slate-800 text-center">

          <p className="text-xs font-bold text-red-400">
            {data.errorCount}
          </p>

          <p className="text-[9px] text-slate-500">
            Errors
          </p>

        </div>

        <div className="text-center">

          <p className="text-xs font-bold text-amber-400">
            {data.warningCount}
          </p>

          <p className="text-[9px] text-slate-500">
            Warnings
          </p>

        </div>

      </div>

      {/* Root Cause Candidate */}

      {data.isRootCauseCandidate && (
        <div className="mt-2 flex items-center justify-between gap-1 rounded-md border border-indigo-500/25 bg-indigo-500/10 px-2 py-1">

          <div className="flex items-center gap-1 text-[9px] font-medium text-indigo-300">

            <Target className="h-3 w-3" />

            Root Cause Candidate

          </div>

          {data.rootCauseScore !== null && (
            <span className="text-[10px] font-bold text-indigo-300">
              {data.rootCauseScore}
            </span>
          )}

        </div>
      )}

      <Handle
        type="source"
        position={sourcePosition ?? Position.Right}
        isConnectable={false}
        className="!h-3 !w-3 !border-slate-900 !bg-slate-400"
      />

    </div>
  )
}

export default memo(ServiceNode)