import {
  Activity,
  AlertTriangle,
  ShieldCheck,
  Gauge,
  Info,
  Fingerprint,
  ArrowUpRight,
  ScanSearch,
} from "lucide-react"

import {
  type MLPrediction,
  getScoreComparison,
  formatAnomalyScore,
} from "./ml-utils"

interface AnomalyScoreChartProps {
  prediction: MLPrediction | null
}

export default function AnomalyScoreChart({
  prediction,
}: AnomalyScoreChartProps) {
  if (!prediction) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 px-6 py-12 text-center">
        <Gauge className="mb-4 h-10 w-10 text-slate-500" />

        <h3 className="font-semibold text-slate-200">
          No Trace Selected
        </h3>

        <p className="mt-2 max-w-sm text-sm text-slate-400">
          Select a trace to inspect its anomaly
          score and detection threshold.
        </p>
      </div>
    )
  }

  const comparison =
    getScoreComparison(prediction)

  const isAnomalous =
    prediction.prediction === "ANOMALOUS"

  const scoreColor = isAnomalous
    ? "text-rose-400"
    : "text-emerald-400"

  const scoreBarColor = isAnomalous
    ? "bg-rose-500"
    : "bg-emerald-500"

  const margin =
    comparison.reportedMargin ??
    comparison.calculatedMargin

  return (
    <div className="space-y-5">
      {/* Selected trace */}

      <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-indigo-400">
              <Fingerprint className="h-4 w-4" />
              Selected Trace
            </div>

            <h3 className="mt-2 break-all text-lg font-semibold text-slate-100">
              {prediction.traceId}
            </h3>
          </div>

          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
              isAnomalous
                ? "border-rose-500/20 bg-rose-500/10 text-rose-400"
                : "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
            }`}
          >
            {isAnomalous ? (
              <AlertTriangle className="h-3.5 w-3.5" />
            ) : (
              <ShieldCheck className="h-3.5 w-3.5" />
            )}

            {prediction.prediction}
          </span>
        </div>
      </div>

      {/* Score metrics */}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Activity className="h-4 w-4 text-indigo-400" />
            Anomaly Score
          </div>

          <p
            className={`mt-3 text-2xl font-bold tabular-nums ${scoreColor}`}
          >
            {formatAnomalyScore(
              comparison.score,
            )}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Gauge className="h-4 w-4 text-sky-400" />
            Detection Threshold
          </div>

          <p className="mt-3 text-2xl font-bold tabular-nums text-sky-400">
            {formatAnomalyScore(
              comparison.threshold,
            )}
          </p>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <ArrowUpRight className="h-4 w-4 text-amber-400" />
            Score Margin
          </div>

          <p
            className={`mt-3 text-2xl font-bold tabular-nums ${
              margin === null
                ? "text-slate-400"
                : margin > 0
                  ? "text-amber-400"
                  : "text-slate-200"
            }`}
          >
            {margin !== null && margin > 0
              ? "+"
              : ""}

            {formatAnomalyScore(margin)}
          </p>
        </div>
      </div>

      {/* Score visualization */}

      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
        <div className="mb-6 flex items-center gap-2">
          <Activity className="h-5 w-5 text-indigo-400" />

          <h3 className="font-semibold text-slate-100">
            Score vs Detection Threshold
          </h3>
        </div>

        <div className="space-y-6">
          {/* Anomaly score bar */}

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-sm text-slate-400">
                Anomaly Score
              </span>

              <span
                className={`text-sm font-semibold tabular-nums ${scoreColor}`}
              >
                {formatAnomalyScore(
                  comparison.score,
                )}
              </span>
            </div>

            <div
              className="h-5 overflow-hidden rounded-lg bg-slate-800"
              aria-hidden="true"
            >
              <div
                className={`h-full rounded-lg transition-all duration-500 ${scoreBarColor}`}
                style={{
                  width: `${comparison.scoreWidth}%`,
                }}
              />
            </div>
          </div>

          {/* Threshold bar */}

          {comparison.threshold !== null ? (
            <div>
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-sm text-slate-400">
                  Detection Threshold
                </span>

                <span className="text-sm font-semibold tabular-nums text-sky-400">
                  {formatAnomalyScore(
                    comparison.threshold,
                  )}
                </span>
              </div>

              <div
                className="h-5 overflow-hidden rounded-lg bg-slate-800"
                aria-hidden="true"
              >
                <div
                  className="h-full rounded-lg bg-sky-500 transition-all duration-500"
                  style={{
                    width: `${comparison.thresholdWidth}%`,
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-700 p-3 text-xs text-slate-400">
              Detection threshold was not provided
              by the backend.
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-4 border-t border-slate-800 pt-4 text-xs text-slate-400">
          <span className="flex items-center gap-2">
            <span
              className={`h-2.5 w-2.5 rounded-full ${scoreBarColor}`}
            />
            Anomaly Score
          </span>

          <span className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
            Threshold
          </span>
        </div>

        <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
          Bars represent relative absolute score
          magnitudes on a shared scale, not
          probabilities. Signed numeric values
          are shown above each bar.
        </p>
      </div>

      {/* Threshold interpretation */}

      {comparison.threshold !== null && (
        <div
          className={`rounded-xl border p-4 ${
            comparison.exceedsThreshold
              ? "border-amber-500/20 bg-amber-500/5"
              : "border-sky-500/20 bg-sky-500/5"
          }`}
        >
          <div className="flex items-start gap-3">
            {comparison.exceedsThreshold ? (
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
            ) : (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
            )}

            <div>
              <h3
                className={`text-sm font-semibold ${
                  comparison.exceedsThreshold
                    ? "text-amber-400"
                    : "text-sky-400"
                }`}
              >
                {comparison.exceedsThreshold
                  ? "Score Exceeds Threshold"
                  : comparison.score ===
                      comparison.threshold
                    ? "Score Equals Threshold"
                    : "Score Below Threshold"}
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                The reported anomaly score is{" "}
                {comparison.exceedsThreshold
                  ? "greater than"
                  : comparison.score ===
                      comparison.threshold
                    ? "equal to"
                    : "lower than"}{" "}
                the detection threshold.
                The prediction displayed above
                is the original backend
                classification.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Error-free anomaly */}

      {isAnomalous &&
        prediction.errorFree === true && (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <div className="flex items-start gap-3">
              <ScanSearch className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

              <div>
                <h3 className="text-sm font-semibold text-amber-400">
                  Error-Free Anomaly
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  This trace was classified as
                  anomalous despite having no
                  recorded error logs. Unusual
                  behavioural patterns require
                  further investigation.
                </p>
              </div>
            </div>
          </div>
        )}

      {/* Interpretation limitations */}

      <div className="flex items-start gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />

        <p className="text-xs leading-relaxed text-slate-400">
          Anomaly scores measure deviation
          according to the trained model.
          A higher score does not necessarily
          indicate greater operational severity.
          Anomaly detection alone cannot confirm
          a failure or its root cause.
        </p>
      </div>
    </div>
  )
}