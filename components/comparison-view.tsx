'use client'

import { useState } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { LayoutGrid, Layers } from 'lucide-react'
import { SpecViewer } from './spec-viewer'
import type { Spec } from '@/lib/types'

type ViewMode = 'side-by-side' | 'tabs'

type ComparisonViewProps = {
  legacyProductSpec?: Spec
  legacyTechnicalSpec?: Spec
  rewriteProductSpec?: Spec
  rewriteTechnicalSpec?: Spec
}

export function ComparisonView({
  legacyProductSpec,
  legacyTechnicalSpec,
  rewriteProductSpec,
  rewriteTechnicalSpec,
}: ComparisonViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('side-by-side')

  if (viewMode === 'tabs') {
    return (
      <div className="flex h-full flex-col">
        <div className="border-b px-6 py-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Specification Comparison</h2>
            <ToggleGroup
              type="single"
              value={viewMode}
              onValueChange={(value) => value && setViewMode(value as ViewMode)}
            >
              <ToggleGroupItem value="side-by-side" aria-label="Side by side">
                <LayoutGrid className="h-4 w-4" />
              </ToggleGroupItem>
              <ToggleGroupItem value="tabs" aria-label="Tabs">
                <Layers className="h-4 w-4" />
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>
        <Tabs defaultValue="legacy" className="flex flex-1 flex-col">
          <div className="border-b px-6">
            <TabsList className="h-auto gap-4 bg-transparent p-0">
              <TabsTrigger
                value="legacy"
                className="rounded-none border-b-2 border-transparent px-0 pb-3 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                Legacy Specs
              </TabsTrigger>
              <TabsTrigger
                value="rewrite"
                className="rounded-none border-b-2 border-transparent px-0 pb-3 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"
              >
                Modern Specs
              </TabsTrigger>
            </TabsList>
          </div>
          <TabsContent value="legacy" className="m-0 flex-1">
            <SpecViewer
              productSpec={legacyProductSpec}
              technicalSpec={legacyTechnicalSpec}
              title="Legacy Specifications"
              showGaps={false}
            />
          </TabsContent>
          <TabsContent value="rewrite" className="m-0 flex-1">
            <SpecViewer
              productSpec={rewriteProductSpec}
              technicalSpec={rewriteTechnicalSpec}
              title="Modern Specifications"
              showGaps={false}
            />
          </TabsContent>
        </Tabs>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      <div className="border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Specification Comparison</h2>
          <ToggleGroup
            type="single"
            value={viewMode}
            onValueChange={(value) => value && setViewMode(value as ViewMode)}
          >
            <ToggleGroupItem value="side-by-side" aria-label="Side by side">
              <LayoutGrid className="h-4 w-4" />
            </ToggleGroupItem>
            <ToggleGroupItem value="tabs" aria-label="Tabs">
              <Layers className="h-4 w-4" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </div>
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 border-r">
          <SpecViewer
            productSpec={legacyProductSpec}
            technicalSpec={legacyTechnicalSpec}
            title="Legacy Specifications"
            showGaps={false}
          />
        </div>
        <div className="flex-1">
          <SpecViewer
            productSpec={rewriteProductSpec}
            technicalSpec={rewriteTechnicalSpec}
            title="Modern Specifications"
            showGaps={false}
          />
        </div>
      </div>
    </div>
  )
}
