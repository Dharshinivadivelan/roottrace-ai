import {
  Wifi,
  WifiOff,
  LoaderCircle,
  AlertTriangle,
} from "lucide-react"

import {
  useAgentSystemStatus,
} from "@/hooks/useSystemQueries"

export default function SystemStatus() {
  const query = useAgentSystemStatus()

  if (query.isPending) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/50 px-3 py-2 text-xs text-slate-400"
      >
        <LoaderCircle className="h-4 w-4 animate-spin" />

        <span className="hidden sm:inline">
          Connecting
        </span>
      </div>
    )
  }

  if (query.isError) {
    const hasPreviousData = Boolean(query.data)

    return (
      <button
        type="button"
        onClick={() => void query.refetch()}
        title="Connection check failed. Click to retry."
        className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-400"
      >
        {hasPreviousData ? (
          <AlertTriangle className="h-4 w-4" />
        ) : (
          <WifiOff className="h-4 w-4" />
        )}

        <span className="hidden sm:inline">
          {hasPreviousData
            ? "Status Uncertain"
            : "Backend Unreachable"}
        </span>
      </button>
    )
  }

  return (
    <div
      role="status"
      title="Agent status endpoint is reachable"
      className="flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-400"
    >
      <Wifi className="h-4 w-4" />

      <span className="hidden sm:inline">
        Backend Connected
      </span>

      <span className="h-2 w-2 rounded-full bg-emerald-400" />
    </div>
  )
}