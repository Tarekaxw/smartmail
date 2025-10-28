import { Client } from '@microsoft/microsoft-graph-client'
import { MailProvider, MessageMeta, MailProviderCapabilities } from '@smartmail/core'

interface OutlookCredentials {
  accessToken: string
  refreshToken: string
  clientId: string
  clientSecret: string
  tenantId: string
}

export class OutlookProvider implements MailProvider {
  private graphClient: Client
  private credentials: OutlookCredentials

  capabilities: MailProviderCapabilities = {
    labels: false,
    folders: false,
    push: true
  }

  constructor(credentials: OutlookCredentials) {
    this.credentials = credentials
    
    this.graphClient = Client.init({
      authProvider: {
        getAccessToken: async () => {
          return credentials.accessToken
        }
      }
    })
  }

  async getRecentMessages(sinceCursor?: string | Date): Promise<MessageMeta[]> {
    try {
      const filter = sinceCursor 
        ? `receivedDateTime ge ${new Date(sinceCursor).toISOString()}`
        : 'isRead eq false'
      
      const response = await this.graphClient
        .api('/me/messages')
        .filter(filter)
        .select('id,subject,from,receivedDateTime,bodyPreview')
        .top(50)
        .get()
      
      const messages = response.value || []
      
      return messages.map((msg: any) => ({
        id: msg.id,
        threadId: msg.conversationId,
        from: msg.from?.emailAddress?.address || '',
        subject: msg.subject || '',
        snippet: msg.bodyPreview,
        receivedAt: new Date(msg.receivedDateTime)
      }))
    } catch (error) {
      console.error('Error fetching Outlook messages:', error)
      throw error
    }
  }

  async getMessageBody(id: string): Promise<string> {
    try {
      const response = await this.graphClient
        .api(`/me/messages/${id}`)
        .select('body')
        .get()
      
      return response.body?.content || ''
    } catch (error) {
      console.error('Error fetching Outlook message body:', error)
      throw error
    }
  }

  async applyLabelOrFolder(id: string, label: string): Promise<void> {
    try {
      // Outlook uses categories, not labels
      await this.graphClient
        .api(`/me/messages/${id}`)
        .patch({
          categories: [label]
        })
    } catch (error) {
      console.error('Error applying Outlook category:', error)
      throw error
    }
  }

  async createDraft(originalId: string, replyText: string): Promise<{ id: string }> {
    try {
      // Get original message for reply
      const originalMessage = await this.graphClient
        .api(`/me/messages/${originalId}`)
        .select('from,subject,internetMessageId')
        .get()
      
      const from = originalMessage.from?.emailAddress?.address || ''
      const subject = originalMessage.subject || ''
      const messageId = originalMessage.internetMessageId || ''
      
      // Create reply subject
      const replySubject = subject.startsWith('Re: ') ? subject : `Re: ${subject}`
      
      // Create draft
      const draft = await this.graphClient
        .api('/me/messages')
        .post({
          subject: replySubject,
          body: {
            contentType: 'Text',
            content: replyText
          },
          toRecipients: [
            {
              emailAddress: {
                address: from
              }
            }
          ],
          internetMessageHeaders: [
            {
              name: 'In-Reply-To',
              value: messageId
            },
            {
              name: 'References',
              value: messageId
            }
          ]
        })
      
      return { id: draft.id }
    } catch (error) {
      console.error('Error creating Outlook draft:', error)
      throw error
    }
  }
}

