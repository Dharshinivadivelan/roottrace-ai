import dagre from "@dagrejs/dagre"

import {
  MarkerType,
  Position,
} from "@xyflow/react"

import type {
  Node,
  Edge,
} from "@xyflow/react"

import type {
  ServiceGraphData,
  ServiceGraphNode,
} from "./graph-utils"

export const NODE_WIDTH = 240
export const NODE_HEIGHT = 150

export type LayoutDirection = "TB" | "LR"

export type FlowServiceNode = Node<
  ServiceGraphNode & Record<string, unknown>,
  "service"
>

export function createGraphLayout(
  data: ServiceGraphData,
  direction: LayoutDirection = "LR",
): {
  nodes: FlowServiceNode[]
  edges: Edge[]
} {
  const layoutGraph = new dagre.graphlib.Graph()

  layoutGraph.setDefaultEdgeLabel(() => ({}))

  layoutGraph.setGraph({
    rankdir: direction,
    nodesep: 80,
    ranksep: 130,
    marginx: 40,
    marginy: 40,
  })

  for (const node of data.nodes) {
    layoutGraph.setNode(node.id, {
      width: NODE_WIDTH,
      height: NODE_HEIGHT,
    })
  }

  for (const edge of data.edges) {
    layoutGraph.setEdge(
      edge.source,
      edge.target,
    )
  }

  dagre.layout(layoutGraph)

  const horizontal = direction === "LR"

  const nodes: FlowServiceNode[] =
    data.nodes.map((node) => {
      const position = layoutGraph.node(node.id)

      return {
        id: node.id,

        type: "service",

        position: {
          x: position.x - NODE_WIDTH / 2,
          y: position.y - NODE_HEIGHT / 2,
        },

        sourcePosition: horizontal
          ? Position.Right
          : Position.Bottom,

        targetPosition: horizontal
          ? Position.Left
          : Position.Top,

        data: { ...node },
      }
    })

  const edges: Edge[] =
    data.edges.map((edge) => ({
      id: edge.id,

      source: edge.source,
      target: edge.target,

      type: "smoothstep",

      animated: false,

      label:
        edge.weight === null
          ? undefined
          : String(edge.weight),

      markerEnd: {
        type: MarkerType.ArrowClosed,
        color: "#64748b",
        width: 20,
        height: 20,
      },

      style: {
        stroke: "#64748b",
        strokeWidth: 2,
      },

      labelStyle: {
        fill: "#cbd5e1",
        fontSize: 11,
      },

      labelBgStyle: {
        fill: "#0f172a",
        fillOpacity: 0.9,
      },
    }))

  return { nodes, edges }
}