interface SkeletonGridProps {
  count?: number
}

export default function SkeletonGrid({
  count = 4,
}: SkeletonGridProps) {
  return (
    <div
      role="status"
      aria-label="Loading dashboard metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="animate-pulse rounded-xl border border-slate-800 bg-[#0f172a] p-5"
        >
          <div className="flex justify-between gap-4">

            <div className="flex-1 space-y-4">
              <div className="h-3 w-24 rounded bg-slate-800" />
              <div className="h-8 w-20 rounded bg-slate-800" />
            </div>

            <div className="h-11 w-11 rounded-xl bg-slate-800" />

          </div>

          <div className="mt-5 h-3 w-3/4 rounded bg-slate-800" />

        </div>
      ))}
    </div>
  )
}