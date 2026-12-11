import { useMemo, useState } from "react"

import {
  Search,
  Fingerprint,
  AlertTriangle,
  ShieldCheck,
  ChevronRight,
  Activity,
  ScanSearch,
  ListFilter,
  RotateCcw,
  Info,
  BrainCircuit,
  BarChart3,
  SearchX,
  MousePointerClick,
} from "lucide-react"

import {
  type MLPrediction,
  type PredictionFilter,
  filterPredictions,
  formatAnomalyScore,
  getFeatureItems,
  formatFeatureValue,
  formatMLStatus,
} from "./ml-utils"

interface TracePredictionExplorerProps {
  predictions: MLPrediction[]
  selectedPrediction: MLPrediction | null
  onSelect: (prediction: MLPrediction) => void
}

const FILTER_OPTIONS: {
  value: PredictionFilter
  label: string
}[] = [
  {
    value: "ALL",
    label: "All Predictions",
  },
  {
    value: "ANOMALOUS",
    label: "Anomalous",
  },
  {
    value: "NORMAL",
    label: "Normal",
  },
  {
    value: "ERROR_FREE",
    label: "Error-Free Anomalies",
  },
]

const PAGE_SIZE = 10

export default function TracePredictionExplorer({
  predictions,
  selectedPrediction,
  onSelect,
}: TracePredictionExplorerProps) {
  const [search, setSearch] = useState("")

  const [filter, setFilter] =
    useState<PredictionFilter>("ALL")

  const [page, setPage] = useState(1)

  const filteredPredictions = useMemo(
    () =>
      filterPredictions(
        predictions,
        filter,
        search,
      ),
    [predictions, filter, search],
  )

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredPredictions.length / PAGE_SIZE,
    ),
  )

  const currentPage = Math.min(
    page,
    totalPages,
  )

  const visiblePredictions =
    filteredPredictions.slice(
      (currentPage - 1) * PAGE_SIZE,
      currentPage * PAGE_SIZE,
    )

  function resetFilters() {
    setSearch("")
    setFilter("ALL")
    setPage(1)
  }

  return (
    <div className="space-y-5">
      {/* Search and filters */}

      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" />

          <input
            type="search"
            aria-label="Search trace ID"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder="Search trace ID..."
            className="w-full rounded-lg border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-4 text-sm text-slate-200 outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ListFilter className="h-4 w-4 text-slate-500" />

          {FILTER_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={
                filter === option.value
              }
              onClick={() => {
                setFilter(option.value)
                setPage(1)
              }}
              className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                filter === option.value
                  ? "border-indigo-500/40 bg-indigo-500/10 text-indigo-400"
                  : "border-slate-700 text-slate-400 hover:bg-slate-800"
              }`}
            >
              {option.label}
            </button>
          ))}

          <button
            type="button"
            onClick={resetFilters}
            className="ml-auto inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-400 hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Results summary */}

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          Showing {filteredPredictions.length} of{" "}
          {predictions.length} predictions
        </span>

        <span>Sorted by anomaly score</span>
      </div>

      {/* Empty state */}

      {visiblePredictions.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-700 px-5 py-10 text-center">
          <SearchX className="mb-3 h-9 w-9 text-slate-500" />

          <h3 className="font-semibold text-slate-200">
            No Matching Predictions
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            No available traces match the
            current search and filters.
          </p>

          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg bg-indigo-500/10 px-4 py-2 text-xs text-indigo-400 hover:bg-indigo-500/20"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {visiblePredictions.map(
            (prediction) => {
              const isAnomalous =
                prediction.prediction ===
                "ANOMALOUS"

              const isSelected =
                selectedPrediction?.traceId ===
                prediction.traceId

              return (
                <button
                  key={prediction.traceId}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() =>
                    onSelect(prediction)
                  }
                  className={`w-full rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    isSelected
                      ? "border-indigo-500 bg-indigo-500/10"
                      : "border-slate-800 bg-slate-950/40 hover:border-slate-600"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                        isAnomalous
                          ? "bg-rose-500/10 text-rose-400"
                          : "bg-emerald-500/10 text-emerald-400"
                      }`}
                    >
                      {isAnomalous ? (
                        <AlertTriangle className="h-5 w-5" />
                      ) : (
                        <ShieldCheck className="h-5 w-5" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Fingerprint className="h-3.5 w-3.5 shrink-0 text-slate-500" />

                        <span className="break-all text-sm font-semibold text-slate-200">
                          {prediction.traceId}
                        </span>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                            isAnomalous
                              ? "bg-rose-500/10 text-rose-400"
                              : "bg-emerald-500/10 text-emerald-400"
                          }`}
                        >
                          {prediction.prediction}
                        </span>

                        {isAnomalous &&
                          prediction.errorFree ===
                            true && (
                            <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[10px] text-amber-400">
                              Error-Free Anomaly
                            </span>
                          )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={`text-lg font-bold tabular-nums ${
                          isAnomalous
                            ? "text-rose-400"
                            : "text-emerald-400"
                        }`}
                      >
                        {formatAnomalyScore(
                          prediction.anomalyScore,
                        )}
                      </p>

                      <p className="text-[10px] text-slate-500">
                        Anomaly Score
                      </p>
                    </div>

                    <ChevronRight
                      className={`mt-2 h-4 w-4 shrink-0 ${
                        isSelected
                          ? "text-indigo-400"
                          : "text-slate-600"
                      }`}
                    />
                  </div>

                  {/* Prediction preview */}

                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <div className="rounded-lg bg-slate-900 p-2.5">
                      <p className="text-[10px] text-slate-500">
                        Threshold
                      </p>

                      <p className="mt-1 text-sm font-semibold text-sky-400">
                        {formatAnomalyScore(
                          prediction.threshold,
                        )}
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-900 p-2.5">
                      <p className="text-[10px] text-slate-500">
                        Score Margin
                      </p>

                      <p className="mt-1 text-sm font-semibold text-slate-200">
                        {formatAnomalyScore(
                          prediction.scoreMargin,
                        )}
                      </p>
                    </div>

                    <div className="rounded-lg bg-slate-900 p-2.5">
                      <p className="text-[10px] text-slate-500">
                        Indicators
                      </p>

                      <p className="mt-1 text-sm font-semibold text-indigo-400">
                        {
                          prediction.indicators
                            .length
                        }
                      </p>
                    </div>
                  </div>
                </button>
              )
            },
          )}
        </div>
      )}

      {/* Pagination */}

      {filteredPredictions.length > 0 && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
          <button
            type="button"
            disabled={currentPage === 1}
            onClick={() =>
              setPage(currentPage - 1)
            }
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Previous
          </button>

          <span className="text-xs text-slate-400">
            Page {currentPage} of {totalPages}
          </span>

          <button
            type="button"
            disabled={
              currentPage === totalPages
            }
            onClick={() =>
              setPage(currentPage + 1)
            }
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}

