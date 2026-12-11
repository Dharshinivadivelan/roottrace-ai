import {
  Database,
  CreditCard,
  Timer,
  ShieldAlert,
  CheckCircle2,
  Check,
} from "lucide-react"

import {
  INCIDENT_SCENARIOS,
} from "./scenarios"

import type { ScenarioId } from "./scenarios"

interface ScenarioSelectorProps {
  value: ScenarioId
  onChange: (value: ScenarioId) => void
  disabled?: boolean
}

const scenarioIcons = {
  database_failure: Database,
  payment_failure: CreditCard,
  api_timeout: Timer,
  authentication_failure: ShieldAlert,
  successful_request: CheckCircle2,
}

export default function ScenarioSelector({
  value,
  onChange,
  disabled = false,
}: ScenarioSelectorProps) {
  return (
    <div className="grid gap-3 md:grid-cols-2">

      {INCIDENT_SCENARIOS.map((scenario) => {
        const Icon = scenarioIcons[scenario.id]
        const selected = value === scenario.id

        return (
          <button
            key={scenario.id}
            type="button"
            disabled={disabled}
            aria-pressed={selected}
            onClick={() => onChange(scenario.id)}
            className={[
              "relative rounded-xl border p-4 text-left transition-colors",
              "disabled:cursor-not-allowed disabled:opacity-60",
              selected
                ? "border-indigo-500 bg-indigo-500/10"
                : "border-slate-700 bg-slate-950/40 hover:border-slate-500",
            ].join(" ")}
          >
            <div className="flex items-start gap-3">

              <div className="rounded-lg bg-indigo-500/10 p-3">
                <Icon className="h-5 w-5 text-indigo-400" />
              </div>

              <div className="min-w-0 flex-1">

                <h3 className="pr-5 text-sm font-semibold text-slate-100">
                  {scenario.title}
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  {scenario.description}
                </p>

                <span className="mt-3 inline-block rounded-md bg-slate-800 px-2 py-1 text-[10px] text-slate-400">
                  {scenario.category}
                </span>

              </div>

              {selected && (
                <Check className="absolute right-3 top-3 h-4 w-4 text-indigo-400" />
              )}

            </div>
          </button>
        )
      })}

    </div>
  )
}