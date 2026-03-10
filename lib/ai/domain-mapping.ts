import type { ExpertiseDomain } from '@/lib/types'

export const MODULE_DOMAIN_MAP: Record<string, ExpertiseDomain[]> = {
  auth: ['security', 'backend', 'compliance'],
  dashboard: ['frontend', 'product'],
  reports: ['frontend', 'business-logic', 'database'],
  api: ['backend', 'infrastructure'],
  database: ['database', 'backend'],
  jobs: ['backend', 'infrastructure', 'devops'],
  deployment: ['devops', 'infrastructure'],
  monitoring: ['devops', 'infrastructure'],
  frontend: ['frontend'],
  backend: ['backend'],
  infra: ['infrastructure', 'devops'],
}

export function getDomainsForModule(moduleId: string): ExpertiseDomain[] {
  return MODULE_DOMAIN_MAP[moduleId] || ['other']
}
