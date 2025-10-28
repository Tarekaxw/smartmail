import { z } from 'zod'

// Email classification taxonomy
export const EMAIL_LABELS = [
  'Rechnung',
  'Bewerbung', 
  'Newsletter',
  'Support',
  'Privat',
  'Spam',
  'Sonstiges',
  'Unklar'
] as const

export type EmailLabel = typeof EMAIL_LABELS[number]

// AI Classification result
export const ClassificationResultSchema = z.object({
  label: z.enum(EMAIL_LABELS),
  confidence: z.number().min(0).max(1)
})

export type ClassificationResult = z.infer<typeof ClassificationResultSchema>

// Mail provider capabilities
export interface MailProviderCapabilities {
  labels: boolean
  folders: boolean
  push: boolean
}

// Message metadata
export interface MessageMeta {
  id: string
  threadId?: string
  from: string
  subject: string
  snippet?: string
  receivedAt: Date
  body?: string
}

// Mail provider interface
export interface MailProvider {
  getRecentMessages(sinceCursor?: string | Date): Promise<MessageMeta[]>
  getMessageBody(id: string): Promise<string>
  applyLabelOrFolder(id: string, label: string): Promise<void>
  createDraft(originalId: string, replyText: string): Promise<{ id: string }>
  capabilities: MailProviderCapabilities
}

// IMAP/SMTP configuration
export interface ImapSmtpConfig {
  imapHost: string
  imapPort: number
  imapSecure: boolean
  smtpHost: string
  smtpPort: number
  smtpSecure: boolean
  lastSeenUid?: number
}

// OAuth configuration
export interface OAuthConfig {
  clientId: string
  clientSecret: string
  redirectUri: string
  scopes: string[]
}

// Provider presets
export const PROVIDER_PRESETS = {
  iCloud: {
    imapHost: 'imap.mail.me.com',
    imapPort: 993,
    imapSecure: true,
    smtpHost: 'smtp.mail.me.com',
    smtpPort: 587,
    smtpSecure: false
  },
  hostpoint: {
    imapHost: 'imap.mail.hostpoint.ch',
    imapPort: 993,
    imapSecure: true,
    smtpHost: 'asmtp.mail.hostpoint.ch',
    smtpPort: 465,
    smtpSecure: true
  }
} as const

// Draft generation rules
export const DRAFT_ELIGIBLE_LABELS: EmailLabel[] = ['Support', 'Bewerbung', 'Privat']

// AI model configuration
export const AI_CONFIG = {
  classifier: {
    model: 'gpt-4o-mini',
    temperature: 0.1,
    responseFormat: { type: 'json_object' as const }
  },
  draftWriter: {
    model: 'gpt-4.1',
    temperature: 0.3
  }
} as const

