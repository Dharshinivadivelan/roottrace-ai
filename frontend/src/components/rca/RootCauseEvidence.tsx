import {
  Fingerprint,
  Target,
  Network,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Info,
  Calculator,
  ListChecks,
  MousePointerClick,
} from "lucide-react"

import {
  type RootCauseCandidate,
  getScoreBreakdown,
} from "./rca-utils"

interface RootCauseEvidenceProps {
  candidate: RootCauseCandidate | null
}

export default function RootCauseEvidence({
  candidate,
}: RootCauseEvidenceProps) {
  if (!candidate) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 px-6 py-12 text-center">
        <MousePointerClick className="mb-4 h-10 w-10 text-slate-500" />

        <h3 className="font-semibold text-slate-200">
          Select a Root Cause Candidate
        </h3>

        <p className="mt-2 max-w-sm text-sm text-slate-400">
          Select a candidate from the ranking panel
          to inspect its evidence and score breakdown.
        </p>
      </div>
    )
  }

  const breakdown = getScoreBreakdown(candidate)

  const scoreColor =
    candidate.score > 0
      ? "text-emerald-400"
      : candidate.score < 0
        ? "text-rose-400"
        : "text-slate-400"

  return (
    <div className="space-y-5">
      {/* Selected candidate */}

      <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-2 flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-indigo-400">
              <Target className="h-4 w-4" />
              Selected Candidate
            </div>

            <h3 className="break-all text-xl font-bold text-slate-100">
              {candidate.service}
            </h3>

            <div className="mt-2 flex items-center gap-2 text-xs text-slate-400">
              <Fingerprint className="h-4 w-4 shrink-0" />

              <span className="break-all">
                {candidate.traceId}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-4 py-3 text-center">
            <p className="text-xs text-slate-500">
              Evidence Score
            </p>

            <p
              className={`mt-1 text-3xl font-bold tabular-nums ${scoreColor}`}
            >
              {candidate.score}
            </p>
          </div>
        </div>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs text-amber-400">
          <ShieldAlert className="h-3.5 w-3.5" />
          Suspected — Not Confirmed
        </div>
      </div>

      {/* Score breakdown */}

      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
        <div className="mb-4 flex items-center gap-2">
          <Calculator className="h-5 w-5 text-indigo-400" />

          <h3 className="font-semibold text-slate-100">
            Score Breakdown
          </h3>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Target className="h-4 w-4 text-indigo-400" />
              Base Evidence Score
            </div>

            <p className="mt-3 text-2xl font-bold text-slate-100">
              {breakdown.baseScore ?? "N/A"}
            </p>

            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Contribution from observed log patterns
              and incident-related evidence.
            </p>
          </div>

          <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Network className="h-4 w-4 text-sky-400" />
              Graph Contribution
            </div>

            <p className="mt-3 text-2xl font-bold text-sky-400">
              {breakdown.graphScore ?? "N/A"}
            </p>

            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Contribution from observed service
              relationships and graph reachability.
            </p>
          </div>
        </div>

        {/* Score calculation */}

        {breakdown.breakdownAvailable ? (
          <div className="mt-4 rounded-lg border border-indigo-500/20 bg-indigo-500/5 p-4">
            <p className="mb-3 text-center text-xs font-medium text-slate-400">
              Ranking Score Calculation
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 text-xl font-bold">
              <span className="text-slate-200">
                {breakdown.baseScore}
              </span>

              <span className="text-slate-500">
                +
              </span>

              <span className="text-sky-400">
                ({breakdown.graphScore})
              </span>

              <span className="text-slate-500">
                =
              </span>

              <span className="text-indigo-400">
                {breakdown.calculatedScore}
              </span>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs">
              {breakdown.isConsistent ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />

                  <span className="text-emerald-400">
                    Score calculation is consistent
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="h-4 w-4 text-amber-400" />

                  <span className="text-amber-400">
                    Calculated score differs from
                    the reported score
                  </span>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-slate-800/50 p-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />

            <p className="text-xs text-slate-400">
              The backend did not provide a complete
              score breakdown for this candidate.
            </p>
          </div>
        )}
      </div>

      {/* Evidence reasons */}

      <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-indigo-400" />

            <h3 className="font-semibold text-slate-100">
              Ranking Evidence
            </h3>
          </div>

          <span className="rounded-full bg-indigo-500/10 px-3 py-1 text-xs text-indigo-400">
            {candidate.reasons.length} reasons
          </span>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-slate-400">
          These reasons were reported by the root
          cause ranking engine. They may include
          positive and negative scoring contributions.
        </p>

        {candidate.reasons.length > 0 ? (
          <div className="space-y-3">
            {candidate.reasons.map((reason, index) => (
              <div
                key={`${index}-${reason}`}
                className="flex items-start gap-3 rounded-lg border border-slate-800 bg-slate-950/50 p-3"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-xs font-semibold text-indigo-400">
                  {index + 1}
                </div>

                <p className="pt-1 text-sm leading-relaxed text-slate-300">
                  {reason}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-lg border border-dashed border-slate-700 p-5 text-center text-sm text-slate-500">
            No individual ranking reasons were
            provided for this candidate.
          </p>
        )}
      </div>

      {/* Investigation limitations */}

      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />

          <div>
            <h3 className="text-sm font-semibold text-amber-400">
              Investigation Limitations
            </h3>

            <ul className="mt-3 list-disc space-y-2 pl-4 text-xs leading-relaxed text-slate-400">
              <li>
                Ranking scores are not probabilities
                or confidence percentages.
              </li>

              <li>
                Service relationships alone do not
                prove failure causation.
              </li>

              <li>
                Missing or incomplete logs may affect
                ranking accuracy.
              </li>

              <li>
                Additional evidence and human
                verification are required before
                confirming the actual root cause.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}