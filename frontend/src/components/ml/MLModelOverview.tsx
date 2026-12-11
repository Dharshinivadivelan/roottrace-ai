import {
  BrainCircuit,
  Activity,
  ShieldCheck,
  AlertTriangle,
  ScanSearch,
  Cpu,
  Clock3,
  Layers3,
  Info,
  CircleAlert,
  Database,
} from "lucide-react"

import {
  MetricCard,
  SectionCard,
} from "@/components/shared"

import {
  type MLAnalysis,
  getMLStatistics,
  formatMLStatus,
  formatAnomalyScore,
} from "./ml-utils"

interface MLModelOverviewProps {
  analysis: MLAnalysis
}

function getAlgorithmName(
  algorithm: string | null,
): string {
  if (!algorithm) {
    return "Unavailable"
  }

  const normalized = algorithm
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")

  switch (normalized) {
    case "lof":
    case "localoutlierfactor":
      return "Local Outlier Factor"

    case "isolationforest":
    case "iforest":
      return "Isolation Forest"

    case "oneclasssvm":
    case "ocsvm":
      return "One-Class SVM"

    default:
      return algorithm
  }
}

export default function MLModelOverview({
  analysis,
}: MLModelOverviewProps) {
  const statistics = getMLStatistics(
    analysis.predictions,
  )

  const modelUnavailable =
    analysis.status === "MODEL_UNAVAILABLE"

  const insufficientData =
    analysis.status === "INSUFFICIENT_DATA" ||
    analysis.status === "NO_DATA"

  const hasPredictions =
    statistics.analyzedTraces > 0

  const hasAnomalies =
    statistics.anomalousTraces > 0

  const hasErrorFreeAnomalies =
    statistics.errorFreeAnomalies > 0

  const statusStyle = modelUnavailable
    ? "border-rose-500/20 bg-rose-500/10 text-rose-400"
    : insufficientData
      ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
      : hasAnomalies
        ? "border-amber-500/20 bg-amber-500/10 text-amber-400"
        : analysis.status === "NO_ANOMALIES_DETECTED"
          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
          : "border-slate-700 bg-slate-800 text-slate-400"

  return (
    <div className="space-y-6">
      {/* Model information */}

      <SectionCard
        title="Machine Learning Model"
        description="Model configuration and current anomaly analysis status."
        icon={BrainCircuit}
      >
        <div className="rounded-xl border border-indigo-500/20 bg-linear-to-br from-indigo-500/10 to-slate-950/40 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10">
                <BrainCircuit className="h-7 w-7 text-indigo-400" />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wider text-indigo-400">
                  Anomaly Detection Engine
                </p>

                <h2 className="mt-2 break-words text-xl font-bold text-slate-100">
                  {getAlgorithmName(
                    analysis.algorithm,
                  )}
                </h2>

                <p className="mt-2 text-xs text-slate-400">
                  ML-based trace behaviour analysis
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${statusStyle}`}
            >
              <Activity className="h-3.5 w-3.5" />

              {formatMLStatus(
                analysis.status,
              )}
            </span>
          </div>

          {/* Model configuration */}

          <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Cpu className="h-4 w-4 text-indigo-400" />
                Model Version
              </div>

              <p className="mt-3 break-all text-sm font-semibold text-slate-200">
                {analysis.modelVersion ?? "N/A"}
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Layers3 className="h-4 w-4 text-sky-400" />
                Feature Set
              </div>

              <p className="mt-3 text-sm font-semibold text-slate-200">
                {analysis.featureSet
                  ? formatMLStatus(
                      analysis.featureSet,
                    )
                  : "N/A"}
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Clock3 className="h-4 w-4 text-emerald-400" />
                Processing Time
              </div>

              <p className="mt-3 text-sm font-semibold text-slate-200">
                {analysis.processingTimeMs !== null
                  ? `${analysis.processingTimeMs.toFixed(2)} ms`
                  : "N/A"}
              </p>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Database className="h-4 w-4 text-amber-400" />
                Skipped Traces
              </div>

              <p className="mt-3 text-sm font-semibold text-slate-200">
                {analysis.skippedTraces ?? "N/A"}
              </p>
            </div>
          </div>
        </div>

        {/* Model availability warning */}

        {modelUnavailable && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/5 p-4">
            <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />

            <div>
              <h3 className="text-sm font-semibold text-rose-400">
                ML Model Unavailable
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                The trained anomaly detection model
                could not be loaded. ML predictions
                are currently unavailable.
              </p>
            </div>
          </div>
        )}

        {/* Insufficient data warning */}

        {insufficientData && (
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

            <div>
              <h3 className="text-sm font-semibold text-amber-400">
                Insufficient Analysis Data
              </h3>

              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                The investigation does not contain
                enough eligible trace data for
                complete ML anomaly analysis.
              </p>
            </div>
          </div>
        )}

        {analysis.message && (
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-800/50 p-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />

            <p className="text-xs leading-relaxed text-slate-400">
              {analysis.message}
            </p>
          </div>
        )}
      </SectionCard>

      {/* Detection metrics */}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Analyzed Traces"
          value={
            modelUnavailable
              ? "N/A"
              : statistics.analyzedTraces
          }
          icon={ScanSearch}
          tone="info"
        />

        <MetricCard
          title="Normal Traces"
          value={
            hasPredictions
              ? statistics.normalTraces
              : "N/A"
          }
          icon={ShieldCheck}
          tone="success"
        />

        <MetricCard
          title="Anomalous Traces"
          value={
            hasPredictions
              ? statistics.anomalousTraces
              : "N/A"
          }
          icon={AlertTriangle}
          tone={
            hasAnomalies
              ? "danger"
              : "default"
          }
        />

        <MetricCard
          title="Error-Free Anomalies"
          value={
            hasPredictions
              ? statistics.errorFreeAnomalies
              : "N/A"
          }
          icon={Activity}
          tone={
            hasErrorFreeAnomalies
              ? "warning"
              : "default"
          }
        />
      </div>

      {/* Anomaly distribution */}

      <SectionCard
        title="Anomaly Detection Summary"
        description="Distribution of validated trace predictions."
        icon={Activity}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5">
            <p className="text-xs font-medium text-slate-400">
              Observed Anomaly Rate
            </p>

            <p className="mt-3 text-3xl font-bold tabular-nums text-indigo-400">
              {statistics.anomalyRate !== null
                ? `${statistics.anomalyRate.toFixed(2)}%`
                : "N/A"}
            </p>

            <p className="mt-2 text-xs text-slate-500">
              Percentage of analyzed traces
              classified as anomalous.
            </p>

            {statistics.anomalyRate !== null && (
              <div
                className="mt-5 flex h-3 overflow-hidden rounded-full bg-slate-800"
                aria-hidden="true"
              >
                <div
                  className="bg-rose-500"
                  style={{
                    width: `${statistics.anomalyRate}%`,
                  }}
                />

                <div
                  className="bg-emerald-500"
                  style={{
                    width: `${100 - statistics.anomalyRate}%`,
                  }}
                />
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Anomalous
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Normal
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/40 p-5">
            <p className="text-xs font-medium text-slate-400">
              Highest Detected Anomaly Score
            </p>

            <p className="mt-3 text-3xl font-bold tabular-nums text-amber-400">
              {formatAnomalyScore(
                statistics.highestAnomalyScore,
              )}
            </p>

            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Highest reported score among traces
              classified as anomalous. This score
              is not a probability or confidence
              percentage.
            </p>
          </div>
        </div>
      </SectionCard>

      {/* Error-free anomaly insights */}

      {hasErrorFreeAnomalies && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
          <div className="flex items-start gap-4">
            <div className="rounded-lg bg-amber-500/10 p-3">
              <ScanSearch className="h-6 w-6 text-amber-400" />
            </div>

            <div>
              <h3 className="font-semibold text-amber-400">
                Error-Free Anomalies Detected
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                The ML engine identified{" "}
                <strong className="text-amber-400">
                  {statistics.errorFreeAnomalies}
                </strong>{" "}
                anomalous trace(s) without recorded
                error logs.
              </p>

              <p className="mt-2 text-xs leading-relaxed text-slate-500">
                These traces may indicate unusual
                latency, request behaviour or
                operational degradation. Further
                investigation is required.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ML limitations */}

      <div className="flex items-start gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />

        <p className="text-xs leading-relaxed text-slate-400">
          Anomaly predictions identify deviations
          from learned behaviour. They do not
          independently establish system failures
          or confirmed root causes. Metrics are
          calculated from validated predictions
          available in this investigation.
        </p>
      </div>
    </div>
  )
}