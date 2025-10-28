'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { EmailList } from '@/components/email/email-list'
import { EmailDetail } from '@/components/email/email-detail'
import { CheckCircle, AlertCircle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface Email {
  id: string
  from: string
  subject: string
  snippet: string
  receivedAt: Date
  labels: string[]
  confidence: number
  draftCreated: boolean
  isUnread: boolean
}

interface InboxClientProps {
  emails: Email[]
}

export function InboxClient({ emails }: InboxClientProps) {
  const searchParams = useSearchParams()
  const [showSuccessMessage, setShowSuccessMessage] = useState(false)
  const [connectedProvider, setConnectedProvider] = useState<string | null>(null)
  const [isSyncing, setIsSyncing] = useState(false)
  const [syncMessage, setSyncMessage] = useState<string>('')
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null)

  useEffect(() => {
    const connected = searchParams.get('connected')
    if (connected) {
      setConnectedProvider(connected)
      setShowSuccessMessage(true)
      
      // Hide success message after 5 seconds
      const timer = setTimeout(() => {
        setShowSuccessMessage(false)
      }, 5000)
      
      return () => clearTimeout(timer)
    }
  }, [searchParams])

  // Server-Sent Events for real-time updates
  useEffect(() => {
    // Get user ID from first email or use a default
    const userId = emails.length > 0 ? emails[0].id.split('-')[0] : 'default-user'
    
    const eventSource = new EventSource(`/api/emails/stream?userId=${userId}`)
    
    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        
        if (data.type === 'new_emails') {
          console.log(`📧 Received ${data.count} new emails via SSE`)
          // Refresh the page to show new emails
          window.location.reload()
        } else if (data.type === 'connected') {
          console.log('🔗 SSE connection established')
        } else if (data.type === 'error') {
          console.error('❌ SSE error:', data.message)
        }
      } catch (error) {
        console.error('Error parsing SSE data:', error)
      }
    }

    eventSource.onerror = (error) => {
      console.error('SSE connection error:', error)
    }

    return () => {
      eventSource.close()
    }
  }, [emails])

  // Fallback: Auto-poll for new emails every 60 seconds (less frequent since we have SSE)
  useEffect(() => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await fetch('/api/emails/poll', {
          method: 'POST'
        })
        
        if (response.ok) {
          const data = await response.json()
          if (data.newEmails > 0) {
            console.log(`📧 Polling found ${data.newEmails} new emails`)
            // Refresh the page to show new emails
            window.location.reload()
          }
        }
      } catch (error) {
        console.error('Auto-poll error:', error)
      }
    }, 60000) // Poll every 60 seconds as fallback

    return () => clearInterval(pollInterval)
  }, [])

  const handleSync = async () => {
    setIsSyncing(true)
    setSyncMessage('')
    
    try {
      const response = await fetch('/api/emails/sync', {
        method: 'POST'
      })
      
      if (response.ok) {
        const data = await response.json()
        setSyncMessage(data.message)
        // Refresh the page to show new emails
        window.location.reload()
      } else {
        setSyncMessage('Sync failed')
      }
    } catch (error) {
      console.error('Sync error:', error)
      setSyncMessage('Sync failed')
    } finally {
      setIsSyncing(false)
    }
  }

  const getProviderName = (provider: string) => {
    switch (provider) {
      case 'google':
        return 'Gmail'
      case 'microsoft':
        return 'Outlook'
      case 'icloud':
        return 'iCloud Mail'
      case 'hostpoint':
        return 'Hostpoint Mail'
      default:
        return provider
    }
  }

  return (
    <div className="flex-1 flex">
      {/* E-Mail-Liste */}
      <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
        {/* Success Message */}
        {showSuccessMessage && connectedProvider && (
          <div className="bg-green-50 border-l-4 border-green-400 p-4 mb-4">
            <div className="flex items-center">
              <CheckCircle className="h-5 w-5 text-green-400 mr-3" />
              <div>
                <p className="text-sm font-medium text-green-800">
                  Erfolgreich mit {getProviderName(connectedProvider)} verbunden!
                </p>
                <p className="text-sm text-green-700">
                  Deine E-Mails werden jetzt automatisch synchronisiert und klassifiziert.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Sync Controls */}
        <div className="bg-white border-b border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Inbox</h2>
              <p className="text-sm text-gray-600">
                {emails.length} E-Mails gefunden
              </p>
            </div>
            <div className="flex items-center gap-3">
              {syncMessage && (
                <span className="text-sm text-gray-600">{syncMessage}</span>
              )}
              <Button
                onClick={handleSync}
                disabled={isSyncing}
                size="sm"
                variant="outline"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'Syncing...' : 'Sync E-Mails'}
              </Button>
            </div>
          </div>
        </div>

        {/* Email List */}
        <EmailList emails={emails} onEmailSelect={setSelectedEmail} selectedEmailId={selectedEmail?.id} />
      </div>

      {/* E-Mail-Details */}
      <div className="flex-1 bg-white">
        <EmailDetail email={selectedEmail} />
      </div>
    </div>
  )
}