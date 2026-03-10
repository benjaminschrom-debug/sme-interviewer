export type Phase = 'legacy' | 'rewrite'

export type SpecType = 'product' | 'technical'

export type Module = {
  id: string
  name: string
  children?: Module[]
}

export type Spec = {
  id: string
  moduleId: string
  type: SpecType
  content: string
  gaps?: string[]
}

export type Message = {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
}

export type TechStack = {
  frontend: string
  backend: string
  database: string
  other?: string[]
}

export type Notification = {
  id: string
  type: 'clarification' | 'concern' | 'info' | 'sme-response' | 'sme-declined' | 'question-expired'
  title: string
  message: string
  timestamp: Date
  read?: boolean
}

// --- SME Clarification Module Types ---

export type ExpertiseDomain =
  | 'backend'
  | 'frontend'
  | 'database'
  | 'infrastructure'
  | 'security'
  | 'business-logic'
  | 'product'
  | 'compliance'
  | 'devops'
  | 'other'

export type ContactChannel = 'email' | 'slack' | 'teams' | 'voice'

export type SME = {
  id: string
  name: string
  email: string
  slackUsername?: string
  teamsUsername?: string
  phone?: string
  role: string
  expertiseDescription: string
  expertiseDomains: ExpertiseDomain[]
  preferredChannel: ContactChannel
  createdAt: string
  updatedAt: string
}

export type QuestionStatus = 'pending' | 'sent' | 'declined' | 'answered' | 'expired'
export type QuestionPriority = 'low' | 'medium' | 'high'

export type ClarificationQuestion = {
  id: string
  questionText: string
  sourceSpecId: string
  sourceModuleId: string
  priority: QuestionPriority
  status: QuestionStatus
  assignedSmeId: string | null
  channelUsed: ContactChannel | null
  aiMatchReasoning?: string
  suggestedSmeId?: string
  createdAt: string
  sentAt?: string
  answeredAt?: string
}

export type AnswerQuality = 'very-detailed' | 'detailed' | 'needs-clarification'
export type AnswerSource = 'direct-input' | 'document-upload' | 'voice-interview'

export type ClarificationAnswer = {
  id: string
  questionId: string
  smeId: string
  answerText: string
  confidence?: 'certain' | 'mostly-sure' | 'unsure'
  followUpNeeded: boolean
  answeredAt: string
  channelUsed: ContactChannel
  source: AnswerSource
  quality?: AnswerQuality
  qualityReasoning?: string
  sourceDocumentId?: string
  originalProposedAnswer?: string
}

export type ChannelDeliveryResult = {
  success: boolean
  channel: ContactChannel
  messageId?: string
  error?: string
  deliveredAt?: string
}

export type VoiceInterviewSession = {
  id: string
  smeId: string
  questionIds: string[]
  status: 'scheduled' | 'in-progress' | 'completed' | 'cancelled'
  transcript?: string
  answers: ClarificationAnswer[]
  startedAt?: string
  completedAt?: string
}

export type SMEMatchScore = {
  smeId: string
  score: number
  reasoning: string
  overloaded?: boolean
  reputationScore?: number
  embeddingScore?: number
}

export type UploadedDocument = {
  id: string
  smeId: string
  fileName: string
  fileType: string
  fileSizeBytes: number
  uploadedAt: string
  questionIds: string[]
  extractedAnswers: DocumentExtractedAnswer[]
  status: 'processing' | 'processed' | 'failed'
}

export type DocumentExtractedAnswer = {
  questionId: string
  proposedAnswer: string
  relevantExcerpt: string
  confidence: number
  accepted: boolean
  finalAnswer?: string
}

export type SMEStoreData = {
  version: number
  roster: SME[]
  questions: ClarificationQuestion[]
  answers: ClarificationAnswer[]
  documents: UploadedDocument[]
  referrals: ReferralEdge[]
  interactionLogs: InteractionLog[]
}

// --- Referral Loop ---

export type ReferralEdge = {
  id: string
  fromSmeId: string
  toSmeId: string
  questionId: string
  reason?: string
  createdAt: string
}

// --- Knowledge Graph ---

export type KnowledgeGraphData = {
  nodes: KnowledgeGraphNode[]
  edges: KnowledgeGraphEdge[]
}

export type KnowledgeGraphNode = {
  id: string
  name: string
  role: string
  domains: ExpertiseDomain[]
  questionsAnswered: number
  referralsReceived: number
  referralsMade: number
  graphCentrality: number
}

export type KnowledgeGraphEdge = {
  source: string
  target: string
  weight: number
  questionIds: string[]
}

// --- Embeddings ---

export type ExpertiseEmbedding = {
  smeId: string
  text: string
  embedding: number[]
}

// --- Interactions & Reputation ---

export type InteractionLog = {
  id: string
  type: 'thank-you' | 'helpful-vote' | 'view'
  fromUserId?: string
  targetSmeId: string
  questionId?: string
  answerId?: string
  createdAt: string
}

export type ReputationScore = {
  smeId: string
  contributions: number
  helpfulVotes: number
  graphCentrality: number
  freshnessScore: number
  totalScore: number
  pendingQuestions: number
}

// --- Brag Sheet ---

export type BragSheetData = {
  smeId: string
  smeName: string
  smeRole: string
  period: { from: string; to: string }
  metrics: {
    questionsAnswered: number
    uniqueModulesHelped: number
    uniqueDomainsHelped: string[]
    averageQualityScore: number
    veryDetailedCount: number
    detailedCount: number
    needsClarificationCount: number
    estimatedHoursSaved: number
    referralsReceived: number
    helpfulVotes: number
    documentsUploaded: number
  }
  topAnswers: { questionText: string; quality: AnswerQuality; module: string }[]
  impactSummary: string
}
