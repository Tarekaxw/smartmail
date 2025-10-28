'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Mail, Shield, CheckCircle, AlertCircle } from 'lucide-react'

export function ConnectClient() {
  const searchParams = useSearchParams()
  const [selectedProvider, setSelectedProvider] = useState<string>('')
  const [isConnecting, setIsConnecting] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState<string>('')

  useEffect(() => {
    const error = searchParams.get('error')
    const details = searchParams.get('details')
    
    if (error) {
      setConnectionStatus('error')
      setErrorMessage(details ? `${error}: ${details}` : error)
    }
  }, [searchParams])

  const handleOAuthConnect = async (provider: 'google' | 'microsoft') => {
    setIsConnecting(true)
    try {
      const response = await fetch(`/api/oauth/${provider}/connect`, {
        method: 'POST'
      })
      
      if (response.ok) {
        const { authUrl } = await response.json()
        window.location.href = authUrl
      } else {
        setConnectionStatus('error')
      }
    } catch (error) {
      console.error('OAuth connection error:', error)
      setConnectionStatus('error')
    } finally {
      setIsConnecting(false)
    }
  }

  const handleImapConnect = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setIsConnecting(true)
    setConnectionStatus('idle')
    
    try {
      const formData = new FormData(e.currentTarget)
      const email = formData.get('email') as string
      const password = formData.get('password') as string
      const provider = formData.get('provider') as string

      const response = await fetch('/api/connect/imap', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email, 
          password, 
          provider: provider.toLowerCase() 
        }),
      })
      
      if (response.ok) {
        setConnectionStatus('success')
      } else {
        const errorData = await response.json()
        console.error('IMAP connection error:', errorData.error)
        setConnectionStatus('error')
      }
    } catch (error) {
      console.error('IMAP connection error:', error)
      setConnectionStatus('error')
    } finally {
      setIsConnecting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* OAuth Providers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Gmail */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-red-500" />
              Gmail
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              Verbinden Sie Ihr Gmail-Konto über OAuth 2.0 für sichere Authentifizierung
            </p>
            <div className="flex items-center gap-2 text-sm text-green-600">
              <CheckCircle className="h-4 w-4" />
              <span>Webhooks unterstützt</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-green-600">
              <CheckCircle className="h-4 w-4" />
              <span>Labels unterstützt</span>
            </div>
            <Button 
              onClick={() => handleOAuthConnect('google')}
              disabled={isConnecting}
              className="w-full"
            >
              {isConnecting ? 'Verbinde...' : 'Mit Gmail verbinden'}
            </Button>
          </CardContent>
        </Card>

        {/* Outlook */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-blue-500" />
              Outlook
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-gray-600">
              Verbinden Sie Ihr Outlook-Konto über Microsoft Graph API
            </p>
            <div className="flex items-center gap-2 text-sm text-green-600">
              <CheckCircle className="h-4 w-4" />
              <span>Webhooks unterstützt</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-green-600">
              <CheckCircle className="h-4 w-4" />
              <span>Kategorien unterstützt</span>
            </div>
            <Button 
              onClick={() => handleOAuthConnect('microsoft')}
              disabled={isConnecting}
              className="w-full"
            >
              {isConnecting ? 'Verbinde...' : 'Mit Outlook verbinden'}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* IMAP Providers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* iCloud Mail */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-gray-500" />
              iCloud Mail
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleImapConnect} className="space-y-4">
              <input type="hidden" name="provider" value="icloud" />
              <input type="hidden" name="imapHost" value="imap.mail.me.com" />
              <input type="hidden" name="imapPort" value="993" />
              <input type="hidden" name="imapSecure" value="true" />
              <input type="hidden" name="smtpHost" value="smtp.mail.me.com" />
              <input type="hidden" name="smtpPort" value="587" />
              <input type="hidden" name="smtpSecure" value="false" />
              
              <div className="space-y-2">
                <Label htmlFor="icloud-email">E-Mail-Adresse</Label>
                <Input
                  id="icloud-email"
                  name="email"
                  type="email"
                  placeholder="ihre@email.com"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="icloud-password">App-spezifisches Passwort</Label>
                <Input
                  id="icloud-password"
                  name="password"
                  type="password"
                  placeholder="App-spezifisches Passwort"
                  required
                />
                <p className="text-xs text-gray-500">
                  Erstellen Sie ein app-spezifisches Passwort in Ihren Apple-ID-Einstellungen
                </p>
              </div>
              
              <div className="flex items-center gap-2 text-sm text-yellow-600">
                <AlertCircle className="h-4 w-4" />
                <span>Polling alle 5 Minuten</span>
              </div>
              
              <Button type="submit" disabled={isConnecting} className="w-full">
                {isConnecting ? 'Verbinde...' : 'Mit iCloud verbinden'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Hostpoint Mail */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-green-500" />
              Hostpoint Mail
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleImapConnect} className="space-y-4">
              <input type="hidden" name="provider" value="hostpoint" />
              <input type="hidden" name="imapHost" value="imap.mail.hostpoint.ch" />
              <input type="hidden" name="imapPort" value="993" />
              <input type="hidden" name="imapSecure" value="true" />
              <input type="hidden" name="smtpHost" value="asmtp.mail.hostpoint.ch" />
              <input type="hidden" name="smtpPort" value="465" />
              <input type="hidden" name="smtpSecure" value="true" />
              
              <div className="space-y-2">
                <Label htmlFor="hostpoint-email">E-Mail-Adresse</Label>
                <Input
                  id="hostpoint-email"
                  name="email"
                  type="email"
                  placeholder="ihre@domain.ch"
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="hostpoint-password">Passwort</Label>
                <Input
                  id="hostpoint-password"
                  name="password"
                  type="password"
                  placeholder="Ihr E-Mail-Passwort"
                  required
                />
              </div>
              
              <div className="flex items-center gap-2 text-sm text-yellow-600">
                <AlertCircle className="h-4 w-4" />
                <span>Polling alle 5 Minuten</span>
              </div>
              
              <Button type="submit" disabled={isConnecting} className="w-full">
                {isConnecting ? 'Verbinde...' : 'Mit Hostpoint verbinden'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Connection Status */}
      {connectionStatus === 'success' && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-center gap-2 text-green-800">
            <CheckCircle className="h-5 w-5" />
            <span className="font-medium">Erfolgreich verbunden!</span>
          </div>
          <p className="text-green-700 text-sm mt-1">
            Ihr E-Mail-Konto wurde erfolgreich verbunden und wird nun überwacht.
          </p>
        </div>
      )}

          {connectionStatus === 'error' && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <div className="flex items-center gap-2 text-red-800">
                <AlertCircle className="h-5 w-5" />
                <span className="font-medium">Verbindung fehlgeschlagen</span>
              </div>
              <p className="text-red-700 text-sm mt-1">
                {errorMessage || 'Bitte überprüfen Sie Ihre Anmeldedaten und versuchen Sie es erneut.'}
              </p>
            </div>
          )}

      {/* Privacy Notice */}
      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h3 className="font-medium text-blue-900">Datenschutz & Sicherheit</h3>
              <p className="text-sm text-blue-800 mt-1">
                Ihre E-Mail-Zugangsdaten werden verschlüsselt gespeichert. E-Mail-Inhalte werden nur temporär 
                für die Klassifikation verarbeitet und nicht dauerhaft gespeichert. Antworten werden nur als 
                Entwürfe erstellt und nie automatisch versendet.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
