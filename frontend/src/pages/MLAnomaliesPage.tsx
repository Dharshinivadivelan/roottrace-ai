import { useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"

import {
  BrainCircuit,
  Activity,
  Gauge,
  Fingerprint,
  BarChart3,
  ScanSearch,
  ArrowRight,
  ShieldAlert,
  Network,
  Target,
  AlertTriangle,
  Info,
} from "lucide-react"

import {
  PageHeader,
  SectionCard,
  EmptyState,
  InvestigationRequired,
} from "@/components/shared"

import {
  useInvestigationStore,
} from "@/stores/investigation.store"

import MLModelOverview from "@/components/ml/MLModelOverview"

import AnomalyScoreChart from "@/components/ml/AnomalyScoreChart"

import TracePredictionExplorer, {
  PredictionFeatureAnalysis,
  MLExplanationPanel,
} from "@/components/ml/TracePredictionExplorer"

import {
  extractMLAnalysis,
  getHighestAnomaly,
  formatAnomalyScore,
  type MLAnalysis,
} from "@/components/ml/ml-utils"

import { ROUTES } from "@/routes/paths"

export default function MLAnomaliesPage() {
  const result = useInvestigationStore(
    (state) => state.result,
  )

  const analysis = useMemo(
    () =>
      extractMLAnalysis(
        result?.investigation,
      ),
    [result],
  )

  if (!result) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="ML Anomaly Detection"
          description="Analyze unusual trace behaviour using machine learning."
          icon={BrainCircuit}
        />

        <InvestigationRequired
          description="Run an investigation to explore machine learning predictions, anomaly scores and behavioural indicators."
        />
      </div>
    )
  }

  if (!analysis) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="ML Anomaly Detection"
          description="Machine learning-based behavioural analysis."
          icon={BrainCircuit}
        />

        <EmptyState
          title="ML Analysis Unavailable"
          description="The current investigation does not contain machine learning analysis data."    
          icon={AlertTriangle}
          action={
            <Link
              to={ROUTES.investigation}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500/10 px-4 py-2 text-sm text-indigo-400 hover:bg-indigo-500/20"
            >
              Run Investigation
              <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>
    )
  }

  return (
    <MLDashboard
      key={result.investigation_id}
      analysis={analysis}
    />
  )
}

