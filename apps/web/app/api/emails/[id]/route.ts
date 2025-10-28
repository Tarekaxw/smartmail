import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'
import { createGmailService } from '@smartmail/core'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const messageId = params.id

    // Get message from database
    const message = await prisma.messageIndex.findUnique({
      where: { id: messageId },
      include: {
        user: true
      }
    })

    if (!message) {
      return NextResponse.json({ error: 'Message not found' }, { status: 404 })
    }

    // If it's a Gmail message, try to get the full content
    if (message.provider === 'GMAIL' && message.providerMessageId) {
      try {
        // Get the connected account
        const account = await prisma.connectedAccount.findFirst({
          where: {
            userId: message.userId,
            provider: 'GMAIL',
            isActive: true,
          }
        })

        if (account) {
          const gmailService = await createGmailService(account.secretEnc, account.metaJson)
          
          // Get full message body using the new method
          const fullText = await gmailService.getMessageBody(message.providerMessageId)

          return NextResponse.json({
            ...message,
            fullText: fullText || message.snippet
          })
        }
      } catch (error) {
        console.error('Error fetching full Gmail message:', error)
        // Fall back to snippet if full message fetch fails
      }
    }

    // Return message with snippet as fallback
    return NextResponse.json({
      ...message,
      fullText: message.snippet
    })
  } catch (error) {
    console.error('Error fetching message:', error)
    return NextResponse.json(
      { error: 'Failed to fetch message' },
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
