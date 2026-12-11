import { Code2, FileJson } from "lucide-react"

interface ManualLogEditorProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

const SAMPLE_LOGS = [
  {
    timestamp: "2026-01-01T10:00:00Z",
    service: "api-gateway",
    level: "INFO",
    message: "Incoming order request",
    trace_id: "sample-trace-001",
  },
  {
    timestamp: "2026-01-01T10:00:01Z",
    service: "database-service",
    level: "ERROR",
    message: "Database connection failed",
    trace_id: "sample-trace-001",
  },
  {
    timestamp: "2026-01-01T10:00:02Z",
    service: "order-service",
    level: "ERROR",
    message: "Order processing failed",
    trace_id: "sample-trace-001",
  },
  {
    timestamp: "2026-01-01T10:00:03Z",
    service: "api-gateway",
    level: "ERROR",
    message: "HTTP 503 Service Unavailable",
    trace_id: "sample-trace-001",
  },
]

export default function ManualLogEditor({
  value,
  onChange,
  disabled = false,
}: ManualLogEditorProps) {
  return (
    <div className="space-y-4">

      <div className="flex flex-wrap items-center justify-between gap-3">

        <div className="flex items-center gap-2 text-sm text-slate-400">
          <Code2 className="h-4 w-4" />
          JSON Application Logs
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={() =>
            onChange(JSON.stringify(SAMPLE_LOGS, null, 2))
          }
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:opacity-50"
        >
          <FileJson className="h-4 w-4" />
          Load Sample Logs
        </button>

      </div>

      <textarea
        aria-label="Application logs in JSON format"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        placeholder='[{"timestamp": "...", "service": "...", "level": "ERROR", "message": "..."}]'
        className="min-h-80 w-full resize-y rounded-xl border border-slate-700 bg-[#020617] p-4 font-mono text-xs leading-6 text-slate-300 outline-none focus:border-indigo-500 disabled:opacity-60"
      />

      <div className="flex flex-wrap justify-between gap-2 text-xs text-slate-500">

        <span>
          JSON array or an object containing a logs array
        </span>

        <span>
          {value.length.toLocaleString()} characters
        </span>

      </div>

    </div>
  )
}