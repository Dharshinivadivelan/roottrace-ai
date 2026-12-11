import {
  Trophy,
  Target,
  ChevronRight,
  Fingerprint,
  Info,
  SearchX,
} from "lucide-react"

import {
  type RootCauseCandidate,
  getMaximumAbsoluteScore,
  getScoreBarWidth,
} from "./rca-utils"

interface RootCauseRankingProps {
  candidates: RootCauseCandidate[]
  selectedCandidate: RootCauseCandidate | null
  onSelect: (candidate: RootCauseCandidate) => void
}

export default function RootCauseRanking({
  candidates,
  selectedCandidate,
  onSelect,
}: RootCauseRankingProps) {
  const rankedCandidates = [...candidates].sort(
    (first, second) =>
      second.score - first.score ||
      first.service.localeCompare(second.service) ||
      first.traceId.localeCompare(second.traceId),
  )

  const maximumScore =
    getMaximumAbsoluteScore(rankedCandidates)

  if (rankedCandidates.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 px-6 py-12 text-center">
        <SearchX className="mb-4 h-10 w-10 text-slate-500" />

        <h3 className="text-base font-semibold text-slate-200">
          No Root Cause Candidates
        </h3>

        <p className="mt-2 max-w-md text-sm text-slate-400">
          No ranked root cause candidates are available
          for the current selection.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Ranking information */}

      <div className="flex items-start gap-3 rounded-lg border border-indigo-500/20 bg-indigo-500/5 p-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />

        <p className="text-xs leading-relaxed text-slate-400">
          Candidates are ranked using observed incident
          evidence. Ranking scores are not confidence
          percentages and do not establish confirmed
          root causes.
        </p>
      </div>

      {/* Ranked candidates */}

      <div className="space-y-3">
        {rankedCandidates.map((candidate, index) => {
          const isTopRanked = index === 0

          const isSelected =
            selectedCandidate?.service ===
              candidate.service &&
            selectedCandidate?.traceId ===
              candidate.traceId

          const isNegative = candidate.score < 0

          const barWidth = getScoreBarWidth(
            candidate.score,
            maximumScore,
          )

          const scoreColor = isNegative
            ? "text-rose-400"
            : candidate.score === 0
              ? "text-slate-400"
              : "text-emerald-400"

          const barColor = isNegative
            ? "bg-rose-500"
            : isTopRanked
              ? "bg-indigo-500"
              : "bg-sky-500"

          return (
            <button
              key={JSON.stringify([
                candidate.traceId,
                candidate.service,
              ])}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelect(candidate)}
              className={`w-full rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                isSelected
                  ? "border-indigo-500 bg-indigo-500/10"
                  : "border-slate-800 bg-slate-900/50 hover:border-slate-600 hover:bg-slate-800/50"
              }`}
            >
              {/* Candidate header */}

              <div className="flex items-start gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${
                    isTopRanked
                      ? "bg-amber-500/10 text-amber-400"
                      : "bg-slate-800 text-slate-400"
                  }`}
                >
                  {isTopRanked ? (
                    <Trophy className="h-5 w-5" />
                  ) : (
                    <span className="text-sm font-semibold">
                      #{index + 1}
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="break-all text-sm font-semibold text-slate-100">
                      {candidate.service}
                    </h3>

                    {isTopRanked && (
                      <span className="rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-400">
                        Top Ranked
                      </span>
                    )}
                  </div>

                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <Fingerprint className="h-3 w-3 shrink-0" />

                    <span className="truncate">
                      {candidate.traceId}
                    </span>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p
                    className={`text-xl font-bold tabular-nums ${scoreColor}`}
                  >
                    {candidate.score}
                  </p>

                  <p className="text-[10px] uppercase tracking-wide text-slate-500">
                    Score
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

              {/* Score visualization */}

              <div className="mt-4">
                <div className="mb-1.5 flex justify-between text-[10px] text-slate-500">
                  <span>Relative Score Magnitude</span>

                  <span>
                    {isNegative
                      ? "Negative"
                      : candidate.score === 0
                        ? "Neutral"
                        : "Positive"}
                  </span>
                </div>

                <div
                  className="h-2 overflow-hidden rounded-full bg-slate-800"
                  aria-hidden="true"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{
                      width: `${barWidth}%`,
                    }}
                  />
                </div>
              </div>

              {/* Score breakdown preview */}

              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                <div className="rounded-lg bg-slate-950/50 p-2.5">
                  <p className="text-[10px] text-slate-500">
                    Base Score
                  </p>

                  <p className="mt-1 text-sm font-semibold text-slate-200">
                    {candidate.baseScore ?? "N/A"}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-950/50 p-2.5">
                  <p className="text-[10px] text-slate-500">
                    Graph Score
                  </p>

                  <p className="mt-1 text-sm font-semibold text-sky-400">
                    {candidate.graphScore ?? "N/A"}
                  </p>
                </div>

                <div className="rounded-lg bg-slate-950/50 p-2.5">
                  <p className="text-[10px] text-slate-500">
                    Evidence Reasons
                  </p>

                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-200">
                    <Target className="h-3.5 w-3.5 text-indigo-400" />

                    {candidate.reasons.length}
                  </p>
                </div>
              </div>
            </button>
          )
        })}
      </div>

      {/* Ranking footer */}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-xs text-slate-500">
        <span>
          {rankedCandidates.length} candidate
          {rankedCandidates.length !== 1 ? "s" : ""}
        </span>

        <span>Sorted by evidence score</span>
      </div>
    </div>
  )
}