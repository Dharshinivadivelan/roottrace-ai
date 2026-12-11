import {
  AlertCircle,
  RefreshCw,
} from "lucide-react"

interface ErrorStateProps {
  title?: string
  message: string
  onRetry?: () => void
}

export default function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-500/20 bg-red-500/5 p-5"
    >
      <div className="flex items-start gap-4">

        <div className="rounded-lg bg-red-500/10 p-3">
          <AlertCircle className="h-6 w-6 text-red-400" />
        </div>

        <div className="min-w-0 flex-1">

          <h2 className="font-semibold text-red-400">
            {title}
          </h2>

          <p className="mt-2 break-words text-sm leading-relaxed text-slate-400">
            {message}
          </p>

          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 inline-flex items-center gap-2 rounded-lg border border-red-500/20 px-3 py-2 text-sm text-red-400 transition-colors hover:bg-red-500/10"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </button>
          )}

        </div>

      </div>

    </div>
  )
}