import { decrypt } from '../encryption'

export interface GmailMessage {
  id: string
  threadId: string
  snippet: string
  payload: {
    headers: Array<{
      name: string
      value: string
    }>
  }
  internalDate: string
  labelIds: string[]
}

export interface GmailMessageList {
  messages: Array<{
    id: string
    threadId: string
  }>
  nextPageToken?: string
}

export class GmailService {
  private accessToken: string
  private refreshToken: string
  private clientId: string
  private clientSecret: string

  constructor(accessToken: string, refreshToken: string) {
    this.accessToken = accessToken
    this.refreshToken = refreshToken
    this.clientId = process.env.GOOGLE_CLIENT_ID!
    this.clientSecret = process.env.GOOGLE_CLIENT_SECRET!
  }

  async refreshAccessToken(): Promise<string> {
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        refresh_token: this.refreshToken,
        grant_type: 'refresh_token',
      }),
    })

    if (!response.ok) {
      throw new Error(`Failed to refresh token: ${response.statusText}`)
    }

    const tokens = await response.json() as any
    this.accessToken = tokens.access_token
    return this.accessToken
  }

  async getMessages(maxResults: number = 10, pageToken?: string): Promise<GmailMessageList> {
    const url = new URL('https://gmail.googleapis.com/gmail/v1/users/me/messages')
    url.searchParams.set('maxResults', maxResults.toString())
    if (pageToken) {
      url.searchParams.set('pageToken', pageToken)
    }

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    })

    if (response.status === 401) {
      // Token expired, refresh it
      await this.refreshAccessToken()
      return this.getMessages(maxResults, pageToken)
    }

    if (!response.ok) {
      throw new Error(`Failed to get messages: ${response.statusText}`)
    }

    return await response.json() as GmailMessageList
  }

  // Gmail History API für Deltas
  async getHistory(startHistoryId: string, maxResults: number = 100): Promise<any> {
    const url = new URL('https://gmail.googleapis.com/gmail/v1/users/me/history')
    url.searchParams.set('startHistoryId', startHistoryId)
    url.searchParams.set('maxResults', maxResults.toString())

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    })

    if (response.status === 401) {
      await this.refreshAccessToken()
      return this.getHistory(startHistoryId, maxResults)
    }

    if (!response.ok) {
      throw new Error(`Gmail History API error: ${response.statusText}`)
    }

    return response.json()
  }

  // Gmail Watch API für Push Notifications
  async watchMailbox(topicName: string, labelIds: string[] = ['INBOX']): Promise<any> {
    const response = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/watch', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        topicName,
        labelIds,
        labelFilterAction: 'include'
      })
    })

    if (response.status === 401) {
      await this.refreshAccessToken()
      return this.watchMailbox(topicName, labelIds)
    }

    if (!response.ok) {
      throw new Error(`Gmail Watch API error: ${response.statusText}`)
    }

    return response.json()
  }

  async getMessage(messageId: string): Promise<GmailMessage> {
    const response = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}`,
      {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      }
    )

    if (response.status === 401) {
      await this.refreshAccessToken()
      return this.getMessage(messageId)
    }

    if (!response.ok) {
      throw new Error(`Failed to get message: ${response.statusText}`)
    }

    return await response.json() as GmailMessage
  }

  public async getMessageHeaders(message: any): Promise<{ from: string; subject: string; date: string }> {
    const headers = message.payload?.headers || []
    const subject = headers.find((h: any) => h.name === 'Subject')?.value || 'No Subject'
    const from = headers.find((h: any) => h.name === 'From')?.value || 'Unknown'
    const date = headers.find((h: any) => h.name === 'Date')?.value || new Date().toISOString()
    return { from, subject, date }
  }

  public async getMessageBody(messageId: string): Promise<string> {
    const response = await fetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${messageId}?format=full`,
      {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
        },
      }
    )

    if (!response.ok) {
      throw new Error(`Failed to get message body: ${response.statusText}`)
    }

    const message = await response.json() as any
    return this.extractTextFromPayload(message.payload)
  }

  private extractTextFromPayload(payload: any): string {
    let text = ''
    
    // Check if this is a multipart message
    if (payload.parts) {
      for (const part of payload.parts) {
        if (part.mimeType === 'text/plain' && part.body && part.body.data) {
          try {
            const decoded = Buffer.from(part.body.data, 'base64').toString('utf-8')
            text += decoded + '\n'
          } catch (error) {
            console.error('Error decoding text/plain part:', error)
          }
        } else if (part.mimeType === 'text/html' && part.body && part.body.data) {
          try {
            const decoded = Buffer.from(part.body.data, 'base64').toString('utf-8')
            // Simple HTML to text conversion
            const textContent = decoded
              .replace(/<[^>]*>/g, '') // Remove HTML tags
              .replace(/&nbsp;/g, ' ') // Replace &nbsp; with space
              .replace(/&amp;/g, '&') // Replace &amp; with &
              .replace(/&lt;/g, '<') // Replace &lt; with <
              .replace(/&gt;/g, '>') // Replace &gt; with >
              .replace(/&quot;/g, '"') // Replace &quot; with "
              .replace(/&#39;/g, "'") // Replace &#39; with '
              .replace(/\s+/g, ' ') // Replace multiple spaces with single space
              .trim()
            text += textContent + '\n'
          } catch (error) {
            console.error('Error decoding text/html part:', error)
          }
        } else if (part.parts) {
          // Recursively check nested parts
          text += this.extractTextFromPayload(part)
        }
      }
    } else if (payload.body && payload.body.data) {
      // Single part message
      try {
        const decoded = Buffer.from(payload.body.data, 'base64').toString('utf-8')
        if (payload.mimeType === 'text/html') {
          // Convert HTML to text
          const textContent = decoded
            .replace(/<[^>]*>/g, '')
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"')
            .replace(/&#39;/g, "'")
            .replace(/\s+/g, ' ')
            .trim()
          text += textContent
        } else {
          text += decoded
        }
      } catch (error) {
        console.error('Error decoding body data:', error)
      }
    }
    
    return text.trim()
  }
}

export async function createGmailService(encryptedRefreshToken: string, metaJson: string): Promise<GmailService> {
  const refreshToken = decrypt(encryptedRefreshToken)
  const meta = JSON.parse(metaJson)
  
  // Create a new GmailService instance with proper parameters
  return new GmailService(meta.accessToken, refreshToken)
}