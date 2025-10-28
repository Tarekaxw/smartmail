'use client'

import { useState } from 'react'
// Demo message type
interface DemoMessage {
  id: string
  from: string
  subject: string
  snippet?: string
  receivedAt: Date
  labels: string[]
  confidence?: number
  draftCreated: boolean
}
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Mail, Clock, User, Tag } from 'lucide-react'
import Link from 'next/link'

interface InboxClientProps {
  initialMessages: DemoMessage[]
}

export function InboxClient({ initialMessages }: InboxClientProps) {
  const [messages, setMessages] = useState(initialMessages)
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')

  const filteredMessages = messages.filter(message => {
    const matchesFilter = filter === 'all' || message.labels.includes(filter)
    const matchesSearch = search === '' || 
      message.subject.toLowerCase().includes(search.toLowerCase()) ||
      message.from.toLowerCase().includes(search.toLowerCase())
    
    return matchesFilter && matchesSearch
  })

  const getLabelColor = (label: string) => {
    const colors: Record<string, string> = {
      'Rechnung': 'bg-red-100 text-red-800',
      'Bewerbung': 'bg-blue-100 text-blue-800',
      'Newsletter': 'bg-green-100 text-green-800',
      'Support': 'bg-yellow-100 text-yellow-800',
      'Privat': 'bg-purple-100 text-purple-800',
      'Spam': 'bg-gray-100 text-gray-800',
      'Sonstiges': 'bg-indigo-100 text-indigo-800',
      'Unklar': 'bg-orange-100 text-orange-800'
    }
    return colors[label] || 'bg-gray-100 text-gray-800'
  }

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(new Date(date))
  }

  return (
    <div className="space-y-6">
      {/* Filters and Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1">
          <Input
            placeholder="E-Mails durchsuchen..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full"
          />
        </div>
        <Select value={filter} onValueChange={setFilter}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Filter wählen" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Alle E-Mails</SelectItem>
            <SelectItem value="Rechnung">Rechnungen</SelectItem>
            <SelectItem value="Bewerbung">Bewerbungen</SelectItem>
            <SelectItem value="Newsletter">Newsletter</SelectItem>
            <SelectItem value="Support">Support</SelectItem>
            <SelectItem value="Privat">Privat</SelectItem>
            <SelectItem value="Spam">Spam</SelectItem>
            <SelectItem value="Sonstiges">Sonstiges</SelectItem>
            <SelectItem value="Unklar">Unklar</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Messages List */}
      <div className="space-y-4">
        {filteredMessages.length === 0 ? (
          <Card>
            <CardContent className="text-center py-12">
              <Mail className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Keine E-Mails gefunden
              </h3>
              <p className="text-gray-600">
                {search || filter !== 'all' 
                  ? 'Versuchen Sie andere Suchbegriffe oder Filter'
                  : 'Verbinden Sie Ihre E-Mail-Konten, um zu beginnen'
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredMessages.map((message) => (
            <Card key={message.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <User className="h-4 w-4 text-gray-400" />
                      <span className="font-medium text-gray-900 truncate">
                        {message.from}
                      </span>
                    </div>
                    
                    <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                      {message.subject}
                    </h3>
                    
                    {message.snippet && (
                      <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                        {message.snippet}
                      </p>
                    )}
                    
                    <div className="flex items-center gap-2 mb-3">
                      <Clock className="h-4 w-4 text-gray-400" />
                      <span className="text-sm text-gray-500">
                        {formatDate(message.receivedAt)}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-2 flex-wrap">
                      {message.labels.map((label) => (
                        <Badge
                          key={label}
                          className={`${getLabelColor(label)} text-xs`}
                        >
                          <Tag className="h-3 w-3 mr-1" />
                          {label}
                        </Badge>
                      ))}
                      {message.confidence && (
                        <Badge variant="outline" className="text-xs">
                          {Math.round(message.confidence * 100)}% sicher
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  <div className="ml-4 flex flex-col gap-2">
                    <Link href={`/message/${message.id}`}>
                      <Button variant="outline" size="sm">
                        Anzeigen
                      </Button>
                    </Link>
                    {message.draftCreated && (
                      <Badge variant="secondary" className="text-xs">
                        Entwurf erstellt
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
