import { Link } from "react-router-dom"

import {
  Search,
  ArrowRight,
} from "lucide-react"

import { ROUTES } from "@/routes/paths"

import EmptyState from "./EmptyState"

interface InvestigationRequiredProps {
  description?: string
}

export default function InvestigationRequired({
  description = "Start an investigation to explore real incident analysis results.",
}: InvestigationRequiredProps) {
  return (
    <EmptyState
      icon={Search}
      title="No Investigation Data"
      description={description}
      action={
        <Link
          to={ROUTES.investigation}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-500"
        >
          Start Investigation
          <ArrowRight className="h-4 w-4" />
        </Link>
      }
    />
  )
}
