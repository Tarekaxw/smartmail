import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'

// Kategorien-Definitionen (lokal, um BullMQ-Import zu vermeiden)
const EMAIL_CATEGORIES = [
  {
    id: 'spam',
    name: 'Spam',
    icon: 'AlertTriangle',
    color: 'bg-red-100 text-red-800 border-red-200',
    description: 'Spam und unerwünschte E-Mails',
    keywords: ['spam', 'unsubscribe', 'abmelden', 'werbung', 'promotion', 'junk']
  },
  {
    id: 'termine',
    name: 'Termine',
    icon: 'Calendar',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'Termine und Meetings',
    keywords: ['termin', 'meeting', 'appointment', 'kalender', 'treffen', 'besprechung']
  },
  {
    id: 'firma',
    name: 'Firma',
    icon: 'Building',
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    description: 'Interne Firmen-E-Mails',
    keywords: ['firma', 'company', 'intern', 'internal', 'team', 'kollege', 'kollegin']
  },
  {
    id: 'kunden',
    name: 'Kunden',
    icon: 'Users',
    color: 'bg-green-100 text-green-800 border-green-200',
    description: 'Kundenkommunikation',
    keywords: ['kunde', 'customer', 'client', 'projekt', 'auftrag', 'service']
  },
  {
    id: 'rechnungen',
    name: 'Rechnungen',
    icon: 'Receipt',
    color: 'bg-orange-100 text-orange-800 border-orange-200',
    description: 'Rechnungen und Zahlungsaufforderungen',
    keywords: ['rechnung', 'invoice', 'zahlung', 'payment', '€', '$', 'betrag', 'kosten']
  },
  {
    id: 'newsletter',
    name: 'Newsletter',
    icon: 'Mail',
    color: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    description: 'Newsletter und Marketing-E-Mails',
    keywords: ['newsletter', 'unsubscribe', 'abmelden', 'marketing', 'werbung', 'update']
  },
  {
    id: 'unklar',
    name: 'Unklar',
    icon: 'HelpCircle',
    color: 'bg-gray-50 text-gray-500 border-gray-100',
    description: 'Nicht eindeutig klassifizierbar',
    keywords: ['unklar', 'unknown', 'unclear']
  }
]

const getEmailStats = (messages: any[]): Record<string, number> => {
  const stats: Record<string, number> = {}
  
  // Initialisiere alle Kategorien mit 0
  EMAIL_CATEGORIES.forEach(category => {
    stats[category.id] = 0
  })
  
  // Zähle E-Mails pro Kategorie
  messages.forEach(message => {
    const label = message.labels || 'unklar'
    const category = EMAIL_CATEGORIES.find(cat => 
      cat.id.toLowerCase() === label.toLowerCase() ||
      cat.name.toLowerCase() === label.toLowerCase()
    )
    if (category) {
      stats[category.id]++
    } else {
      stats['unklar']++
    }
  })
  
  return stats
}

export async function GET(request: NextRequest) {
  try {
    // Get all messages for the current user (for demo, we'll get all messages)
    const messages = await prisma.messageIndex.findMany({
      select: {
        id: true,
        labels: true,
        isProcessed: true
      }
    })

    // Calculate stats
    const stats = getEmailStats(messages)
    
    // Get total count
    const totalEmails = messages.length
    const processedEmails = messages.filter(m => m.isProcessed).length
    const unreadEmails = messages.filter(m => m.labels?.includes('UNREAD')).length

    // Format categories with stats
    const categoriesWithStats = EMAIL_CATEGORIES.map(category => ({
      ...category,
      count: stats[category.id] || 0,
      percentage: totalEmails > 0 ? Math.round((stats[category.id] / totalEmails) * 100) : 0
    }))

    return NextResponse.json({
      success: true,
      stats: {
        total: totalEmails,
        processed: processedEmails,
        unread: unreadEmails,
        categories: categoriesWithStats
      }
    })
  } catch (error) {
    console.error('Stats error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch email stats', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
