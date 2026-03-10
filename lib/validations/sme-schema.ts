import { z } from 'zod'

export const expertiseDomainValues = [
  'backend',
  'frontend',
  'database',
  'infrastructure',
  'security',
  'business-logic',
  'product',
  'compliance',
  'devops',
  'other',
] as const

export const contactChannelValues = ['email', 'slack', 'teams', 'voice'] as const

export const smeFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  slackUsername: z.string().optional(),
  teamsUsername: z.string().optional(),
  phone: z.string().optional(),
  role: z.string().min(2, 'Role is required'),
  expertiseDescription: z
    .string()
    .min(10, 'Please describe their expertise in at least 10 characters'),
  expertiseDomains: z
    .array(z.enum(expertiseDomainValues))
    .min(1, 'Select at least one expertise domain'),
  preferredChannel: z.enum(contactChannelValues),
})

export type SMEFormValues = z.infer<typeof smeFormSchema>

export const expertiseDomainLabels: Record<
  (typeof expertiseDomainValues)[number],
  string
> = {
  backend: 'Backend',
  frontend: 'Frontend',
  database: 'Database',
  infrastructure: 'Infrastructure',
  security: 'Security',
  'business-logic': 'Business Logic',
  product: 'Product',
  compliance: 'Compliance',
  devops: 'DevOps',
  other: 'Other',
}

export const contactChannelLabels: Record<
  (typeof contactChannelValues)[number],
  string
> = {
  email: 'Email',
  slack: 'Slack',
  teams: 'Teams',
  voice: 'Voice',
}
