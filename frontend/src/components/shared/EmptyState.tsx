import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

import { Inbox } from "lucide-react"

interface EmptyStateProps {
  title: string
  description: string
  icon?: LucideIcon
  action?: ReactNode
}

export default function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-900/40 p-8 text-center">

      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10">
        <Icon className="h-8 w-8 text-indigo-400" />
      </div>

      <h2 className="text-lg font-semibold text-slate-100">
        {title}
      </h2>

      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-400">
        {description}
      </p>

      {action && (
        <div className="mt-6">
          {action}
        </div>
      )}

    </div>
  )
}