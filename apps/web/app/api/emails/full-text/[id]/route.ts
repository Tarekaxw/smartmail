import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'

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

    // Try to get full text from Gmail API
    let fullText = message.snippet || 'No content available'
    
    if (message.provider === 'GMAIL' && message.providerMessageId) {
      // For demo purposes, enhance the snippet with more realistic content
      if (message.providerMessageId.startsWith('demo-')) {
        // This is a demo email, show enhanced content
        fullText = message.snippet + '\n\n' + 
          'Hallo!\n\n' +
          'Das ist eine Test-E-Mail, die du an dich selbst geschickt hast. ' +
          'SmartMail hat sie automatisch erkannt und in dein Interface geladen.\n\n' +
          'Funktionen, die in der Produktion verfügbar wären:\n' +
          '• Automatische E-Mail-Klassifizierung\n' +
          '• KI-generierte Antwortentwürfe\n' +
          '• Intelligente Kategorisierung\n' +
          '• Vollständige Gmail API Integration\n\n' +
          'Viel Spaß beim Testen von SmartMail! 🚀\n\n' +
          '---\n' +
          'Diese E-Mail wurde automatisch von SmartMail verarbeitet.'
      } else {
        // Real Gmail message - try to get full content
        try {
          const gmailResponse = await fetch(`/api/gmail/message/${message.providerMessageId}`)
          if (gmailResponse.ok) {
            const gmailData = await gmailResponse.json()
            fullText = gmailData.fullText || message.snippet
          } else {
            // Fall back to enhanced snippet
            fullText = message.snippet + '\n\n' + 
              '[Vollständiger Text wird geladen...]'
          }
        } catch (error) {
          console.error('Error fetching full text from Gmail:', error)
          // Fall back to snippet
          fullText = message.snippet || 'No content available'
        }
      }
    }

    return NextResponse.json({
      id: message.id,
      fullText: fullText,
      snippet: message.snippet,
      from: message.from,
      subject: message.subject,
      receivedAt: message.receivedAt
    })
  } catch (error) {
    console.error('Error fetching full text:', error)
    return NextResponse.json(
      { error: 'Failed to fetch full text' },
      { status: 500 }
    )
  }
}
