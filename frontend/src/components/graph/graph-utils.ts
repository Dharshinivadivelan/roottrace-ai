import type { ExplorerLog } from "@/components/logs/log-utils"

export type ServiceStatus =
  | "ERROR"
  | "WARNING"
  | "HEALTHY"
  | "UNKNOWN"

export interface ServiceGraphNode {
  id: string
  label: string
  status: ServiceStatus
  totalLogs: number
  errorCount: number
  warningCount: number
  infoCount: number
  rootCauseScore: number | null
  isRootCauseCandidate: boolean
}

export interface ServiceGraphEdge {
  id: string
  source: string
  target: string
  weight: number | null
}

export interface ServiceGraphData {
  nodes: ServiceGraphNode[]
  edges: ServiceGraphEdge[]
}

function asRecord(
  value: unknown,
): Record<string, unknown> | null {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : null
}

function getServiceId(value: unknown): string | null {
  if (typeof value === "string") {
    return value.trim() || null
  }

  const item = asRecord(value)

  if (!item) {
    return null
  }

  const id =
    item.id ??
    item.service ??
    item.name ??
    item.service_name

  return typeof id === "string"
    ? id.trim() || null
    : null
}

export function getServiceStatus(
  logs: ExplorerLog[],
): ServiceStatus {
  if (logs.length === 0) {
    return "UNKNOWN"
  }

  if (logs.some((log) => log.level === "ERROR")) {
    return "ERROR"
  }

  if (logs.some((log) => log.level === "WARNING")) {
    return "WARNING"
  }

  if (logs.every((log) => log.level === "INFO")) {
    return "HEALTHY"
  }

  return "UNKNOWN"
}

export function transformServiceGraph(
  graph: unknown,
  logs: ExplorerLog[] = [],
  rootCauseCandidates: unknown = [],
): ServiceGraphData {
  const data = asRecord(graph)

  if (!data) {
    return { nodes: [], edges: [] }
  }

  const serviceIds = new Set<string>()

  const rawNodes = Array.isArray(data.nodes)
    ? data.nodes
    : []

  const rawEdges = Array.isArray(data.edges)
    ? data.edges
    : []

  for (const rawNode of rawNodes) {
    const id = getServiceId(rawNode)

    if (id) {
      serviceIds.add(id)
    }
  }

  const edges: ServiceGraphEdge[] = []

  const seenEdges = new Set<string>()

  for (const rawEdge of rawEdges) {
    const edge = asRecord(rawEdge)

    if (!edge) {
      continue
    }

    const source = getServiceId(edge.source)
    const target = getServiceId(edge.target)

    if (!source || !target) {
      continue
    }

    serviceIds.add(source)
    serviceIds.add(target)

    const id = JSON.stringify([source, target])

    if (seenEdges.has(id)) {
      continue
    }

    seenEdges.add(id)

    const rawWeight =
      edge.weight ??
      edge.count ??
      edge.connection_count

    edges.push({
      id,
      source,
      target,
      weight:
        typeof rawWeight === "number" &&
        Number.isFinite(rawWeight) &&
        rawWeight >= 0
          ? rawWeight
          : null,
    })
  }

  const candidateScores = new Map<string, number>()

  if (Array.isArray(rootCauseCandidates)) {
    for (const candidate of rootCauseCandidates) {
      const item = asRecord(candidate)

      if (
        !item ||
        typeof item.service !== "string" ||
        typeof item.score !== "number" ||
        !Number.isFinite(item.score)
      ) {
        continue
      }

      const previousScore =
        candidateScores.get(item.service)

      if (
        previousScore === undefined ||
        item.score > previousScore
      ) {
        candidateScores.set(
          item.service,
          item.score,
        )
      }
    }
  }

  const logsByService =
    new Map<string, ExplorerLog[]>()

  for (const log of logs) {
    const serviceLogs =
      logsByService.get(log.service) ?? []

    serviceLogs.push(log)

    logsByService.set(log.service, serviceLogs)
  }

  const nodes: ServiceGraphNode[] =
    [...serviceIds].map((id) => {
      const serviceLogs =
        logsByService.get(id) ?? []

      return {
        id,
        label: id,

        status: getServiceStatus(serviceLogs),

        totalLogs: serviceLogs.length,

        errorCount: serviceLogs.filter(
          (log) => log.level === "ERROR",
        ).length,

        warningCount: serviceLogs.filter(
          (log) => log.level === "WARNING",
        ).length,

        infoCount: serviceLogs.filter(
          (log) => log.level === "INFO",
        ).length,

        rootCauseScore:
          candidateScores.get(id) ?? null,

        isRootCauseCandidate:
          candidateScores.has(id),
      }
    })

  return { nodes, edges }
}

export function getGraphStatistics(
  graph: ServiceGraphData,
) {
  return {
    totalServices: graph.nodes.length,

    totalConnections: graph.edges.length,

    errorServices: graph.nodes.filter(
      (node) => node.status === "ERROR",
    ).length,

    warningServices: graph.nodes.filter(
      (node) => node.status === "WARNING",
    ).length,

    healthyServices: graph.nodes.filter(
      (node) => node.status === "HEALTHY",
    ).length,

    unknownServices: graph.nodes.filter(
      (node) => node.status === "UNKNOWN",
    ).length,

    rootCauseCandidates: graph.nodes.filter(
      (node) => node.isRootCauseCandidate,
    ).length,
  }
}

export function getServiceConnections(
  graph: ServiceGraphData,
  serviceId: string,
) {
  return {
    incoming: graph.edges.filter(
      (edge) => edge.target === serviceId,
    ),

    outgoing: graph.edges.filter(
      (edge) => edge.source === serviceId,
    ),
  }
}