function MLDashboard({
  analysis,
}: {
  analysis: MLAnalysis
}) {
  const [selectedTraceId, setSelectedTraceId] =
    useState<string | null>(null)

  const scoreAnalysisRef = useRef<HTMLDivElement>(null)

  const highestAnomaly = useMemo(
    () =>
      getHighestAnomaly(
        analysis.predictions,
      ),
    [analysis.predictions],
  )

  const selectedPrediction =
    analysis.predictions.find(
      (prediction) =>
        prediction.traceId ===
        selectedTraceId,
    ) ??
    highestAnomaly ??
    analysis.predictions[0] ??
    null

  const hasPredictions =
    analysis.predictions.length > 0

  return (
    <div className="space-y-6">
      {/* Page header */}

      <PageHeader
        title="ML Anomaly Detection"
        description="Discover unusual request behaviour, inspect anomaly scores and explore machine learning insights."
        icon={BrainCircuit}
        actions={
          <Link
            to={ROUTES.investigation}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 transition-colors hover:bg-slate-800"
          >
            <Activity className="h-4 w-4" />
            Investigation
          </Link>
        }
      />

      {/* Model information and metrics */}

      <MLModelOverview
        analysis={analysis}
      />

      {/* Highest detected anomaly */}

      {highestAnomaly && (
        <div className="rounded-xl border border-rose-500/20 bg-linear-to-br from-rose-500/10 to-slate-950/40 p-6">
          <div className="flex flex-wrap items-start justify-between gap-5">
            <div className="flex min-w-0 items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10">
                <ScanSearch className="h-7 w-7 text-rose-400" />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wider text-rose-400">
                  Highest-Scoring Anomaly
                </p>

                <h2 className="mt-2 break-all text-xl font-bold text-slate-100">
                  {highestAnomaly.traceId}
                </h2>

                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="rounded-full border border-rose-500/20 bg-rose-500/10 px-3 py-1 text-xs text-rose-400">
                    ANOMALOUS
                  </span>

                  {highestAnomaly.errorFree ===
                    true && (
                    <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs text-amber-400">
                      Error-Free Anomaly
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-950/50 px-6 py-4 text-center">
              <p className="text-xs text-slate-400">
                Anomaly Score
              </p>

              <p className="mt-2 text-3xl font-bold tabular-nums text-rose-400">
                {formatAnomalyScore(
                  highestAnomaly.anomalyScore,
                )}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Threshold:{" "}
                {formatAnomalyScore(
                  highestAnomaly.threshold,
                )}
              </p>
            </div>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-slate-400">
            This trace has the highest reported
            anomaly score among traces classified
            as anomalous in the current
            investigation. Further analysis is
            required to understand its operational
            significance.
          </p>

          <button
            type="button"
            onClick={() => {
              setSelectedTraceId(highestAnomaly.traceId)
              scoreAnalysisRef.current?.scrollIntoView({
                behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                  ? "auto"
                  : "smooth",
                block: "start",
              })
            }}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-rose-500/10 px-4 py-2 text-sm font-medium text-rose-400 transition-colors hover:bg-rose-500/20"
          >
            Inspect Highest Anomaly
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Prediction explorer and score chart */}

      {hasPredictions ? (
        <>
          <div className="grid items-start gap-6 2xl:grid-cols-2">
            <SectionCard
              title="Trace Prediction Explorer"
              description="Search, filter and select individual ML trace predictions."
              icon={Fingerprint}
            >
              <TracePredictionExplorer
                predictions={
                  analysis.predictions
                }
                selectedPrediction={
                  selectedPrediction
                }
                onSelect={(prediction) =>
                  setSelectedTraceId(
                    prediction.traceId,
                  )
                }
              />
            </SectionCard>

            <div ref={scoreAnalysisRef} className="min-w-0 scroll-mt-6">
              <SectionCard
                title="Anomaly Score Analysis"
                description="Compare the selected trace score against its detection threshold."
                icon={Gauge}
              >
                <AnomalyScoreChart
                  prediction={
                    selectedPrediction
                  }
                />
              </SectionCard>
            </div>
          </div>

          {/* Selected trace information */}

          {selectedPrediction && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <Fingerprint className="h-5 w-5 shrink-0 text-indigo-400" />

                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    Currently Inspected Trace
                  </p>

                  <p className="mt-1 break-all text-sm font-semibold text-slate-200">
                    {selectedPrediction.traceId}
                  </p>
                </div>
              </div>

              <span
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  selectedPrediction.prediction ===
                  "ANOMALOUS"
                    ? "bg-rose-500/10 text-rose-400"
                    : "bg-emerald-500/10 text-emerald-400"
                }`}
              >
                {selectedPrediction.prediction}
              </span>
            </div>
          )}

          {/* Feature analysis and ML explanations */}

          <div className="grid items-start gap-6 2xl:grid-cols-2">
            <SectionCard
              title="Behavioural Feature Analysis"
              description="Inspect the numerical characteristics reported for the selected trace."    
              icon={BarChart3}
            >
              <PredictionFeatureAnalysis
                prediction={
                  selectedPrediction
                }
              />
            </SectionCard>

            <SectionCard
              title="Explainable ML Insights"
              description="Review reported behavioural deviations and available anomaly indicators."  
              icon={BrainCircuit}
            >
              <MLExplanationPanel
                prediction={
                  selectedPrediction
                }
              />
            </SectionCard>
          </div>
        </>
      ) : (
        <SectionCard
          title="Trace Predictions"
          description="Machine learning predictions from the current investigation."
          icon={ScanSearch}
        >
          <EmptyState
            title="No ML Predictions Available"
            description={
              analysis.status ===
              "MODEL_UNAVAILABLE"
                ? "The trained ML model is unavailable. No trace predictions can be displayed."       
                : "No valid trace predictions were provided by the current investigation."
            }
            icon={ScanSearch}
          />
        </SectionCard>
      )}

      {/* Related investigation modules */}

      <SectionCard
        title="Continue Investigation"
        description="Correlate ML findings with additional incident evidence."
        icon={Network}
      >
        <div className="grid gap-4 md:grid-cols-2">
          <Link
            to="/traces"
            className="group flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-4 transition-colors hover:border-indigo-500/50"
          >
            <div className="rounded-lg bg-indigo-500/10 p-3">
              <Fingerprint className="h-5 w-5 text-indigo-400" />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-slate-200">
                Trace Explorer
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Inspect request timelines
                and recorded log events.
              </p>
            </div>

            <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-indigo-400" />    
          </Link>

          <Link
            to="/service-graph"
            className="group flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-4 transition-colors hover:border-sky-500/50"
          >
            <div className="rounded-lg bg-sky-500/10 p-3">
              <Network className="h-5 w-5 text-sky-400" />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-slate-200">
                Service Graph
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Explore service relationships
                and observed failure patterns.
              </p>
            </div>

            <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-sky-400" />       
          </Link>

          <Link
            to={ROUTES.investigation}
            className="group flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/40 p-4 transition-colors hover:border-emerald-500/50 md:col-span-2"
          >
            <div className="rounded-lg bg-emerald-500/10 p-3">
              <Target className="h-5 w-5 text-emerald-400" />
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-slate-200">
                Investigation Workspace
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                Analyze another incident or
                upload additional log data.
              </p>
            </div>

            <ArrowRight className="h-4 w-4 shrink-0 text-slate-500 group-hover:text-emerald-400" />   
          </Link>
        </div>
      </SectionCard>

      {/* Model limitations */}

      <SectionCard
        title="ML Analysis Limitations"
        description="Understand the scope and reliability of anomaly predictions."
        icon={ShieldAlert}
      >
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

          <div>
            <h3 className="text-sm font-semibold text-amber-400">
              Responsible Interpretation
            </h3>

            <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-slate-400">     
              <li>
                Anomaly scores are not confidence
                percentages or failure probabilities.
              </li>

              <li>
                An anomalous trace does not
                necessarily represent an actual
                operational failure.
              </li>

              <li>
                Model performance depends on
                training data quality and
                representative system behaviour.
              </li>

              <li>
                Missing logs and incomplete
                traces may affect predictions.
              </li>

              <li>
                Behavioural indicators are not
                necessarily causal feature
                attribution explanations.
              </li>

              <li>
                The model was developed using
                synthetic training and evaluation
                data. Production generalization
                requires additional validation.
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-3 rounded-lg bg-slate-800/40 p-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />

          <p className="text-xs leading-relaxed text-slate-400">
            Combine machine learning findings
            with trace analysis, service graphs,
            root cause ranking and human
            verification before taking
            operational action.
          </p>
        </div>
      </SectionCard>
    </div>
  )
}
