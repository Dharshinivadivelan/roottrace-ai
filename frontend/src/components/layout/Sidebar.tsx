import { NavLink } from "react-router-dom"

import {
  Activity,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from "lucide-react"

import { NAVIGATION_GROUPS } from "@/routes/navigation"

interface SidebarProps {
  collapsed: boolean
  mobileOpen: boolean
  onToggle: () => void
  onMobileClose: () => void
}

export default function Sidebar({
  collapsed,
  mobileOpen,
  onToggle,
  onMobileClose,
}: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={onMobileClose}
        />
      )}

      <aside
        className={[
          "fixed inset-y-0 left-0 z-50 flex h-dvh flex-col",
          "border-r border-slate-800 bg-[#0f172a]",
          "transition-[width,transform] duration-200",
          "w-64 lg:static lg:translate-x-0",
          mobileOpen
            ? "translate-x-0"
            : "-translate-x-full",
          collapsed ? "lg:w-20" : "lg:w-64",
        ].join(" ")}
      >
        <div className="flex h-20 shrink-0 items-center gap-3 border-b border-slate-800 px-4">

          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15">
            <Activity className="h-6 w-6 text-indigo-400" />
          </div>

          <div
            className={[
              "min-w-0 flex-1",
              collapsed ? "lg:hidden" : "",
            ].join(" ")}
          >
            <h1 className="whitespace-nowrap text-base font-bold text-white">
              RootTrace AI
            </h1>

            <p className="text-xs text-slate-400">
              Incident Intelligence
            </p>
          </div>

          <button
            type="button"
            onClick={onMobileClose}
            aria-label="Close sidebar"
            className="rounded-md p-1 text-slate-400 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>

        </div>

        <nav
          aria-label="Main navigation"
          className="flex-1 space-y-6 overflow-y-auto px-3 py-5"
        >
          {NAVIGATION_GROUPS.map((group) => (
            <div key={group.title}>

              <p
                className={[
                  "mb-2 px-3 text-[10px] font-semibold tracking-widest text-slate-500",
                  collapsed ? "lg:hidden" : "",
                ].join(" ")}
              >
                {group.title}
              </p>

              <div className="space-y-1">

                {group.items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === "/"}
                    title={item.title}
                    aria-label={item.title}
                    onClick={onMobileClose}
                    className={({ isActive }) =>
                      [
                        "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm",
                        "transition-colors",
                        collapsed
                          ? "lg:justify-center"
                          : "",
                        isActive
                          ? "bg-indigo-500/15 font-medium text-indigo-300"
                          : "text-slate-400 hover:bg-slate-800 hover:text-white",
                      ].join(" ")
                    }
                  >
                    <item.icon className="h-[18px] w-[18px] shrink-0" />

                    <span
                      className={[
                        "whitespace-nowrap",
                        collapsed ? "lg:hidden" : "",
                      ].join(" ")}
                    >
                      {item.title}
                    </span>
                  </NavLink>
                ))}

              </div>

            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-slate-800 p-3">

          <div
            className={[
              "mb-3 rounded-lg bg-slate-800/50 p-3",
              collapsed ? "lg:hidden" : "",
            ].join(" ")}
          >
            <p className="text-xs font-medium text-slate-300">
              RootTrace AI
            </p>

            <p className="mt-1 text-[11px] text-slate-500">
              Multi-Agent Investigation Platform
            </p>
          </div>

          <button
            type="button"
            onClick={onToggle}
            aria-label={
              collapsed
                ? "Expand sidebar"
                : "Collapse sidebar"
            }
            aria-expanded={!collapsed}
            className="hidden w-full items-center justify-center gap-2 rounded-lg p-2.5 text-sm text-slate-400 hover:bg-slate-800 hover:text-white lg:flex"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-5 w-5" />
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4" />
                Collapse sidebar
              </>
            )}
          </button>

        </div>

      </aside>
    </>
  )
}