'use client'

import { useCallback, useRef } from 'react'
import dynamic from 'next/dynamic'
import type { KnowledgeGraphData, KnowledgeGraphNode, ExpertiseDomain } from '@/lib/types'

const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false })

type KnowledgeGraphProps = {
  data: KnowledgeGraphData
  width?: number
  height?: number
  onNodeClick?: (nodeId: string) => void
}

const DOMAIN_COLORS: Record<ExpertiseDomain, string> = {
  backend: '#3b82f6',
  frontend: '#22c55e',
  database: '#f97316',
  infrastructure: '#8b5cf6',
  security: '#ef4444',
  'business-logic': '#06b6d4',
  product: '#ec4899',
  compliance: '#eab308',
  devops: '#14b8a6',
  other: '#6b7280',
}

function getNodeColor(node: KnowledgeGraphNode): string {
  if (node.domains.length === 0) return DOMAIN_COLORS.other
  return DOMAIN_COLORS[node.domains[0]] || DOMAIN_COLORS.other
}

function getNodeSize(node: KnowledgeGraphNode): number {
  return Math.max(4, Math.min(16, 4 + node.questionsAnswered * 2))
}

export function KnowledgeGraph({
  data,
  width = 600,
  height = 400,
  onNodeClick,
}: KnowledgeGraphProps) {
  const fgRef = useRef<ReturnType<typeof import('react-force-graph-2d').default> | null>(null)

  const graphData = {
    nodes: data.nodes.map((n) => ({
      ...n,
      val: getNodeSize(n),
      color: getNodeColor(n),
    })),
    links: data.edges.map((e) => ({
      source: e.source,
      target: e.target,
      weight: e.weight,
      questionIds: e.questionIds,
    })),
  }

  const handleNodeClick = useCallback(
    (node: { id?: string | number }) => {
      if (node.id && onNodeClick) {
        onNodeClick(String(node.id))
      }
    },
    [onNodeClick]
  )

  const nodeCanvasObject = useCallback(
    (node: { x?: number; y?: number; color?: string; name?: string; val?: number }, ctx: CanvasRenderingContext2D) => {
      const x = node.x || 0
      const y = node.y || 0
      const size = (node.val || 4) as number
      const color = (node.color || '#6b7280') as string

      // Draw circle
      ctx.beginPath()
      ctx.arc(x, y, size, 0, 2 * Math.PI)
      ctx.fillStyle = color
      ctx.fill()
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'
      ctx.lineWidth = 1.5
      ctx.stroke()

      // Draw label
      const label = (node.name as string) || ''
      ctx.font = '3px Sans-Serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillStyle = 'rgba(0,0,0,0.8)'
      ctx.fillText(label, x, y + size + 4)
    },
    []
  )

  const linkDirectionalArrowLength = useCallback(
    (link: { weight?: number }) => Math.max(3, (link.weight || 1) * 2),
    []
  )

  const linkWidth = useCallback(
    (link: { weight?: number }) => Math.max(1, (link.weight || 1)),
    []
  )

  if (data.nodes.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <p className="text-sm">No data yet. Referrals between SMEs will appear here.</p>
      </div>
    )
  }

  return (
    <div className="relative">
      {/* Legend */}
      <div className="absolute right-2 top-2 z-10 rounded-md bg-background/90 p-2 text-xs shadow-sm border">
        <p className="font-medium mb-1">Domains</p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
          {Object.entries(DOMAIN_COLORS).map(([domain, color]) => (
            <div key={domain} className="flex items-center gap-1">
              <div
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="text-muted-foreground">{domain}</span>
            </div>
          ))}
        </div>
      </div>

      <ForceGraph2D
        ref={fgRef as React.RefObject<never>}
        graphData={graphData}
        width={width}
        height={height}
        nodeCanvasObject={nodeCanvasObject}
        nodePointerAreaPaint={(node: { x?: number; y?: number; val?: number }, color: string, ctx: CanvasRenderingContext2D) => {
          const size = (node.val || 4) as number
          ctx.beginPath()
          ctx.arc(node.x || 0, node.y || 0, size + 2, 0, 2 * Math.PI)
          ctx.fillStyle = color
          ctx.fill()
        }}
        linkDirectionalArrowLength={linkDirectionalArrowLength}
        linkDirectionalArrowRelPos={1}
        linkWidth={linkWidth}
        linkColor={() => 'rgba(100,100,100,0.4)'}
        onNodeClick={handleNodeClick}
        cooldownTicks={100}
        enableZoomInteraction={true}
        enablePanInteraction={true}
      />
    </div>
  )
}
