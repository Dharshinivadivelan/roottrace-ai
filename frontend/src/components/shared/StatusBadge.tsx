interface StatusBadgeProps {
  status: string
  showDot?: boolean
}

const statusStyles: Record<string, string> = {
  COMPLETED:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",

  SUCCESS:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",

  HEALTHY:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",

  SUPPORTED:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",

  NORMAL:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",

  AVAILABLE:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",

  FAILED:
    "border-red-500/20 bg-red-500/10 text-red-400",

  FAILURE_DETECTED:
    "border-red-500/20 bg-red-500/10 text-red-400",

  CONTRADICTED:
    "border-red-500/20 bg-red-500/10 text-red-400",

  ANOMALOUS:
    "border-red-500/20 bg-red-500/10 text-red-400",

  ERROR:
    "border-red-500/20 bg-red-500/10 text-red-400",

  INGESTION_FAILED:
    "border-red-500/20 bg-red-500/10 text-red-400",

  INVESTIGATION_FAILED:
    "border-red-500/20 bg-red-500/10 text-red-400",

  PARTIAL:
    "border-amber-500/20 bg-amber-500/10 text-amber-400",

  PARTIAL_SUCCESS:
    "border-amber-500/20 bg-amber-500/10 text-amber-400",

  WARNING:
    "border-amber-500/20 bg-amber-500/10 text-amber-400",

  WARNING_DETECTED:
    "border-amber-500/20 bg-amber-500/10 text-amber-400",

  INSUFFICIENT_EVIDENCE:
    "border-amber-500/20 bg-amber-500/10 text-amber-400",

  ANOMALIES_DETECTED:
    "border-amber-500/20 bg-amber-500/10 text-amber-400",

  RUNNING:
    "border-indigo-500/20 bg-indigo-500/10 text-indigo-400",

  PROPOSED:
    "border-indigo-500/20 bg-indigo-500/10 text-indigo-400",

  INFO:
    "border-cyan-500/20 bg-cyan-500/10 text-cyan-400",

  NO_ANOMALIES_DETECTED:
    "border-emerald-500/20 bg-emerald-500/10 text-emerald-400",
}

const defaultStyle =
  "border-slate-700 bg-slate-800/50 text-slate-400"

export default function StatusBadge({
  status,
  showDot = true,
}: StatusBadgeProps) {
  const normalizedStatus =
    status.trim().toUpperCase()

  const label =
    normalizedStatus.replaceAll("_", " ") || "UNKNOWN"

  return (
    <span
      className={[
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold tracking-wide",
        statusStyles[normalizedStatus] ?? defaultStyle,
      ].join(" ")}
    >
      {showDot && (
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-current"
        />
      )}

      {label}
    </span>
  )
}