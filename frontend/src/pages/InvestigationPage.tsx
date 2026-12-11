import { useEffect, useRef, useState } from "react"

import { Link } from "react-router-dom"

import {
  Search,
  Database,
  Code2,
  UploadCloud,
  Settings2,
  Play,
  CheckCircle2,
  Square,
  ArrowRight,
  Bot,
  Fingerprint,
  BrainCircuit,
  Wrench,
  AlertTriangle,
  RotateCcw,
} from "lucide-react"

import {
  PageHeader,
  SectionCard,
  MetricCard,
  StatusBadge,
  ErrorState,
  LoadingState,
  KeyValueList,
} from "@/components/shared"

import ScenarioSelector from "@/components/investigation/ScenarioSelector"
import ManualLogEditor from "@/components/investigation/ManualLogEditor"
import LogFileUpload from "@/components/investigation/LogFileUpload"

import {
  parseManualLogs,
  validateLogFile,
  validateIterations,
  validateNoiseCount,
} from "@/components/investigation/validation"

import type {
  InvestigationMode,
  ScenarioId,
} from "@/components/investigation/scenarios"

import {
  useInvestigation,
} from "@/hooks/useInvestigation"

import {
  useInvestigationStore,
} from "@/stores/investigation.store"

import { ROUTES } from "@/routes/paths"

const INPUT_MODES = [
  {
    id: "scenario",
    title: "Simulated Incident",
    icon: Database,
  },
  {
    id: "manual",
    title: "Manual JSON Logs",
    icon: Code2,
  },
  {
    id: "file",
    title: "File Upload",
    icon: UploadCloud,
  },
] as const

