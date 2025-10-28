// E-Mail-Kategorien und Labels Definitionen
export interface EmailCategory {
  id: string
  name: string
  icon: string
  color: string
  description: string
  keywords: string[]
}

export const EMAIL_CATEGORIES: EmailCategory[] = [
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

// Funktion zum Finden einer Kategorie anhand des Labels
export function findCategoryByLabel(label: string): EmailCategory | undefined {
  return EMAIL_CATEGORIES.find(category => 
    category.id.toLowerCase() === label.toLowerCase() ||
    category.name.toLowerCase() === label.toLowerCase()
  )
}

// Funktion zum Klassifizieren einer E-Mail basierend auf Inhalt
export function classifyEmailContent(subject: string, content: string, from: string): string {
  const text = `${subject} ${content} ${from}`.toLowerCase()
  
  // Prüfe jede Kategorie
  for (const category of EMAIL_CATEGORIES) {
    if (category.keywords.some(keyword => text.includes(keyword))) {
      return category.id
    }
  }
  
  return 'unklar'
}

// Funktion zum Abrufen der E-Mail-Statistiken für die Sidebar
export function getEmailStats(messages: any[]): Record<string, number> {
  const stats: Record<string, number> = {}
  
  // Initialisiere alle Kategorien mit 0
  EMAIL_CATEGORIES.forEach(category => {
    stats[category.id] = 0
  })
  
  // Zähle E-Mails pro Kategorie
  messages.forEach(message => {
    const label = message.labels || 'unklar'
    const category = findCategoryByLabel(label)
    if (category) {
      stats[category.id]++
    } else {
      stats['unklar']++
    }
  })
  
  return stats
}
