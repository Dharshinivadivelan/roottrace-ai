import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import {
  QueryClientProvider,
} from "@tanstack/react-query"

import {
  ReactQueryDevtools,
} from "@tanstack/react-query-devtools"

import "@fontsource-variable/inter"
import "@fontsource-variable/jetbrains-mono"

import "./index.css"
import "./styles/theme.css"
import "./styles/global.css"

import { queryClient } from "./lib/query-client"

import App from "./App.tsx"

document.documentElement.classList.add("dark")

createRoot(
  document.getElementById("root")!,
).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>

      <App />

      {import.meta.env.DEV && (
        <ReactQueryDevtools
          initialIsOpen={false}
        />
      )}

    </QueryClientProvider>
  </StrictMode>,
)