/* Behavioural feature analysis */

interface PredictionDetailsProps {
  prediction: MLPrediction | null
}

export function PredictionFeatureAnalysis({
  prediction,
}: PredictionDetailsProps) {
  if (!prediction) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-700 p-8 text-center">
        <MousePointerClick className="mb-3 h-9 w-9 text-slate-500" />

        <p className="text-sm text-slate-400">
          Select a trace to inspect its
          behavioural features.
        </p>
      </div>
    )
  }

  const features = getFeatureItems(
    prediction.features,
  )

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 rounded-lg border border-indigo-500/20 bg-indigo-500/5 p-3">
        <BarChart3 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />

        <p className="text-xs leading-relaxed text-slate-400">
          These features describe the observed
          behaviour of the selected trace.
          They are not individual model
          contribution scores.
        </p>
      </div>

      {features.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-700 p-5 text-center text-sm text-slate-500">
          No behavioural features were provided.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {features.map((feature) => (
            <div
              key={feature.name}
              className="rounded-xl border border-slate-800 bg-slate-950/40 p-4"
            >
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Activity className="h-4 w-4 shrink-0 text-indigo-400" />

                {feature.label}
              </div>

              <p className="mt-3 break-all text-xl font-bold tabular-nums text-slate-100">
                {formatFeatureValue(feature)}
              </p>

              <p className="mt-2 break-all font-mono text-[10px] text-slate-600">
                {feature.name}
              </p>
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-slate-500">
        {features.length} reported behavioural
        features
      </p>
    </div>
  )
}

/* Explainable ML indicators */

function formatIndicatorValue(
  value: unknown,
): string {
  if (typeof value === "string") {
    return value
  }

  if (
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value)
  }

  if (value === null || value === undefined) {
    return "N/A"
  }

  try {
    return JSON.stringify(value) ?? "N/A"
  } catch {
    return "Unavailable"
  }
}

function IndicatorCard({
  indicator,
  index,
}: {
  indicator: unknown
  index: number
}) {
  if (
    typeof indicator === "object" &&
    indicator !== null &&
    !Array.isArray(indicator)
  ) {
    const fields = Object.entries(
      indicator as Record<string, unknown>,
    )

    return (
      <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
        <div className="mb-3 flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/10 text-xs font-semibold text-indigo-400">
            {index + 1}
          </span>

          <h3 className="text-sm font-semibold text-slate-200">
            Behavioural Indicator
          </h3>
        </div>

        <div className="space-y-2">
          {fields.map(([key, value]) => (
            <div
              key={key}
              className="rounded-lg bg-slate-900 p-3"
            >
              <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                {key.replaceAll("_", " ")}
              </p>

              <p className="mt-1 break-all text-xs leading-relaxed text-slate-300">
                {formatIndicatorValue(value)}
              </p>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/40 p-4">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-xs font-semibold text-indigo-400">
        {index + 1}
      </span>

      <p className="break-all pt-1 text-sm leading-relaxed text-slate-300">
        {formatIndicatorValue(indicator)}
      </p>
    </div>
  )
}

export function MLExplanationPanel({
  prediction,
}: PredictionDetailsProps) {
  if (!prediction) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-700 p-8 text-center">
        <BrainCircuit className="mb-3 h-9 w-9 text-slate-500" />

        <p className="text-sm text-slate-400">
          Select a trace to inspect available
          ML explanation indicators.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Explanation status */}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">
        <div className="flex items-center gap-3">
          <BrainCircuit className="h-5 w-5 text-indigo-400" />

          <div>
            <p className="text-xs text-slate-400">
              Explanation Status
            </p>

            <p className="mt-1 text-sm font-semibold text-slate-200">
              {formatMLStatus(
                prediction.explanationStatus,
              )}
            </p>
          </div>
        </div>

        <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs text-indigo-400">
          {prediction.indicators.length} indicators
        </span>
      </div>

      {/* Reported indicators */}

      {prediction.indicators.length > 0 ? (
        <div className="space-y-3">
          {prediction.indicators.map(
            (indicator, index) => (
              <IndicatorCard
                key={index}
                indicator={indicator}
                index={index}
              />
            ),
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-700 p-8 text-center">
          <ScanSearch className="mb-3 h-8 w-8 text-slate-500" />

          <h3 className="text-sm font-semibold text-slate-200">
            No Explanation Indicators
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            The backend did not provide
            individual behavioural indicators
            for this prediction.
          </p>
        </div>
      )}

      {/* Interpretation limitations */}

      <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

        <div>
          <h3 className="text-sm font-semibold text-amber-400">
            Explanation Limitations
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-slate-400">
            These indicators describe reported
            behavioural deviations. They do not
            necessarily represent causal model
            explanations or confirmed operational
            failures. Additional evidence is
            required to establish a root cause.
          </p>
        </div>
      </div>
    </div>
  )
}