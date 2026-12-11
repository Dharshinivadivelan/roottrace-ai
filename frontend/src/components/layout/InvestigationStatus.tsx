import {
  Circle,
  LoaderCircle,
  CheckCircle2,
  AlertCircle,
  CircleStop,
} from "lucide-react"

import {
  useInvestigationStore,
} from "@/stores/investigation.store"

export default function InvestigationStatus() {
  const runStatus = useInvestigationStore(
    (state) => state.runStatus,
  )

  const result = useInvestigationStore(
    (state) => state.result,
  )

  const response = useInvestigationStore(
    (state) => state.response,
  )

  const configurations = {
    idle: {
      label: "No Active Investigation",
      icon: Circle,
      color: "text-slate-500",
    },

    running: {
      label: "Investigating",
      icon: LoaderCircle,
      color: "text-indigo-400",
    },

    success: {
      label: "Response Received",
      icon: CheckCircle2,
      color: "text-emerald-400",
    },

    error: {
      label: "Request Failed",
      icon: AlertCircle,
      color: "text-red-400",
    },

    cancelled: {
      label: "Cancelled",
      icon: CircleStop,
      color: "text-amber-400",
    },
  }

  let configuration = configurations[runStatus]

  if (runStatus === "success") {
    const status = result?.status ?? response?.status

    switch (status) {
      case "FAILED":
      case "INVESTIGATION_FAILED":
      case "INGESTION_FAILED":
        configuration = {
          label: "Investigation Failed",
          icon: AlertCircle,
          color: "text-red-400",
        }
        break

      case "PARTIAL":
      case "PARTIAL_SUCCESS":
        configuration = {
          label: "Partial Results",
          icon: AlertCircle,
          color: "text-amber-400",
        }
        break

      case "NO_DATA":
        configuration = {
          label: "No Data",
          icon: Circle,
          color: "text-slate-400",
        }
        break

      case "COMPLETED":
        configuration = {
          label: "Investigation Complete",
          icon: CheckCircle2,
          color: "text-emerald-400",
        }
        break
    }
  }

  const Icon = configuration.icon

  return (
    <div
      role="status"
      title={configuration.label}
      className={[
        "flex items-center gap-2 text-xs font-medium",
        configuration.color,
      ].join(" ")}
    >
      <Icon
        className={[
          "h-4 w-4 shrink-0",
          runStatus === "running"
            ? "animate-spin"
            : "",
        ].join(" ")}
      />

      <span className="hidden xl:inline">
        {configuration.label}
      </span>
    </div>
  )
}