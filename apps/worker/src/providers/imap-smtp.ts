import { ImapFlow } from 'imapflow'
import * as nodemailer from 'nodemailer'
import { MailProvider, MessageMeta, MailProviderCapabilities, ImapSmtpConfig } from '@smartmail/core'

interface ImapSmtpCredentials {
  username: string
  password: string
  config: ImapSmtpConfig
}

export class ImapSmtpProvider implements MailProvider {
  private imapClient: ImapFlow
  private smtpTransporter: nodemailer.Transporter
  private credentials: ImapSmtpCredentials

  capabilities: MailProviderCapabilities = {
    labels: false,
    folders: true,
    push: false
  }

  constructor(credentials: ImapSmtpCredentials) {
    this.credentials = credentials
    
    // Initialize IMAP client
    this.imapClient = new ImapFlow({
      host: credentials.config.imapHost,
      port: credentials.config.imapPort,
      secure: credentials.config.imapSecure,
      auth: {
        user: credentials.username,
        pass: credentials.password
      }
    })
    
    // Initialize SMTP transporter
    this.smtpTransporter = nodemailer.createTransporter({
      host: credentials.config.smtpHost,
      port: credentials.config.smtpPort,
      secure: credentials.config.smtpSecure,
      auth: {
        user: credentials.username,
        pass: credentials.password
      }
    })
  }

  async getRecentMessages(sinceCursor?: string | Date): Promise<MessageMeta[]> {
    try {
      await this.imapClient.connect()
      
      const mailbox = await this.imapClient.getMailboxLock('INBOX')
      
      const searchQuery = sinceCursor 
        ? { since: new Date(sinceCursor) }
        : { unseen: true }
      
      const messages = []
      for await (const message of this.imapClient.search(searchQuery, { uid: true })) {
        const envelope = await this.imapClient.getEnvelope(message.uid)
        const flags = await this.imapClient.getFlags(message.uid)
        
        messages.push({
          id: message.uid.toString(),
          threadId: envelope.messageId,
          from: envelope.from?.[0]?.address || '',
          subject: envelope.subject || '',
          snippet: envelope.subject || '', // IMAP doesn't provide snippets
          receivedAt: envelope.date || new Date()
        })
      }
      
      await mailbox.release()
      await this.imapClient.close()
      
      return messages
    } catch (error) {
      console.error('Error fetching IMAP messages:', error)
      throw error
    }
  }

  async getMessageBody(id: string): Promise<string> {
    try {
      await this.imapClient.connect()
      
      const mailbox = await this.imapClient.getMailboxLock('INBOX')
      
      const message = await this.imapClient.downloadOne(parseInt(id), { uid: true })
      let body = ''
      
      if (message?.body) {
        body = message.body.toString('utf-8')
      }
      
      await mailbox.release()
      await this.imapClient.close()
      
      return body
    } catch (error) {
      console.error('Error fetching IMAP message body:', error)
      throw error
    }
  }

  async applyLabelOrFolder(id: string, label: string): Promise<void> {
    try {
      await this.imapClient.connect()
      
      const mailbox = await this.imapClient.getMailboxLock('INBOX')
      
      // Create folder if it doesn't exist
      const folderName = `INBOX.${label}`
      try {
        await this.imapClient.mailboxCreate(folderName)
      } catch (error) {
        // Folder might already exist, ignore error
      }
      
      // Move message to folder
      await this.imapClient.messageMove(parseInt(id), folderName, { uid: true })
      
      await mailbox.release()
      await this.imapClient.close()
    } catch (error) {
      console.error('Error applying IMAP folder:', error)
      throw error
    }
  }

  async createDraft(originalId: string, replyText: string): Promise<{ id: string }> {
    try {
      // Get original message for reply
      await this.imapClient.connect()
      
      const mailbox = await this.imapClient.getMailboxLock('INBOX')
      
      const message = await this.imapClient.downloadOne(parseInt(originalId), { uid: true })
      const envelope = await this.imapClient.getEnvelope(parseInt(originalId))
      
      await mailbox.release()
      await this.imapClient.close()
      
      const from = envelope.from?.[0]?.address || ''
      const subject = envelope.subject || ''
      const messageId = envelope.messageId || ''
      
      // Create reply subject
      const replySubject = subject.startsWith('Re: ') ? subject : `Re: ${subject}`
      
      // Create draft content
      const draftContent = [
        `To: ${from}`,
        `Subject: ${replySubject}`,
        `In-Reply-To: ${messageId}`,
        `References: ${messageId}`,
        '',
        replyText
      ].join('\n')
      
      // For IMAP, we'll create a draft in the Drafts folder
      // This is a simplified implementation
      const draftId = `draft_${Date.now()}`
      
      // In a real implementation, you would:
      // 1. Create a draft message in the Drafts folder
      // 2. Return the actual draft ID
      
      return { id: draftId }
    } catch (error) {
      console.error('Error creating IMAP draft:', error)
      throw error
    }
  }
}

