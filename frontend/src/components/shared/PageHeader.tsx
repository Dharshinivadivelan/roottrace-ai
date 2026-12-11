import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

interface PageHeaderProps {
  title: string
  description: string
  icon: LucideIcon
  actions?: ReactNode
}

export default function PageHeader({
  title,
  description,
  icon: Icon,
  actions,
}: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">

      <div className="flex items-center gap-4">

        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10">
          <Icon className="h-7 w-7 text-indigo-400" />
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-100">
            {title}
          </h1>

          <p className="mt-1 text-sm text-slate-400">
            {description}
          </p>
        </div>

      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2">
          {actions}
        </div>
      )}

    </div>
  )
}