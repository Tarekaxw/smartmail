'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { 
  Inbox, 
  Mail, 
  Send, 
  FileText, 
  Search, 
  Plus,
  ChevronDown,
  MoreHorizontal,
  Calendar,
  HelpCircle,
  Receipt,
  Building,
  Users,
  AlertTriangle
} from 'lucide-react'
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

interface SidebarItem {
  id: string
  label: string
  icon: React.ReactNode
  count?: number
  href?: string
  children?: SidebarItem[]
}


interface User {
  id: string
  name: string
  email: string
}

interface EmailStats {
  inbox: number
  sent: number
  drafts: number
  categories: Record<string, number>
}

export function Sidebar() {
  const pathname = usePathname()
  const [user, setUser] = useState<User | null>(null)
  const [emailStats, setEmailStats] = useState<EmailStats>({ inbox: 0, sent: 0, drafts: 0, categories: {} })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Load user data and email stats
    const loadUserData = async () => {
      try {
        // Get user from first connected account
        const response = await fetch('/api/debug/accounts')
        const data = await response.json()
        
        if (data.users && data.users.length > 0) {
          const firstUser = data.users[0]
          setUser({
            id: firstUser.id,
            name: firstUser.name || firstUser.email.split('@')[0],
            email: firstUser.email
          })
        }

        // Get email stats
        const emailResponse = await fetch('/api/emails')
        const emailData = await emailResponse.json()
        
        // Get category stats
        const statsResponse = await fetch('/api/emails/stats')
        const statsData = await statsResponse.json()
        
        setEmailStats({
          inbox: emailData.messages?.length || 0,
          sent: 0, // TODO: Implement sent emails
          drafts: 0,  // TODO: Implement drafts
          categories: statsData.stats?.categories?.reduce((acc: Record<string, number>, cat: any) => {
            acc[cat.id] = cat.count
            return acc
          }, {}) || {}
        })
      } catch (error) {
        console.error('Error loading user data:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadUserData()
  }, [])

  const getViewsItems = (): SidebarItem[] => [
    { id: 'inbox', label: 'Inbox', icon: <Inbox className="h-4 w-4" />, count: emailStats.inbox, href: '/inbox' }
  ]

  const getCategoryIcon = (categoryId: string) => {
    if (!categoryId) return <FileText className="h-4 w-4" />
    
    switch (categoryId) {
      case 'spam':
        return <AlertTriangle className="h-4 w-4" />
      case 'termine':
        return <Calendar className="h-4 w-4" />
      case 'firma':
        return <Building className="h-4 w-4" />
      case 'kunden':
        return <Users className="h-4 w-4" />
      case 'rechnungen':
        return <Receipt className="h-4 w-4" />
      case 'newsletter':
        return <Mail className="h-4 w-4" />
      case 'unklar':
        return <HelpCircle className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const getMailItems = (): SidebarItem[] => [
    { id: 'all-mail', label: 'All Mail', icon: <Mail className="h-4 w-4" />, count: emailStats.inbox },
    { id: 'sent', label: 'Sent', icon: <Send className="h-4 w-4" />, count: emailStats.sent },
    { id: 'drafts', label: 'Drafts', icon: <FileText className="h-4 w-4" />, count: emailStats.drafts },
    { id: 'calendar', label: 'Calendar', icon: <Calendar className="h-4 w-4" /> }
  ]

  const getCategoryItems = (): SidebarItem[] => {
    return EMAIL_CATEGORIES
      .filter(category => emailStats.categories[category.id] > 0)
      .map(category => ({
        id: category.id,
        label: category.name,
        icon: getCategoryIcon(category.id),
        count: emailStats.categories[category.id] || 0,
        href: `/inbox?category=${category.id}`
      }))
  }

  const SidebarItem = ({ item }: { item: SidebarItem }) => {
    const isActive = pathname === item.href
    const isInbox = item.id === 'inbox'

    return (
      <Link
        href={item.href || '#'}
        className={cn(
          "flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-colors",
          isActive || isInbox
            ? "bg-gray-100 text-gray-900"
            : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
        )}
      >
        <div className="flex items-center gap-3">
          <div className={cn(
            "flex items-center justify-center",
            item.id === 'inbox' ? "text-red-500" : ""
          )}>
            {item.icon}
          </div>
          <span>{item.label}</span>
        </div>
        {item.count !== undefined && (
          <span className="text-xs text-gray-500">{item.count}</span>
        )}
      </Link>
    )
  }

  return (
    <div className="w-64 bg-white border-r border-gray-200 h-full flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gray-800 rounded-full flex items-center justify-center">
              <span className="text-white text-sm font-medium">
                {isLoading ? '...' : user ? user.name.charAt(0).toUpperCase() : 'U'}
              </span>
            </div>
            <div>
              <div className="font-medium text-gray-900">
                {isLoading ? 'Loading...' : user ? user.name : 'User'}
              </div>
              <ChevronDown className="h-4 w-4 text-gray-500" />
            </div>
          </div>
          <Link href="/connect">
            <button className="p-2 hover:bg-gray-100 rounded-lg">
              <Plus className="h-4 w-4 text-gray-600" />
            </button>
          </Link>
        </div>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search"
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

          {/* Views Section */}
          <div className="flex-1 p-4">
            <div className="mb-6">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Views
              </h3>
              <div className="space-y-1">
                {getViewsItems().map((item) => (
                  <SidebarItem key={item.id} item={item} />
                ))}
                {/* Kategorien direkt unter Views */}
                {getCategoryItems().map((item) => (
                  <SidebarItem key={item.id} item={item} />
                ))}
              </div>
            </div>

        {/* Mail Section */}
        <div>
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Mail
          </h3>
          <div className="space-y-1">
            {getMailItems().map((item) => (
              <SidebarItem key={item.id} item={item} />
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Icons */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex items-center justify-center gap-4">
          <Link href="/settings">
            <button className="p-2 hover:bg-gray-100 rounded-lg">
              <HelpCircle className="h-5 w-5 text-gray-600" />
            </button>
          </Link>
        </div>
      </div>
    </div>
  )
}
