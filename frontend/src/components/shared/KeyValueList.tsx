import type { ReactNode } from "react"

interface KeyValueItem {
  label: string
  value: ReactNode
}

interface KeyValueListProps {
  items: KeyValueItem[]
}

export default function KeyValueList({
  items,
}: KeyValueListProps) {
  return (
    <dl className="divide-y divide-slate-800">

      {items.map((item, index) => (
        <div
          key={`${item.label}-${index}`}
          className="flex flex-wrap items-center justify-between gap-3 py-3"
        >
          <dt className="text-sm text-slate-400">
            {item.label}
          </dt>

          <dd className="min-w-0 break-all text-sm font-medium text-slate-200">
            {item.value ?? "Not available"}
          </dd>

        </div>
      ))}

    </dl>
  )
}