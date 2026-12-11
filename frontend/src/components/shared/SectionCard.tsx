import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"

interface SectionCardProps {
  title: string
  description?: string
  icon?: LucideIcon
  actions?: ReactNode
  children: ReactNode
  className?: string
}

export default function SectionCard({
  title,
  description,
  icon: Icon,
  actions,
  children,
  className = "",
}: SectionCardProps) {
  return (
    <section
      className={[
        "min-w-0 rounded-xl border border-slate-800 bg-[#0f172a]",
        className,
      ].join(" ")}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">

        <div className="flex items-start gap-3">

          {Icon && (
            <Icon className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />
          )}

          <div>
            <h2 className="text-base font-semibold text-slate-100">
              {title}
            </h2>

            {description && (
              <p className="mt-1 text-xs text-slate-400">
                {description}
              </p>
            )}
          </div>

        </div>

        {actions && (
          <div className="flex items-center gap-2">
            {actions}
          </div>
        )}

      </div>

      <div className="p-5">
        {children}
      </div>

    </section>
  )
}