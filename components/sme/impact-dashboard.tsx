'use client'

import { useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { AlertTriangle } from 'lucide-react'
import type { ReputationScore, ClarificationQuestion, ClarificationAnswer, SME } from '@/lib/types'

type ImpactDashboardProps = {
  roster: SME[]
  reputationScores: ReputationScore[]
  questions: ClarificationQuestion[]
  answers: ClarificationAnswer[]
}

type BusFactorEntry = {
  moduleId: string
  uniqueSMEs: number
  smeNames: string[]
  risk: 'high' | 'medium' | 'low'
}

export function ImpactDashboard({
  roster,
  reputationScores,
  questions,
  answers,
}: ImpactDashboardProps) {
  const smeMap = useMemo(() => new Map(roster.map((s) => [s.id, s])), [roster])

  // Leaderboard sorted by reputation
  const leaderboard = useMemo(() => {
    return [...reputationScores].sort((a, b) => b.totalScore - a.totalScore)
  }, [reputationScores])

  // Bar chart data
  const chartData = useMemo(() => {
    return leaderboard.map((s) => ({
      name: smeMap.get(s.smeId)?.name || s.smeId,
      score: Math.round(s.totalScore),
    }))
  }, [leaderboard, smeMap])

  // Bus Factor analysis
  const busFactorData = useMemo(() => {
    const moduleMap = new Map<string, Set<string>>()

    for (const a of answers) {
      const q = questions.find((q) => q.id === a.questionId)
      if (q) {
        const existing = moduleMap.get(q.sourceModuleId) || new Set()
        existing.add(a.smeId)
        moduleMap.set(q.sourceModuleId, existing)
      }
    }

    const entries: BusFactorEntry[] = []
    for (const [moduleId, smeIds] of moduleMap) {
      const smeNames = Array.from(smeIds)
        .map((id) => smeMap.get(id)?.name || id)
      entries.push({
        moduleId,
        uniqueSMEs: smeIds.size,
        smeNames,
        risk: smeIds.size === 1 ? 'high' : smeIds.size === 2 ? 'medium' : 'low',
      })
    }

    return entries.sort((a, b) => a.uniqueSMEs - b.uniqueSMEs)
  }, [answers, questions, smeMap])

  if (reputationScores.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        <p className="text-sm">No data yet. Reputation scores will appear after SMEs answer questions.</p>
      </div>
    )
  }

  return (
    <ScrollArea className="h-[calc(100vh-240px)]">
      <div className="space-y-4 p-1">
        {/* Leaderboard */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Reputation Leaderboard</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {leaderboard.map((score, i) => {
                const sme = smeMap.get(score.smeId)
                return (
                  <div
                    key={score.smeId}
                    className="flex items-center justify-between rounded-md border p-2"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-muted-foreground w-6">
                        #{i + 1}
                      </span>
                      <div>
                        <p className="text-sm font-medium">{sme?.name || score.smeId}</p>
                        <p className="text-xs text-muted-foreground">{sme?.role}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-xs">
                        {score.contributions} answers
                      </Badge>
                      <Badge
                        className={`text-xs ${score.totalScore >= 70 ? 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300' : score.totalScore >= 40 ? 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'bg-muted text-muted-foreground'}`}
                      >
                        {Math.round(score.totalScore)} pts
                      </Badge>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>

        {/* Comparison Chart */}
        {chartData.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">Reputation Comparison</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="score" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        )}

        {/* Bus Factor */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              Bus Factor Risk
              <Badge variant="outline" className="text-xs">
                {busFactorData.filter((b) => b.risk === 'high').length} at risk
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {busFactorData.length === 0 ? (
              <p className="text-sm text-muted-foreground">No module data yet.</p>
            ) : (
              <div className="space-y-2">
                {busFactorData.map((entry) => (
                  <div
                    key={entry.moduleId}
                    className="flex items-center justify-between rounded-md border p-2"
                  >
                    <div className="flex items-center gap-2">
                      {entry.risk === 'high' && (
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                      )}
                      <div>
                        <p className="text-sm font-medium">{entry.moduleId}</p>
                        <p className="text-xs text-muted-foreground">
                          {entry.smeNames.join(', ')}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className={`text-xs ${
                        entry.risk === 'high'
                          ? 'text-red-600 border-red-300'
                          : entry.risk === 'medium'
                            ? 'text-amber-600 border-amber-300'
                            : 'text-green-600 border-green-300'
                      }`}
                    >
                      {entry.uniqueSMEs} {entry.uniqueSMEs === 1 ? 'expert' : 'experts'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </ScrollArea>
  )
}
