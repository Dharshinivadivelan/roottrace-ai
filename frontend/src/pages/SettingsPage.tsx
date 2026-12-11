import {
  Activity,
  Server,
  Wifi,
  WifiOff,
  RefreshCw,
  LoaderCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

import { useBackendConnection } from "@/hooks/useBackendConnection"

import { API_BASE_URL } from "@/api/config"

export default function SettingsPage() {
  const {
    status,
    latency,
    lastChecked,
    error,
    checkConnection,
  } = useBackendConnection()

  return (
    <main className="flex min-h-screen items-center justify-center bg-rt-background p-6 text-rt-text">

      <Card className="w-full max-w-xl border-rt-border bg-rt-surface">

        <CardHeader>

          <div className="mb-4 flex items-center gap-3">

            <Activity className="h-9 w-9 text-rt-primary" />

            <Badge className="bg-rt-primary text-white">
              Phase 10
            </Badge>

          </div>

          <CardTitle className="text-3xl font-bold">
            RootTrace AI
          </CardTitle>

          <CardDescription>
            Intelligent Incident Investigation Platform
          </CardDescription>

        </CardHeader>

        <CardContent className="space-y-5">

          <div className="rounded-lg border border-rt-border p-4">

            <div className="mb-3 flex items-center gap-2">

              <Server className="h-5 w-5 text-rt-muted" />

              <span className="font-semibold">
                Backend API Connection
              </span>

            </div>

            <p className="break-all font-technical text-xs text-rt-muted">
              {API_BASE_URL}
            </p>

          </div>

          {status === "checking" && (
            <div
              role="status"
              className="flex items-center gap-3 rounded-lg border border-blue-900 bg-blue-950/30 p-4 text-blue-400"
            >
              <LoaderCircle className="h-5 w-5 animate-spin" />
              Checking backend connection...
            </div>
          )}

          {status === "connected" && (
            <div
              role="status"
              className="flex items-center justify-between rounded-lg border border-green-900 bg-green-950/30 p-4 text-green-400"
            >

              <div className="flex items-center gap-3">
                <Wifi className="h-5 w-5" />
                Backend Connected
              </div>

              <span className="font-technical text-sm">
                {latency} ms
              </span>

            </div>
          )}

          {status === "disconnected" && (
            <div
              role="alert"
              className="space-y-2 rounded-lg border border-red-900 bg-red-950/30 p-4 text-red-400"
            >

              <div className="flex items-center gap-3">
                <WifiOff className="h-5 w-5" />
                Backend Disconnected
              </div>

              <p className="text-xs">
                {error}
              </p>

              <p className="text-xs">
                Check whether the FastAPI server is running.
              </p>

            </div>
          )}

          {lastChecked && (
            <p className="text-xs text-rt-muted">
              Last checked:{" "}
              {new Date(lastChecked).toLocaleTimeString()}
            </p>
          )}

          <Button
            className="w-full bg-rt-primary text-white"
            disabled={status === "checking"}
            onClick={() => void checkConnection()}
          >

            <RefreshCw
              className={`mr-2 h-4 w-4 ${
                status === "checking"
                  ? "animate-spin"
                  : ""
              }`}
            />

            Check Backend Connection

          </Button>

        </CardContent>

      </Card>

    </main>
  )
}