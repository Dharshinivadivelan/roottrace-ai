import type { LucideIcon } from "lucide-react"

export type MetricTone =
  | "default"
  | "success"
  | "warning"
  | "danger"
  | "info"

interface MetricCardProps {
  title: string
  value: string | number
  description?: string
  icon: LucideIcon
  tone?: MetricTone
}

const toneStyles: Record<MetricTone, string> = {
  default: "bg-indigo-500/10 text-indigo-400",
  success: "bg-emerald-500/10 text-emerald-400",
  warning: "bg-amber-500/10 text-amber-400",
  danger: "bg-red-500/10 text-red-400",
  info: "bg-cyan-500/10 text-cyan-400",
}

export default function MetricCard({
  title,
  value,
  description,
  icon: Icon,
  tone = "default",
}: MetricCardProps) {
  return (
    <div className="rounded-xl border border-slate-800 bg-[#0f172a] p-5 transition-colors hover:border-slate-700">

      <div className="flex items-start justify-between gap-3">

        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-400">
            {title}
          </p>

          <p className="mt-3 break-words text-3xl font-bold tracking-tight text-slate-100">
            {value}
          </p>
        </div>

        <div
          className={[
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
            toneStyles[tone],
          ].join(" ")}
        >
          <Icon className="h-5 w-5" />
        </div>

      </div>

      {description && (
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          {description}
        </p>
      )}

    </div>
  )
}