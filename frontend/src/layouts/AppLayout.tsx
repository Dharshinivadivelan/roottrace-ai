import { useState } from "react"

import { Outlet } from "react-router-dom"

import Sidebar from "@/components/layout/Sidebar"
import Header from "@/components/layout/Header"

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false)

  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="flex h-dvh overflow-hidden bg-[#020617] text-slate-100">

      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onToggle={() =>
          setCollapsed((previous) => !previous)
        }
        onMobileClose={() =>
          setMobileOpen(false)
        }
      />

      <div className="flex min-w-0 flex-1 flex-col">

        <Header
          onOpenSidebar={() =>
            setMobileOpen(true)
          }
        />

        <main
          id="main-content"
          className="min-h-0 flex-1 overflow-y-auto"
        >
          <div className="mx-auto w-full max-w-[1920px] p-4 md:p-6 xl:p-8">

            <Outlet />

          </div>
        </main>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-800 bg-[#0f172a] px-4 py-3 text-[11px] text-slate-500 lg:px-6">

          <span>
            RootTrace AI · Incident Intelligence
          </span>

          <span className="hidden sm:inline">
            Evidence-Driven Investigation
          </span>

        </footer>

      </div>

    </div>
  )
}