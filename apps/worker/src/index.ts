import { Worker } from 'bullmq'
import { prisma } from '@smartmail/db'
import { classifyEmail, generateDraft, DRAFT_ELIGIBLE_LABELS } from '@smartmail/core'
import { GmailProvider } from './providers/gmail'
import { OutlookProvider } from './providers/outlook'
import { ImapSmtpProvider } from './providers/imap-smtp'
import { decrypt } from '@smartmail/core'

const connection = {
  host: process.env.REDIS_URL || 'localhost',
  port: 6379,
}

// Queue definitions
const queues = {
  inboundNewMessage: 'inbound:new-message',
  ingestionPollProvider: 'ingestion:poll-provider',
  maintenanceRefreshTokens: 'maintenance:refresh-tokens'
}

// Process new message
const processNewMessage = new Worker(
  queues.inboundNewMessage,
  async (job) => {
    const { messageId, userId, provider } = job.data
    
    console.log(`Processing message ${messageId} for user ${userId}`)
    
    try {
      // Get message from database
      const message = await prisma.messageIndex.findUnique({
        where: { id: messageId }
      })
      
      if (!message) {
        throw new Error(`Message ${messageId} not found`)
      }
      
      // Get user's connected account
      const account = await prisma.connectedAccount.findFirst({
        where: {
          userId: message.userId,
          provider: message.provider,
          isActive: true
        }
      })
      
      if (!account) {
        throw new Error(`No active account found for provider ${message.provider}`)
      }
      
      // Initialize provider
      let mailProvider
      switch (provider) {
        case 'GMAIL':
          const gmailCredentials = JSON.parse(decrypt(account.secretEnc, process.env.ENCRYPTION_KEY!))
          mailProvider = new GmailProvider(gmailCredentials)
          break
        case 'OUTLOOK':
          const outlookCredentials = JSON.parse(decrypt(account.secretEnc, process.env.ENCRYPTION_KEY!))
          mailProvider = new OutlookProvider(outlookCredentials)
          break
        case 'IMAP':
          const imapCredentials = JSON.parse(decrypt(account.secretEnc, process.env.ENCRYPTION_KEY!))
          mailProvider = new ImapSmtpProvider(imapCredentials)
          break
        default:
          throw new Error(`Unsupported provider: ${provider}`)
      }
      
      // Get full message body
      const messageBody = await mailProvider.getMessageBody(message.providerMessageId)
      
      // Classify email
      const classification = await classifyEmail(
        message.from,
        message.subject,
        messageBody
      )
      
      // Update message with classification
      await prisma.messageIndex.update({
        where: { id: messageId },
        data: {
          labels: [classification.label],
          confidence: classification.confidence,
          isProcessed: true
        }
      })
      
      // Create draft if eligible
      if (DRAFT_ELIGIBLE_LABELS.includes(classification.label as any)) {
        const draftText = await generateDraft(
          message.from,
          message.subject,
          messageBody,
          classification.label
        )
        
        // Create draft via provider
        const draft = await mailProvider.createDraft(message.providerMessageId, draftText)
        
        // Update message with draft info
        await prisma.messageIndex.update({
          where: { id: messageId },
          data: {
            draftCreated: true,
            draftId: draft.id
          }
        })
      }
      
      console.log(`Successfully processed message ${messageId}`)
      
    } catch (error) {
      console.error(`Error processing message ${messageId}:`, error)
      throw error
    }
  },
  { connection }
)

// Process provider polling
const processProviderPolling = new Worker(
  queues.ingestionPollProvider,
  async (job) => {
    const { userId, provider, accountId } = job.data
    
    console.log(`Polling ${provider} for user ${userId}`)
    
    try {
      // Get account
      const account = await prisma.connectedAccount.findUnique({
        where: { id: accountId }
      })
      
      if (!account || !account.isActive) {
        throw new Error(`Account ${accountId} not found or inactive`)
      }
      
      // Initialize provider
      let mailProvider
      switch (provider) {
        case 'GMAIL':
          const gmailCredentials = JSON.parse(decrypt(account.secretEnc, process.env.ENCRYPTION_KEY!))
          mailProvider = new GmailProvider(gmailCredentials)
          break
        case 'OUTLOOK':
          const outlookCredentials = JSON.parse(decrypt(account.secretEnc, process.env.ENCRYPTION_KEY!))
          mailProvider = new OutlookProvider(outlookCredentials)
          break
        case 'IMAP':
          const imapCredentials = JSON.parse(decrypt(account.secretEnc, process.env.ENCRYPTION_KEY!))
          mailProvider = new ImapSmtpProvider(imapCredentials)
          break
        default:
          throw new Error(`Unsupported provider: ${provider}`)
      }
      
      // Get recent messages
      const lastSeenUid = account.metaJson?.lastSeenUid || 0
      const messages = await mailProvider.getRecentMessages(lastSeenUid)
      
      // Process each new message
      for (const message of messages) {
        // Check if message already exists
        const existingMessage = await prisma.messageIndex.findFirst({
          where: {
            userId: account.userId,
            provider: account.provider,
            providerMessageId: message.id
          }
        })
        
        if (existingMessage) continue
        
        // Create message index
        const messageIndex = await prisma.messageIndex.create({
          data: {
            userId: account.userId,
            provider: account.provider,
            providerMessageId: message.id,
            threadId: message.threadId,
            from: message.from,
            subject: message.subject,
            snippet: message.snippet,
            receivedAt: message.receivedAt,
            labels: []
          }
        })
        
        // Queue for processing
        await processNewMessage.add('process-message', {
          messageId: messageIndex.id,
          userId: account.userId,
          provider: account.provider
        })
      }
      
      // Update last seen UID
      if (messages.length > 0) {
        const lastUid = Math.max(...messages.map(m => parseInt(m.id) || 0))
        await prisma.connectedAccount.update({
          where: { id: accountId },
          data: {
            metaJson: {
              ...account.metaJson,
              lastSeenUid: lastUid
            }
          }
        })
      }
      
      console.log(`Polled ${messages.length} new messages for ${provider}`)
      
    } catch (error) {
      console.error(`Error polling ${provider} for user ${userId}:`, error)
      throw error
    }
  },
  { connection }
)

// Process token refresh
const processTokenRefresh = new Worker(
  queues.maintenanceRefreshTokens,
  async (job) => {
    const { accountId } = job.data
    
    console.log(`Refreshing tokens for account ${accountId}`)
    
    try {
      // TODO: Implement token refresh logic for OAuth providers
      console.log(`Token refresh not implemented yet for account ${accountId}`)
      
    } catch (error) {
      console.error(`Error refreshing tokens for account ${accountId}:`, error)
      throw error
    }
  },
  { connection }
)

console.log('SmartMail Worker started')
console.log('Listening for jobs on queues:', Object.values(queues))

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('Shutting down workers...')
  await Promise.all([
    processNewMessage.close(),
    processProviderPolling.close(),
    processTokenRefresh.close()
  ])
  process.exit(0)
})