export default function InvestigationPage() {
  const [mode, setMode] =
    useState<InvestigationMode>("scenario")

  const [scenario, setScenario] =
    useState<ScenarioId>("database_failure")

  const [noiseCount, setNoiseCount] = useState(20)

  const [maxIterations, setMaxIterations] = useState(3)

  const [manualLogs, setManualLogs] = useState("")

  const [file, setFile] = useState<File | null>(null)

  const [validationError, setValidationError] =
    useState<string | null>(null)

  const {
    runScenario,
    runLogs,
    runFile,
    cancel,
    reset,
  } = useInvestigation()

  const runStatus = useInvestigationStore(
    (state) => state.runStatus,
  )

  const result = useInvestigationStore(
    (state) => state.result,
  )

  const response = useInvestigationStore(
    (state) => state.response,
  )

  const isRunning = runStatus === "running"
  const [finished, setFinished] = useState(false)
  const feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (feedbackTimer.current !== null) clearTimeout(feedbackTimer.current)
    }
  }, [])

  function clearFeedback() {
    if (feedbackTimer.current !== null) clearTimeout(feedbackTimer.current)
    feedbackTimer.current = null
    setFinished(false)
  }

  async function handleRun() {
    if (useInvestigationStore.getState().runStatus === "running") return

    clearFeedback()

    setValidationError(null)

    try {
      validateIterations(maxIterations)

      let completedResponse

      if (mode === "scenario") {
        validateNoiseCount(noiseCount)

        completedResponse = await runScenario(scenario, {
  noise_count: noiseCount,
  max_iterations: maxIterations,

        })
      } else if (mode === "manual") {
        const logs = parseManualLogs(manualLogs)

        completedResponse = await runLogs(logs, maxIterations)
      } else {
        if (!file) {
          throw new Error("Select a JSON log file.")
        }

        validateLogFile(file)

        completedResponse = await runFile(file, maxIterations)
      }
      if (completedResponse && useInvestigationStore.getState().runStatus === "success" && useInvestigationStore.getState().result) {
        setFinished(true)
        feedbackTimer.current = setTimeout(() => {
          setFinished(false)
          feedbackTimer.current = null
        }, 2000)
      }
    } catch (error) {
      setValidationError(
        error instanceof Error
          ? error.message
          : "Unable to execute investigation.",
      )
    }
  }

  return (
    <div className="space-y-6">

      <PageHeader
        title="Investigation Workspace"
        description="Launch evidence-driven incident investigations using the RootTrace AI multi-agent engine."
        icon={Search}
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">

        <SectionCard
          title="Investigation Input"
          description="Choose how you want to provide incident data."
          icon={Database}
        >
          <div className="space-y-6">

            <div className="grid gap-2 rounded-xl border border-slate-800 bg-slate-950/50 p-2 sm:grid-cols-3">

              {INPUT_MODES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={isRunning}
                  aria-pressed={mode === item.id}
                  onClick={() => {
                    setMode(item.id)
                    setValidationError(null)
                  }}
                  className={[
                    "flex items-center justify-center gap-2 rounded-lg px-3 py-3 text-xs font-medium transition-colors",
                    "disabled:opacity-50",
                    mode === item.id
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:bg-slate-800",
                  ].join(" ")}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {item.title}
                </button>
              ))}

            </div>

            {mode === "scenario" && (
              <ScenarioSelector
                value={scenario}
                onChange={setScenario}
                disabled={isRunning}
              />
            )}

            {mode === "manual" && (
              <ManualLogEditor
                value={manualLogs}
                onChange={setManualLogs}
                disabled={isRunning}
              />
            )}

            {mode === "file" && (
              <LogFileUpload
                file={file}
                onChange={setFile}
                disabled={isRunning}
              />
            )}

          </div>
        </SectionCard>

        <SectionCard
          title="Configuration"
          description="Control investigation execution."
          icon={Settings2}
        >
          <div className="space-y-6">

            {mode === "scenario" && (
              <div className="space-y-2">

                <label
                  htmlFor="noise-count"
                  className="text-sm font-medium text-slate-300"
                >
                  Background Logs
                </label>

                <input
                  id="noise-count"
                  type="number"
                  min={0}
                  max={1000}
                  step={1}
                  value={Number.isNaN(noiseCount) ? "" : noiseCount}
                  disabled={isRunning}
                  onChange={(event) =>
                    setNoiseCount(event.target.valueAsNumber)
                  }
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500"
                />

                <p className="text-xs leading-relaxed text-slate-500">
                  Adds unrelated background logs to the simulated incident.
                  Range: 0–1000.
                </p>

              </div>
            )}

            <div className="space-y-2">

              <label
                htmlFor="max-iterations"
                className="text-sm font-medium text-slate-300"
              >
                Maximum Agent Iterations
              </label>

              <input
                id="max-iterations"
                type="number"
                min={1}
                max={10}
                step={1}
                value={Number.isNaN(maxIterations) ? "" : maxIterations}
                disabled={isRunning}
                onChange={(event) =>
                  setMaxIterations(event.target.valueAsNumber)
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-slate-200 outline-none focus:border-indigo-500"
              />

              <p className="text-xs leading-relaxed text-slate-500">
                Maximum investigation refinement cycles.
                The engine may stop earlier when no new progress is detected.
              </p>

            </div>

            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-4">

              <div className="flex items-center gap-2 text-sm font-medium text-indigo-300">
                <Bot className="h-4 w-4" />
                Multi-Agent Engine
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                Evidence collection, hypothesis generation,
                verification, contradiction detection,
                remediation and report generation.
              </p>

            </div>

            <div className="space-y-2">
              <button
                type="button"
                disabled={isRunning}
                aria-busy={isRunning}
                onClick={() => void handleRun()}
                className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-70 ${finished && runStatus === "success" ? "bg-emerald-700 hover:bg-emerald-600" : "bg-indigo-600 hover:bg-indigo-500"}`}
              >
                {finished && runStatus === "success" ? <CheckCircle2 className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                <span aria-live="polite">{isRunning ? "Investigating..." : finished && runStatus === "success" ? "Investigation Finished" : "Run Investigation"}</span>
              </button>
              <button
                type="button"
                disabled={!isRunning}
                onClick={() => cancel()}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs font-medium text-red-400 hover:bg-red-500/20 disabled:invisible"
              >
                <Square className="h-4 w-4" />
                Cancel Request
              </button>
            </div>

            {runStatus !== "idle" && (
              <button
                type="button"
                disabled={isRunning}
                onClick={() => {
                  clearFeedback()
                  reset()
                  setValidationError(null)
                }}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-xs text-slate-400 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RotateCcw className="h-4 w-4" />
                Clear Investigation Results
              </button>
            )}

          </div>
        </SectionCard>

      </div>

      {validationError && (
        <ErrorState
          title="Investigation Input Error"
          message={validationError}
        />
      )}

      {isRunning && (
        <LoadingState
          title="AI Investigation in Progress"
          description="The engine is collecting evidence, evaluating hypotheses and generating investigation findings."
        />
      )}

      {runStatus === "error" && (
        <ErrorState
          title="Investigation Request Failed"
          message="The investigation could not be completed. Check the backend connection and input data."
          onRetry={() => void handleRun()}
        />
      )}

      {runStatus === "cancelled" && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-400"
        >
          <AlertTriangle className="h-5 w-5 shrink-0" />
          The frontend request was cancelled. Backend processing may continue.
        </div>
      )}

      {runStatus === "success" && !result && response && (
        <SectionCard title="Request Result">

          <StatusBadge status={response.status} />

          <p className="mt-3 text-sm text-slate-400">
            No investigation result was returned.
            Review the submitted input logs.
          </p>

        </SectionCard>
      )}

      {runStatus === "success" && result && (
        <div className="space-y-6">

          <SectionCard
            title="Investigation Result"
            description="Results returned by the RootTrace AI backend."
            actions={<StatusBadge status={result.status} />}
          >
            <KeyValueList
              items={[
                {
                  label: "Investigation ID",
                  value: result.investigation_id,
                },
                {
                  label: "Iterations Completed",
                  value: result.iterations_completed,
                },
                {
                  label: "Stop Reason",
                  value: result.stop_reason,
                },
                {
                  label: "Agent Processing Time",
                  value: `${result.agent_processing_time_ms.toFixed(2)} ms`,
                },
              ]}
            />
          </SectionCard>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

            <MetricCard
              title="Collected Evidence"
              value={result.evidence.length}
              icon={Fingerprint}
              tone="info"
            />

            <MetricCard
              title="Hypotheses"
              value={result.hypotheses.length}
              icon={BrainCircuit}
            />

            <MetricCard
              title="Contradictions"
              value={result.contradictions.length}
              icon={AlertTriangle}
              tone="warning"
            />

            <MetricCard
              title="Recommendations"
              value={result.recommendations.length}
              icon={Wrench}
              tone="success"
            />

          </div>

          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm leading-relaxed text-amber-300">
            Investigation findings are evidence-based assessments,
            not guaranteed root cause confirmations.
            Recommended actions require human review.
          </div>

          <Link
            to={ROUTES.overview}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-500"
          >
            Explore Investigation Results
            <ArrowRight className="h-4 w-4" />
          </Link>

        </div>
      )}

    </div>
  )
}