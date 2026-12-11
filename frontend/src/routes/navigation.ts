import {
  LayoutDashboard,
  Search,
  ScrollText,
  Route,
  Network,
  Target,
  Activity,
  Bot,
  Fingerprint,
  BrainCircuit,
  Wrench,
  FileText,
  Settings,
} from "lucide-react"

import type { LucideIcon } from "lucide-react"

import { ROUTES } from "./paths"

import type { ApplicationRoute } from "./paths"

export interface NavigationItem {
  title: string
  path: ApplicationRoute
  icon: LucideIcon
  description: string
}

export interface NavigationGroup {
  title: string
  items: NavigationItem[]
}

export const NAVIGATION_GROUPS: NavigationGroup[] = [
  {
    title: "WORKSPACE",
    items: [
      {
        title: "Overview",
        path: ROUTES.overview,
        icon: LayoutDashboard,
        description: "Incident overview and investigation summary",
      },
      {
        title: "Investigation",
        path: ROUTES.investigation,
        icon: Search,
        description: "Start and manage incident investigations",
      },
    ],
  },
  {
    title: "OBSERVABILITY",
    items: [
      {
        title: "Log Explorer",
        path: ROUTES.logs,
        icon: ScrollText,
        description: "Explore application logs",
      },
      {
        title: "Trace Explorer",
        path: ROUTES.traces,
        icon: Route,
        description: "Analyze request execution traces",
      },
      {
        title: "Service Graph",
        path: ROUTES.serviceGraph,
        icon: Network,
        description: "Visualize observed service relationships",
      },
      {
        title: "Root Cause Analysis",
        path: ROUTES.rootCause,
        icon: Target,
        description: "Explore ranked root cause candidates",
      },
      {
        title: "ML Anomalies",
        path: ROUTES.anomalies,
        icon: Activity,
        description: "Inspect machine learning anomaly detection",
      },
    ],
  },
  {
    title: "AI INTELLIGENCE",
    items: [
      {
        title: "AI Agents",
        path: ROUTES.agents,
        icon: Bot,
        description: "Inspect agent execution and recovery",
      },
      {
        title: "Evidence Explorer",
        path: ROUTES.evidence,
        icon: Fingerprint,
        description: "Explore investigation evidence and provenance",
      },
      {
        title: "Hypotheses",
        path: ROUTES.hypotheses,
        icon: BrainCircuit,
        description: "Review hypotheses and verification results",
      },
      {
        title: "Remediation",
        path: ROUTES.remediation,
        icon: Wrench,
        description: "Review recommended corrective actions",
      },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      {
        title: "Reports",
        path: ROUTES.reports,
        icon: FileText,
        description: "View final investigation reports",
      },
      {
        title: "Settings",
        path: ROUTES.settings,
        icon: Settings,
        description: "Inspect backend and model configuration",
      },
    ],
  },
]

export const NAVIGATION_ITEMS =
  NAVIGATION_GROUPS.flatMap(
    (group) => group.items,
  )

export function getNavigationItem(
  pathname: string,
): NavigationItem | undefined {
  return NAVIGATION_ITEMS.find(
    (item) => item.path === pathname,
  )
}