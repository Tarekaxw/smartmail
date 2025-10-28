'use client'

import { useState } from 'react'
// Remove this import as we're using a custom interface
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { ArrowLeft, Mail, Clock, User, Tag, Edit3, Send } from 'lucide-react'
import Link from 'next/link'

interface Message {
  id: string
  from: string
  subject: string
  snippet: string
  receivedAt: Date
  labels: string[]
  confidence?: number
  draftCreated: boolean
  provider?: string
  providerMessageId?: string
}

interface MessageDetailClientProps {
  message: Message
}

export function MessageDetailClient({ message }: MessageDetailClientProps) {
  const [draftText, setDraftText] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)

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

  const handleSaveDraft = async () => {
    setIsSaving(true)
    try {
      // TODO: Implement draft saving
      console.log('Saving draft:', draftText)
      setIsEditing(false)
    } catch (error) {
      console.error('Error saving draft:', error)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/inbox">
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Zurück zur Inbox
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">E-Mail-Details</h1>
          <p className="text-gray-600">Nachricht vom {formatDate(message.receivedAt)}</p>
        </div>
      </div>

      {/* Message Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Nachrichteninformationen
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-gray-900">Von</p>
                <p className="text-sm text-gray-600">{message.from}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gray-400" />
              <div>
                <p className="text-sm font-medium text-gray-900">Empfangen</p>
                <p className="text-sm text-gray-600">{formatDate(message.receivedAt)}</p>
              </div>
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-gray-900 mb-2">Betreff</p>
            <p className="text-sm text-gray-600">{message.subject}</p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-medium text-gray-900">Klassifikation:</p>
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
        </CardContent>
      </Card>

      {/* Message Content */}
      <Card>
        <CardHeader>
          <CardTitle>Nachrichteninhalt</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="prose max-w-none">
            <p className="text-sm text-gray-600 whitespace-pre-wrap">
              {message.snippet || 'Nachrichteninhalt wird geladen...'}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Draft Section */}
      {message.draftCreated && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Edit3 className="h-5 w-5" />
              Antwortentwurf
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {isEditing ? (
              <div className="space-y-4">
                <Textarea
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  placeholder="Ihre Antwort hier..."
                  className="min-h-[200px]"
                />
                <div className="flex gap-2">
                  <Button onClick={handleSaveDraft} disabled={isSaving}>
                    {isSaving ? 'Speichere...' : 'Entwurf speichern'}
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsEditing(false)}
                  >
                    Abbrechen
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-600 whitespace-pre-wrap">
                    {draftText || 'Ein Antwortentwurf wurde automatisch erstellt. Klicken Sie auf "Bearbeiten", um ihn anzuzeigen.'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => setIsEditing(true)}>
                    <Edit3 className="h-4 w-4 mr-2" />
                    Bearbeiten
                  </Button>
                  <Button variant="outline">
                    <Send className="h-4 w-4 mr-2" />
                    Senden (Bestätigung erforderlich)
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* No Draft Available */}
      {!message.draftCreated && (
        <Card className="bg-yellow-50 border-yellow-200">
          <CardContent className="pt-6">
            <div className="flex items-center gap-3">
              <Edit3 className="h-5 w-5 text-yellow-600" />
              <div>
                <h3 className="font-medium text-yellow-900">Kein Antwortentwurf verfügbar</h3>
                <p className="text-sm text-yellow-800 mt-1">
                  Für diese E-Mail-Kategorie werden keine automatischen Antwortentwürfe erstellt.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

