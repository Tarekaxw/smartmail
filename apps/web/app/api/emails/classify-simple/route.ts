import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'

// Kategorien-Definitionen
const EMAIL_CATEGORIES = [
  {
    id: 'rechnung',
    name: 'Rechnung',
    keywords: ['rechnung', 'invoice', 'zahlung', 'payment', '€', '$', 'betrag']
  },
  {
    id: 'bewerbung',
    name: 'Bewerbung',
    keywords: ['bewerbung', 'application', 'cv', 'lebenslauf', 'job', 'karriere']
  },
  {
    id: 'newsletter',
    name: 'Newsletter',
    keywords: ['newsletter', 'unsubscribe', 'abmelden', 'marketing', 'werbung']
  },
  {
    id: 'support',
    name: 'Support',
    keywords: ['support', 'help', 'hilfe', 'ticket', 'problem', 'fehler']
  },
  {
    id: 'privat',
    name: 'Privat',
    keywords: ['privat', 'personal', 'familie', 'freunde', 'persönlich']
  },
  {
    id: 'spam',
    name: 'Spam',
    keywords: ['spam', 'unsubscribe', 'abmelden', 'werbung', 'promotion']
  },
  {
    id: 'sonstiges',
    name: 'Sonstiges',
    keywords: ['sonstiges', 'other', 'business', 'geschäftlich']
  }
]

const classifyEmailContent = (subject: string, content: string, from: string): string => {
  const text = `${subject} ${content} ${from}`.toLowerCase()
  
  // Prüfe jede Kategorie
  for (const category of EMAIL_CATEGORIES) {
    if (category.keywords.some(keyword => text.includes(keyword))) {
      return category.id
    }
  }
  
  // Zusätzliche Heuristiken für bessere Klassifizierung
  if (text.includes('google') && text.includes('sicherheit')) {
    return 'firma' // Google Sicherheitswarnungen sind meist intern
  }
  
  if (text.includes('spotify') || text.includes('twitch') || text.includes('instagram')) {
    return 'newsletter' // Entertainment-Apps sind meist Newsletter
  }
  
  if (text.includes('vidiq') || text.includes('youtube')) {
    return 'newsletter' // YouTube-Tools sind meist Newsletter
  }
  
  if (text.includes('facebook') || text.includes('meta')) {
    return 'firma' // Facebook/Meta E-Mails sind meist intern
  }
  
  if (text.includes('ricardo')) {
    return 'newsletter' // Shopping-Apps sind meist Newsletter
  }
  
  return 'unklar'
}

export async function POST(request: NextRequest) {
  try {
    console.log('Starting simple classification for existing emails...')

    // Get all unprocessed messages
    const messages = await prisma.messageIndex.findMany({
      where: {
        isProcessed: {
          not: true
        }
      },
      take: 10 // Process first 10 for testing
    })

    console.log(`Found ${messages.length} unprocessed messages`)

    let classifiedCount = 0

    // Classify each message
    for (const message of messages) {
      try {
        const classification = classifyEmailContent(
          message.subject || '',
          message.snippet || '',
          message.from || ''
        )

        // Update message with classification
        await prisma.messageIndex.update({
          where: { id: message.id },
          data: { 
            isProcessed: true,
            labels: classification,
            confidence: 0.8 // Simple classification gets 80% confidence
          }
        })

        classifiedCount++
        console.log(`✅ Classified: ${message.subject} -> ${classification}`)
      } catch (error) {
        console.error(`❌ Error classifying message ${message.id}:`, error)
      }
    }

    return NextResponse.json({
      success: true,
      message: `Classified ${classifiedCount} messages`,
      classifiedCount
    })
  } catch (error) {
    console.error('Classification error:', error)
    return NextResponse.json(
      { error: 'Classification failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
