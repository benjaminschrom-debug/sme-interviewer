'use client'

import { useState, useRef } from 'react'
import { Upload, FileSpreadsheet, Loader2, CheckCircle2, XCircle, Download } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
type ImportRowResult = {
  row: number
  success: boolean
  name?: string
  errors?: string[]
}

type ImportResult = {
  imported: number
  failed: number
  results: ImportRowResult[]
}

type RosterImportDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImportComplete: () => void
}

const TEMPLATE_HEADERS = [
  'name',
  'email',
  'role',
  'expertiseDescription',
  'expertiseDomains',
  'preferredChannel',
  'slackUsername',
  'teamsUsername',
  'phone',
]

const TEMPLATE_EXAMPLE = [
  'Jane Smith',
  'jane@example.com',
  'Senior Backend Engineer',
  'Deep expertise in distributed systems and API design',
  'backend,database,infrastructure',
  'slack',
  '@janesmith',
  'jane.smith',
  '+1-555-000-0000',
]

function downloadTemplate() {
  const rows = [TEMPLATE_HEADERS, TEMPLATE_EXAMPLE]
  const csv = rows.map((r) => r.join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'sme-roster-template.csv'
  a.click()
  URL.revokeObjectURL(url)
}

export function RosterImportDialog({
  open,
  onOpenChange,
  onImportComplete,
}: RosterImportDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [isImporting, setIsImporting] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setSelectedFile(file)
      setResult(null)
      setError(null)
    }
  }

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (file) {
      setSelectedFile(file)
      setResult(null)
      setError(null)
    }
  }

  const handleImport = async () => {
    if (!selectedFile) return

    setIsImporting(true)
    setError(null)

    const formData = new FormData()
    formData.append('file', selectedFile)

    try {
      const res = await fetch('/api/sme/roster/import', {
        method: 'POST',
        body: formData,
      })

      const json = await res.json()

      if (!res.ok) {
        setError(json.error ?? 'Import failed')
        setIsImporting(false)
        return
      }

      const importResult = json as ImportResult
      setResult(importResult)
      if (importResult.imported > 0) {
        onImportComplete()
      }
    } catch {
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setIsImporting(false)
    }
  }

  const handleClose = () => {
    setSelectedFile(null)
    setResult(null)
    setError(null)
    onOpenChange(false)
  }

  const isDone = result !== null

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Import SME Roster from Spreadsheet</DialogTitle>
          <DialogDescription>
            Upload an .xls, .xlsx, or .csv file to bulk-add experts to the roster.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Template download */}
          {!isDone && (
            <div className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2">
              <p className="text-xs text-muted-foreground">
                Need a template? Download the example spreadsheet.
              </p>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1.5 text-xs"
                onClick={downloadTemplate}
              >
                <Download className="h-3 w-3" />
                Template
              </Button>
            </div>
          )}

          {/* File picker */}
          {!isDone && (
            <div
              className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-md border-2 border-dashed p-8 transition-colors hover:border-primary/50"
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xls,.xlsx,.csv"
                className="hidden"
                onChange={handleFileChange}
              />
              {selectedFile ? (
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-6 w-6 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">{selectedFile.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(selectedFile.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <Upload className="h-8 w-8 text-muted-foreground" />
                  <div className="text-center">
                    <p className="text-sm">Click or drag a spreadsheet here</p>
                    <p className="text-xs text-muted-foreground">.xls, .xlsx, or .csv</p>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Error */}
          {error && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          {/* Results */}
          {result && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Badge variant="secondary" className="gap-1">
                  <CheckCircle2 className="h-3 w-3 text-green-600" />
                  {result.imported} imported
                </Badge>
                {result.failed > 0 && (
                  <Badge variant="secondary" className="gap-1">
                    <XCircle className="h-3 w-3 text-destructive" />
                    {result.failed} failed
                  </Badge>
                )}
              </div>

              {result.failed > 0 && (
                <ScrollArea className="max-h-52 rounded-md border p-3">
                  <div className="space-y-2">
                    {result.results
                      .filter((r) => !r.success)
                      .map((r) => (
                        <div key={r.row} className="text-xs">
                          <span className="font-medium text-destructive">
                            Row {r.row}{r.name ? ` (${r.name})` : ''}:
                          </span>
                          <ul className="ml-3 mt-0.5 list-disc space-y-0.5 text-muted-foreground">
                            {r.errors?.map((err, i) => (
                              <li key={i}>{err}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                  </div>
                </ScrollArea>
              )}
            </div>
          )}

          {/* Column reference */}
          {!isDone && (
            <div className="rounded-md border p-3">
              <p className="mb-2 text-xs font-medium text-muted-foreground">Expected columns</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                <span><span className="font-mono text-primary">name</span> <span className="text-muted-foreground">required</span></span>
                <span><span className="font-mono text-primary">email</span> <span className="text-muted-foreground">required</span></span>
                <span><span className="font-mono text-primary">role</span> <span className="text-muted-foreground">required</span></span>
                <span><span className="font-mono text-primary">expertiseDescription</span> <span className="text-muted-foreground">required</span></span>
                <span className="col-span-2"><span className="font-mono text-primary">expertiseDomains</span> <span className="text-muted-foreground">required, comma-separated (backend, frontend, database, infrastructure, security, business-logic, product, compliance, devops, other)</span></span>
                <span><span className="font-mono text-primary">preferredChannel</span> <span className="text-muted-foreground">required (email / slack / teams / voice)</span></span>
                <span><span className="font-mono text-primary">slackUsername</span> <span className="text-muted-foreground">optional</span></span>
                <span><span className="font-mono text-primary">teamsUsername</span> <span className="text-muted-foreground">optional</span></span>
                <span><span className="font-mono text-primary">phone</span> <span className="text-muted-foreground">optional</span></span>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            {isDone ? 'Close' : 'Cancel'}
          </Button>
          {!isDone && (
            <Button
              onClick={handleImport}
              disabled={!selectedFile || isImporting}
              className="gap-2"
            >
              {isImporting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Import
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
