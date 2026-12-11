import {
  ChevronRight,
  Menu,
  Plus,
} from "lucide-react"

import {
  Link,
  useLocation,
} from "react-router-dom"

import {
  getNavigationItem,
} from "@/routes/navigation"

import { ROUTES } from "@/routes/paths"

import SystemStatus from "./SystemStatus"
import InvestigationStatus from "./InvestigationStatus"

interface HeaderProps {
  onOpenSidebar: () => void
}

export default function Header({
  onOpenSidebar,
}: HeaderProps) {
  const location = useLocation()

  const currentPage = getNavigationItem(
    location.pathname,
  )

  return (
    <header className="flex min-h-16 shrink-0 items-center justify-between gap-3 border-b border-slate-800 bg-[#0f172a]/95 px-4 py-3 lg:px-6">

      <div className="flex min-w-0 items-center gap-3">

        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-2 text-sm"
        >
          <Link
            to={ROUTES.overview}
            className="hidden text-slate-500 hover:text-slate-200 md:inline"
          >
            Workspace
          </Link>

          <ChevronRight className="hidden h-4 w-4 shrink-0 text-slate-600 md:block" />

          <span
            aria-current="page"
            className="truncate font-medium text-slate-200"
          >
            {currentPage?.title ?? "Page Not Found"}
          </span>
        </nav>

      </div>

      <div className="flex shrink-0 items-center gap-3 lg:gap-5">

        <InvestigationStatus />

        <div className="hidden h-6 w-px bg-slate-800 xl:block" />

        <SystemStatus />

        <Link
          to={ROUTES.investigation}
          aria-label="New investigation"
          title="New investigation"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />

          <span className="hidden md:inline">
            New Investigation
          </span>
        </Link>

      </div>

    </header>
  )
}