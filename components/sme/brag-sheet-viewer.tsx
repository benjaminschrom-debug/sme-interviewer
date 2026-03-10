'use client'

import { useState, useCallback } from 'react'
import { Download, Loader2, FileText } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ScrollArea } from '@/components/ui/scroll-area'
import type { SME, BragSheetData } from '@/lib/types'

type BragSheetViewerProps = {
  roster: SME[]
  onFetchBragSheet: (smeId: string, from: string, to: string) => Promise<BragSheetData | null>
}

function getPeriodDates(period: string): { from: string; to: string } {
  const now = new Date()
  const to = now.toISOString().split('T')[0]

  switch (period) {
    case 'month': {
      const from = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())
      return { from: from.toISOString().split('T')[0], to }
    }
    case 'quarter': {
      const from = new Date(now.getFullYear(), now.getMonth() - 3, now.getDate())
      return { from: from.toISOString().split('T')[0], to }
    }
    case 'year': {
      const from = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate())
      return { from: from.toISOString().split('T')[0], to }
    }
    default:
      return { from: to, to }
  }
}

export function BragSheetViewer({ roster, onFetchBragSheet }: BragSheetViewerProps) {
  const [selectedSmeId, setSelectedSmeId] = useState<string>('')
  const [period, setPeriod] = useState('quarter')
  const [data, setData] = useState<BragSheetData | null>(null)
  const [loading, setLoading] = useState(false)

  const handleGenerate = useCallback(async () => {
    if (!selectedSmeId) return
    setLoading(true)
    const { from, to } = getPeriodDates(period)
    const result = await onFetchBragSheet(selectedSmeId, from, to)
    setData(result)
    setLoading(false)
  }, [selectedSmeId, period, onFetchBragSheet])

  const handleDownloadMarkdown = useCallback(async () => {
    if (!data) return
    const { from, to } = getPeriodDates(period)
    const res = await fetch(`/api/sme/brag-sheet/${data.smeId}?from=${from}&to=${to}&format=markdown`)
    const md = await res.text()
    const blob = new Blob([md], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `brag-sheet-${data.smeId}.md`
    a.click()
    URL.revokeObjectURL(url)
  }, [data, period])

  const qualityChartData = data
    ? [
        { name: 'Very Detailed', count: data.metrics.veryDetailedCount, fill: '#22c55e' },
        { name: 'Detailed', count: data.metrics.detailedCount, fill: '#3b82f6' },
        { name: 'Needs Clarification', count: data.metrics.needsClarificationCount, fill: '#f97316' },
      ]
    : []

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex items-center gap-3">
        <Select value={selectedSmeId} onValueChange={setSelectedSmeId}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="Select expert..." />
          </SelectTrigger>
          <SelectContent>
            {roster.map((sme) => (
              <SelectItem key={sme.id} value={sme.id}>
                {sme.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={period} onValueChange={setPeriod}>
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="month">Last Month</SelectItem>
            <SelectItem value="quarter">Last Quarter</SelectItem>
            <SelectItem value="year">Last Year</SelectItem>
          </SelectContent>
        </Select>

        <Button onClick={handleGenerate} disabled={!selectedSmeId || loading}>
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <FileText className="h-4 w-4 mr-2" />
          )}
          Generate
        </Button>

        {data && (
          <Button variant="outline" onClick={handleDownloadMarkdown}>
            <Download className="h-4 w-4 mr-2" />
            Download MD
          </Button>
        )}
      </div>

      {/* Results */}
      {data && (
        <ScrollArea className="h-[calc(100vh-280px)]">
          <div className="space-y-4">
            {/* Header */}
            <div>
              <h3 className="text-lg font-semibold">{data.smeName}</h3>
              <p className="text-sm text-muted-foreground">
                {data.smeRole} &middot; {data.period.from} to {data.period.to}
              </p>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Card>
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold">{data.metrics.questionsAnswered}</p>
                  <p className="text-xs text-muted-foreground">Answers</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold">~{data.metrics.estimatedHoursSaved}h</p>
                  <p className="text-xs text-muted-foreground">Hours Saved</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold">{data.metrics.uniqueModulesHelped}</p>
                  <p className="text-xs text-muted-foreground">Modules</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-3 text-center">
                  <p className="text-2xl font-bold">{data.metrics.helpfulVotes}</p>
                  <p className="text-xs text-muted-foreground">Helpful Votes</p>
                </CardContent>
              </Card>
            </div>

            {/* Quality Chart */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Quality Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={qualityChartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Impact Summary */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Impact Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{data.impactSummary}</p>
              </CardContent>
            </Card>

            {/* Top Answers */}
            {data.topAnswers.length > 0 && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm">Top Answers</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {data.topAnswers.map((answer, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <Badge variant="outline" className="text-xs shrink-0">
                          {answer.module}
                        </Badge>
                        <span className="flex-1">{answer.questionText}</span>
                        <Badge
                          variant="secondary"
                          className={`text-xs shrink-0 ${answer.quality === 'very-detailed' ? 'text-green-600' : 'text-blue-600'}`}
                        >
                          {answer.quality}
                        </Badge>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </div>
        </ScrollArea>
      )}

      {!data && !loading && (
        <div className="flex h-48 items-center justify-center text-muted-foreground">
          <p className="text-sm">Select an expert and generate their performance report.</p>
        </div>
      )}
    </div>
  )
}
