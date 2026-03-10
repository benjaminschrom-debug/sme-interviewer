'use client'

import { useState } from 'react'
import { ChevronRight, FileText, PanelLeftClose, PanelLeft } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Module, SpecType } from '@/lib/types'

type ModuleSidebarProps = {
  modules: Module[]
  selectedModuleId: string
  onSelectModule: (moduleId: string) => void
  specType: SpecType
  onSpecTypeChange: (type: SpecType) => void
}

export function ModuleSidebar({
  modules,
  selectedModuleId,
  onSelectModule,
  specType,
  onSpecTypeChange,
}: ModuleSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [expandedIds, setExpandedIds] = useState<string[]>(
    modules.map((m) => m.id)
  )

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  const renderModule = (module: Module, depth: number = 0) => {
    const isExpanded = expandedIds.includes(module.id)
    const hasChildren = module.children && module.children.length > 0
    const isSelected = selectedModuleId === module.id

    return (
      <div key={module.id}>
        <Button
          variant="ghost"
          className={cn(
            'w-full justify-start gap-2 px-2 py-1.5 h-auto font-normal',
            isSelected && 'bg-accent text-accent-foreground'
          )}
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
          onClick={() => {
            if (hasChildren) {
              toggleExpanded(module.id)
            }
            onSelectModule(module.id)
          }}
        >
          {hasChildren ? (
            <ChevronRight
              className={cn(
                'h-4 w-4 shrink-0 transition-transform',
                isExpanded && 'rotate-90'
              )}
            />
          ) : (
            <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
          )}
          <span className="truncate text-sm">{module.name}</span>
        </Button>
        {hasChildren && isExpanded && (
          <div>
            {module.children!.map((child) => renderModule(child, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  if (isCollapsed) {
    return (
      <div className="flex h-full w-12 flex-col border-r bg-card">
        <div className="flex items-center justify-center border-b py-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed(false)}
            className="h-8 w-8"
          >
            <PanelLeft className="h-4 w-4" />
          </Button>
        </div>
        <ScrollArea className="h-0 flex-1">
          <div className="flex flex-col items-center gap-2 p-2">
            {modules.map((module) => (
              <Button
                key={module.id}
                variant="ghost"
                size="icon"
                className={cn(
                  'h-8 w-8 shrink-0',
                  selectedModuleId === module.id && 'bg-accent'
                )}
                onClick={() => onSelectModule(module.id)}
                title={module.name}
              >
                <FileText className="h-4 w-4" />
              </Button>
            ))}
          </div>
        </ScrollArea>
      </div>
    )
  }

  return (
    <div className="flex h-full w-64 flex-col border-r bg-card">
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h3 className="text-sm font-semibold">Modules</h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsCollapsed(true)}
          className="h-6 w-6"
        >
          <PanelLeftClose className="h-4 w-4" />
        </Button>
      </div>
      <div className="border-b px-4 py-3">
        <Tabs value={specType} onValueChange={(v) => onSpecTypeChange(v as SpecType)}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="product" className="text-xs">
              Product
            </TabsTrigger>
            <TabsTrigger value="technical" className="text-xs">
              Technical
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <ScrollArea className="h-0 flex-1">
        <div className="p-2">{modules.map((module) => renderModule(module))}</div>
      </ScrollArea>
    </div>
  )
}
