import { Link } from "react-router-dom"

import { ArrowLeft, SearchX } from "lucide-react"

import { ROUTES } from "@/routes/paths"

export default function NotFoundPage() {
  return (
    <section className="flex min-h-96 flex-col items-center justify-center p-8 text-center">

      <SearchX className="mb-5 h-14 w-14 text-indigo-400" />

      <p className="text-sm font-semibold text-indigo-400">
        ERROR 404
      </p>

      <h1 className="mt-2 text-3xl font-bold">
        Page Not Found
      </h1>

      <p className="mt-3 text-sm text-slate-400">
        The requested workspace does not exist.
      </p>

      <Link
        to={ROUTES.overview}
        className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Overview
      </Link>

    </section>
  )
}