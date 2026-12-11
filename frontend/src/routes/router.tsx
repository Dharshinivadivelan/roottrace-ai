import { Suspense } from "react"
import { createBrowserRouter } from "react-router-dom"

import AppLayout from "@/layouts/AppLayout"

import {
  OverviewPage,
  WorkspacePage,
  SettingsPage,
  NotFoundPage,
  InvestigationPage,
  LogExplorerPage,
  TraceExplorerPage,
  ServiceGraphPage,
  RootCauseAnalysisPage,
  MLAnomaliesPage,
  AIAgentsPage,
  EvidenceExplorerPage,
  HypothesisAnalysisPage,
  RemediationPage,
  ReportsPage,
  PageLoadingFallback,
} from "./LazyPages"

import { ROUTES } from "./paths"
import { NAVIGATION_ITEMS } from "./navigation"

/* =====================================================
   APPLICATION ROUTER
===================================================== */

export const router = createBrowserRouter([
  {
    path: "/",

    element: <AppLayout />,

    children: [
      ...NAVIGATION_ITEMS.map((item) => ({
        path: item.path,

        element: (
          <Suspense fallback={<PageLoadingFallback />}>
            {item.path === ROUTES.overview ? (
              <OverviewPage />
            ) : item.path === ROUTES.settings ? (
              <SettingsPage />
            ) : item.path === ROUTES.investigation ? (
              <InvestigationPage />
            ) : item.title === "Log Explorer" ? (
              <LogExplorerPage />
            ) : item.title === "Trace Explorer" ? (
              <TraceExplorerPage />
            ) : item.title === "Service Graph" ? (
              <ServiceGraphPage />
            ) : item.title === "Root Cause Analysis" ? (
              <RootCauseAnalysisPage />
            ) : item.title === "ML Anomalies" ? (
              <MLAnomaliesPage />
            ) : item.title === "AI Agents" ? (
              <AIAgentsPage />
            ) : item.title === "Evidence Explorer" ? (
              <EvidenceExplorerPage />
            ) : item.title === "Hypotheses" ? (
              <HypothesisAnalysisPage />
            ) : item.title === "Remediation" ? (
              <RemediationPage />
            ) : item.title === "Reports" ? (
              <ReportsPage />
            ) : (
              <WorkspacePage
                title={item.title}
                description={item.description}
                icon={item.icon}
              />
            )}
          </Suspense>
        ),
      })),

      {
        path: "*",

        element: (
          <Suspense fallback={<PageLoadingFallback />}>
            <NotFoundPage />
          </Suspense>
        ),
      },
    ],
  },
])