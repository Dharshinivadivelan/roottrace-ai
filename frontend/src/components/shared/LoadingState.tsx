import { LoaderCircle } from "lucide-react"

interface LoadingStateProps {
  title?: string
  description?: string
}

export default function LoadingState({
  title = "Loading data",
  description = "Please wait while the request is processed.",
}: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-slate-800 bg-[#0f172a] p-8 text-center"
    >
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10">

        <LoaderCircle className="h-8 w-8 animate-spin text-indigo-400" />

      </div>

      <h2 className="text-lg font-semibold text-slate-100">
        {title}
      </h2>

      <p className="mt-2 max-w-md text-sm text-slate-400">
        {description}
      </p>

    </div>
  )
}