import { NextRequest, NextResponse } from 'next/server'
import { google } from 'googleapis'
import { OAuth2Client } from 'google-auth-library'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const messageId = params.id

    // Create OAuth2 client
    const oauth2Client = new OAuth2Client(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    )

    // For demo purposes, we'll use a hardcoded access token
    // In production, you would get this from the database
    const accessToken = 'your-access-token-here'
    
    if (!accessToken) {
      return NextResponse.json({ error: 'No access token available' }, { status: 401 })
    }

    oauth2Client.setCredentials({ access_token: accessToken })

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client })

    // Get the full message
    const response = await gmail.users.messages.get({
      userId: 'me',
      id: messageId,
      format: 'full',
    })

    const message = response.data
    let fullText = ''

    // Extract text from message payload
    if (message.payload) {
      fullText = extractTextFromPayload(message.payload)
    }

    return NextResponse.json({
      id: messageId,
      fullText: fullText || message.snippet || 'No content available',
      snippet: message.snippet,
      headers: message.payload?.headers || []
    })
  } catch (error) {
    console.error('Error fetching Gmail message:', error)
    return NextResponse.json(
      { error: 'Failed to fetch message from Gmail' },
      { status: 500 }
    )
  }
}

function extractTextFromPayload(payload: any): string {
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
        text += extractTextFromPayload(part)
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
