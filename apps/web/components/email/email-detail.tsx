'use client'

import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { 
  ArrowLeft, 
  Archive, 
  Trash2, 
  Star, 
  Reply, 
  Forward, 
  MoreHorizontal,
  Download,
  Paperclip
} from 'lucide-react'

interface EmailDetailProps {
  email: {
    id: string
    from: string
    subject: string
    snippet: string
    receivedAt: Date | string
    labels: string[]
    confidence?: number
    draftCreated: boolean
    provider?: string
    providerMessageId?: string
  } | null
}

const formatDate = (date: Date | string) => {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  
  if (isNaN(dateObj.getTime())) {
    return 'Invalid date'
  }
  
  return new Intl.DateTimeFormat('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(dateObj)
}

export function EmailDetail({ email }: EmailDetailProps) {
  const [fullText, setFullText] = useState<string>('')
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (email) {
      setIsLoading(true)
      fetch(`/api/emails/full-text/${email.id}`)
        .then(res => res.json())
        .then(data => {
          setFullText(data.fullText || email.snippet)
          setIsLoading(false)
        })
        .catch(error => {
          console.error('Error fetching full message:', error)
          setFullText(email.snippet)
          setIsLoading(false)
        })
    }
  }, [email])

  if (!email) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Wähle eine E-Mail aus</h3>
          <p className="text-sm text-gray-500">Klicke auf eine E-Mail in der Liste, um sie hier anzuzeigen</p>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full flex flex-col bg-white">
      {/* Kompakter Header - wie im Bild */}
      <div className="px-6 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-gray-600">
                {email.from.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">{email.from.split('<')[0].trim()}</h2>
              <p className="text-sm text-gray-500">{formatDate(email.receivedAt)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm">
              <Star className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <Archive className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <Trash2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        {/* Betreff - kompakter */}
        <h1 className="text-xl font-bold text-gray-900 mb-2">{email.subject}</h1>
        
        {/* Labels - kompakter */}
        <div className="flex gap-2 flex-wrap">
          {email.labels.map((label) => (
            <Badge
              key={label}
              className="text-xs bg-gray-100 text-gray-600"
            >
              {label}
            </Badge>
          ))}
        </div>
      </div>

      {/* E-Mail-Inhalt - viel größer */}
      <div className="flex-1 p-6 overflow-y-auto">
        <div className="prose max-w-none">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-gray-600">Lade Nachricht...</span>
            </div>
          ) : (
            <div className="text-gray-800 leading-relaxed whitespace-pre-wrap">
              {fullText || email.snippet}
            </div>
          )}
        </div>
      </div>

      {/* Reply Section - wie im Bild */}
      <div className="border-t border-gray-100 p-4">
        <div className="flex items-center gap-2 mb-3">
          <Button variant="ghost" size="sm">
            <Reply className="h-4 w-4 mr-1" />
            Reply
          </Button>
          <Button variant="ghost" size="sm">
            <Forward className="h-4 w-4 mr-1" />
            Forward
          </Button>
        </div>
        
        <div className="space-y-3">
          <Textarea
            placeholder="Write your reply..."
            className="min-h-[100px] resize-none"
          />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm">
                <Paperclip className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm">
                <Download className="h-4 w-4" />
              </Button>
            </div>
            <Button className="bg-blue-600 hover:bg-blue-700">
              Send
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
