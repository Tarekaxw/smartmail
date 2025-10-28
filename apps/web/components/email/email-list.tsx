'use client'

import { Menu, Settings, Receipt, Mail, HelpCircle, Building, Users, AlertTriangle, FileText, Calendar } from 'lucide-react'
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

const findCategoryByLabel = (label: string) => {
  return EMAIL_CATEGORIES.find(category => 
    category.id.toLowerCase() === label.toLowerCase() ||
    category.name.toLowerCase() === label.toLowerCase()
  )
}

interface EmailItem {
  id: string
  from: string
  subject: string
  snippet: string
  receivedAt: Date | string
  labels: string[]
  confidence?: number
  draftCreated: boolean
  isUnread: boolean
  aiLabel?: string
}

interface EmailListProps {
  emails: EmailItem[]
  onEmailSelect?: (email: EmailItem) => void
  selectedEmailId?: string
}


const formatTime = (date: Date | string) => {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  
  // Check if date is valid
  if (isNaN(dateObj.getTime())) {
    return 'Invalid date'
  }
  
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  }).format(dateObj)
}

const getCategoryIcon = (label: string) => {
  if (!label) return <FileText className="h-3 w-3" />
  
  const category = findCategoryByLabel(label)
  if (!category) return <FileText className="h-3 w-3" />
  
  switch (category.id) {
    case 'spam':
      return <AlertTriangle className="h-3 w-3" />
    case 'termine':
      return <Calendar className="h-3 w-3" />
    case 'firma':
      return <Building className="h-3 w-3" />
    case 'kunden':
      return <Users className="h-3 w-3" />
    case 'rechnungen':
      return <Receipt className="h-3 w-3" />
    case 'newsletter':
      return <Mail className="h-3 w-3" />
    case 'unklar':
      return <HelpCircle className="h-3 w-3" />
    default:
      return <FileText className="h-3 w-3" />
  }
}

const getCategoryColor = (label: string) => {
  if (!label) return 'bg-gray-100 text-gray-600'
  
  const category = findCategoryByLabel(label)
  if (!category) return 'bg-gray-100 text-gray-600'
  return category.color
}

export function EmailList({ emails, onEmailSelect, selectedEmailId }: EmailListProps) {

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Kompakter Header */}
      <div className="px-4 py-3 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-gray-900">Inbox</h1>
          <div className="flex items-center gap-2">
            <button className="p-1.5 hover:bg-gray-100 rounded">
              <Menu className="h-4 w-4 text-gray-500" />
            </button>
            <button className="p-1.5 hover:bg-gray-100 rounded">
              <Settings className="h-4 w-4 text-gray-500" />
            </button>
          </div>
        </div>
      </div>

      {/* Kompakte E-Mail-Liste */}
      <div className="flex-1 overflow-y-auto">
        <div className="space-y-1">
          {emails.map((email) => (
            <EmailItem 
              key={email.id} 
              email={email} 
              isSelected={selectedEmailId === email.id}
              onSelect={() => onEmailSelect?.(email)}
            />
          ))}
        </div>
      </div>
    </div>
  )
}

function EmailItem({ email, isSelected, onSelect }: { email: EmailItem; isSelected?: boolean; onSelect?: () => void }) {
  return (
    <div 
      className={`px-4 py-3 hover:bg-gray-50 cursor-pointer border-l-2 transition-all ${
        isSelected 
          ? 'bg-blue-50 border-blue-500' 
          : 'border-transparent hover:border-blue-500'
      }`}
      onClick={onSelect}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
          <span className="text-xs font-medium text-gray-600">
            {email.from.charAt(0).toUpperCase()}
          </span>
        </div>
        
        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <span className={`text-sm font-medium truncate ${email.isUnread ? 'text-gray-900' : 'text-gray-700'}`}>
              {email.from.split('<')[0].trim()}
            </span>
            <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
              {formatTime(email.receivedAt)}
            </span>
          </div>
          
          <h3 className={`text-sm mb-1 truncate ${email.isUnread ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>
            {email.subject}
          </h3>
          
          <p className="text-xs text-gray-500 line-clamp-1">
            {email.snippet}
          </p>
          
          {/* AI Category Label */}
          {email.aiLabel && (
            <div className="flex gap-1 mt-1">
              <span className={`text-xs px-2 py-1 rounded-full flex items-center gap-1 ${getCategoryColor(email.aiLabel)}`}>
                {getCategoryIcon(email.aiLabel)}
                {findCategoryByLabel(email.aiLabel)?.name || email.aiLabel}
              </span>
              {email.confidence && (
                <span className="text-xs text-gray-400">
                  {Math.round(email.confidence * 100)}%
                </span>
              )}
            </div>
          )}
          
          {/* Gmail Labels */}
          {email.labels.length > 0 && (
            <div className="flex gap-1 mt-1">
              {email.labels.slice(0, 2).map((label) => (
                <span
                  key={label}
                  className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded"
                >
                  {label}
                </span>
              ))}
              {email.labels.length > 2 && (
                <span className="text-xs text-gray-400">
                  +{email.labels.length - 2}
                </span>
              )}
            </div>
          )}
        </div>
        
        {/* Unread indicator */}
        {email.isUnread && (
          <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-2" />
        )}
      </div>
    </div>
  )
}

