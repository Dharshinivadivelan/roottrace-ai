import { useRef } from "react"

import {
  UploadCloud,
  FileJson,
  X,
} from "lucide-react"

interface LogFileUploadProps {
  file: File | null
  onChange: (file: File | null) => void
  disabled?: boolean
}

export default function LogFileUpload({
  file,
  onChange,
  disabled = false,
}: LogFileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className="space-y-4">

      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        disabled={disabled}
        className="hidden"
        onChange={(event) => {
          const selected = event.target.files?.[0]

          if (selected) {
            onChange(selected)
          }

          event.target.value = ""
        }}
      />

      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="flex min-h-64 w-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/40 p-8 text-center hover:border-indigo-500 hover:bg-indigo-500/5 disabled:opacity-50"
      >
        <div className="mb-4 rounded-2xl bg-indigo-500/10 p-4">
          <UploadCloud className="h-9 w-9 text-indigo-400" />
        </div>

        <span className="font-semibold text-slate-200">
          Select Application Log File
        </span>

        <span className="mt-2 text-sm text-slate-400">
          Browse and upload a JSON log file
        </span>

        <span className="mt-3 text-xs text-slate-500">
          JSON format · Maximum 5 MB
        </span>

      </button>

      {file && (
        <div className="flex items-center gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">

          <FileJson className="h-8 w-8 shrink-0 text-indigo-400" />

          <div className="min-w-0 flex-1">

            <p className="truncate text-sm font-medium text-slate-200">
              {file.name}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {(file.size / 1024).toFixed(2)} KB
            </p>

          </div>

          <button
            type="button"
            disabled={disabled}
            aria-label="Remove selected file"
            onClick={() => onChange(null)}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-red-400 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>

        </div>
      )}

    </div>
  )
}