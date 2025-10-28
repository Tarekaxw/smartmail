import { google } from 'googleapis'
import { MailProvider, MessageMeta, MailProviderCapabilities } from '@smartmail/core'

interface GmailCredentials {
  accessToken: string
  refreshToken: string
  clientId: string
  clientSecret: string
}

export class GmailProvider implements MailProvider {
  private gmail: any
  private credentials: GmailCredentials

  capabilities: MailProviderCapabilities = {
    labels: true,
    folders: false,
    push: true
  }

  constructor(credentials: GmailCredentials) {
    this.credentials = credentials
    
    const auth = new google.auth.OAuth2(
      credentials.clientId,
      credentials.clientSecret,
      process.env.GOOGLE_REDIRECT_URI
    )
    
    auth.setCredentials({
      access_token: credentials.accessToken,
      refresh_token: credentials.refreshToken
    })
    
    this.gmail = google.gmail({ version: 'v1', auth })
  }

  async getRecentMessages(sinceCursor?: string | Date): Promise<MessageMeta[]> {
    try {
      const query = sinceCursor 
        ? `after:${Math.floor(new Date(sinceCursor).getTime() / 1000)}`
        : 'is:unread'
      
      const response = await this.gmail.users.messages.list({
        userId: 'me',
        q: query,
        maxResults: 50
      })
      
      const messages = response.data.messages || []
      const messageDetails = await Promise.all(
        messages.map(async (msg: any) => {
          const detail = await this.gmail.users.messages.get({
            userId: 'me',
            id: msg.id,
            format: 'metadata',
            metadataHeaders: ['From', 'Subject', 'Date']
          })
          
          const headers = detail.data.payload.headers
          const from = headers.find((h: any) => h.name === 'From')?.value || ''
          const subject = headers.find((h: any) => h.name === 'Subject')?.value || ''
          const date = headers.find((h: any) => h.name === 'Date')?.value || ''
          
          return {
            id: msg.id,
            threadId: msg.threadId,
            from,
            subject,
            snippet: detail.data.snippet,
            receivedAt: new Date(date)
          }
        })
      )
      
      return messageDetails
    } catch (error) {
      console.error('Error fetching Gmail messages:', error)
      throw error
    }
  }

  async getMessageBody(id: string): Promise<string> {
    try {
      const response = await this.gmail.users.messages.get({
        userId: 'me',
        id,
        format: 'full'
      })
      
      const payload = response.data.payload
      let body = ''
      
      if (payload.body?.data) {
        body = Buffer.from(payload.body.data, 'base64').toString('utf-8')
      } else if (payload.parts) {
        for (const part of payload.parts) {
          if (part.mimeType === 'text/plain' && part.body?.data) {
            body = Buffer.from(part.body.data, 'base64').toString('utf-8')
            break
          }
        }
      }
      
      return body
    } catch (error) {
      console.error('Error fetching Gmail message body:', error)
      throw error
    }
  }

  async applyLabelOrFolder(id: string, label: string): Promise<void> {
    try {
      // Gmail uses labels, not folders
      await this.gmail.users.messages.modify({
        userId: 'me',
        id,
        requestBody: {
          addLabelIds: [label]
        }
      })
    } catch (error) {
      console.error('Error applying Gmail label:', error)
      throw error
    }
  }

  async createDraft(originalId: string, replyText: string): Promise<{ id: string }> {
    try {
      // Get original message for reply
      const originalMessage = await this.gmail.users.messages.get({
        userId: 'me',
        id: originalId,
        format: 'metadata',
        metadataHeaders: ['From', 'Subject', 'Message-ID']
      })
      
      const headers = originalMessage.data.payload.headers
      const from = headers.find((h: any) => h.name === 'From')?.value || ''
      const subject = headers.find((h: any) => h.name === 'Subject')?.value || ''
      const messageId = headers.find((h: any) => h.name === 'Message-ID')?.value || ''
      
      // Create reply subject
      const replySubject = subject.startsWith('Re: ') ? subject : `Re: ${subject}`
      
      // Create email content
      const emailContent = [
        `To: ${from}`,
        `Subject: ${replySubject}`,
        `In-Reply-To: ${messageId}`,
        `References: ${messageId}`,
        '',
        replyText
      ].join('\n')
      
      const encodedEmail = Buffer.from(emailContent).toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '')
      
      const response = await this.gmail.users.drafts.create({
        userId: 'me',
        requestBody: {
          message: {
            raw: encodedEmail
          }
        }
      })
      
      return { id: response.data.id }
    } catch (error) {
      console.error('Error creating Gmail draft:', error)
      throw error
    }
  }
}

