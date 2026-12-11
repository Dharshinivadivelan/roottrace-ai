import { Link } from "react-router-dom"

import {
  ArrowRight,
  Construction,
} from "lucide-react"

import type { LucideIcon } from "lucide-react"

import {
  PageHeader,
  EmptyState,
} from "@/components/shared"

import { ROUTES } from "@/routes/paths"

interface WorkspacePageProps {
  title: string
  description: string
  icon: LucideIcon
}

export default function WorkspacePage({
  title,
  description,
  icon,
}: WorkspacePageProps) {
  return (
    <section className="space-y-6">

      <PageHeader
        title={title}
        description={description}
        icon={icon}
      />

      <EmptyState
        icon={Construction}
        title="Workspace Under Development"
        description="This workspace will display real investigation data as its features are implemented."
        action={
          <Link
            to={ROUTES.overview}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Return to Overview
            <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />

    </section>
  )
}