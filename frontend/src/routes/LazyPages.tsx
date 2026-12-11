import { lazy } from "react"
import { LoaderCircle } from "lucide-react"

/* =====================================================
   LAZY-LOADED DASHBOARD COMPONENTS
===================================================== */

export const OverviewPage = lazy(
  () => import("@/pages/OverviewPage"),
)

export const WorkspacePage = lazy(
  () => import("@/pages/WorkspacePage"),
)

export const SettingsPage = lazy(
  () => import("@/pages/SettingsPage"),
)

export const NotFoundPage = lazy(
  () => import("@/pages/NotFoundPage"),
)

export const InvestigationPage = lazy(
  () => import("@/pages/InvestigationPage"),
)

export const LogExplorerPage = lazy(
  () => import("@/pages/LogExplorerPage"),
)

export const TraceExplorerPage = lazy(
  () => import("@/pages/TraceExplorerPage"),
)

export const ServiceGraphPage = lazy(
  () => import("@/pages/ServiceGraphPage"),
)

export const RootCauseAnalysisPage = lazy(
  () => import("@/pages/RootCauseAnalysisPage"),
)

export const MLAnomaliesPage = lazy(
  () => import("@/pages/MLAnomaliesPage"),
)

export const AIAgentsPage = lazy(
  () => import("@/pages/AIAgentsPage"),
)

export const EvidenceExplorerPage = lazy(
  () => import("@/pages/EvidenceExplorerPage"),
)

export const HypothesisAnalysisPage = lazy(
  () => import("@/pages/HypothesisAnalysisPage"),
)

export const RemediationPage = lazy(
  () => import("@/pages/RemediationPage"),
)

export const ReportsPage = lazy(
  () => import("@/pages/ReportsPage"),
)

/* =====================================================
   PAGE LOADING FALLBACK
===================================================== */

export function PageLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[60vh] items-center justify-center"
    >
      <div className="flex flex-col items-center text-center">
        <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/10 p-5">
          <LoaderCircle className="h-8 w-8 animate-spin text-indigo-400" />
        </div>

        <h2 className="mt-5 text-sm font-semibold text-slate-200">
          Loading Workspace
        </h2>

        <p className="mt-2 text-xs text-slate-500">
          Preparing your investigation dashboard...
        </p>
      </div>
    </div>
  )
}