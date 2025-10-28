'use client'

import { useState } from 'react'
// Demo account type
interface DemoAccount {
  id: string
  provider: string
  providerLabel: string
  username: string
  isActive: boolean
  expiresAt: Date | null
}
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Mail, Trash2, Settings, Clock, Shield } from 'lucide-react'
import Link from 'next/link'

interface SettingsClientProps {
  accounts: DemoAccount[]
}

export function SettingsClient({ accounts }: SettingsClientProps) {
  const [disconnecting, setDisconnecting] = useState<string | null>(null)

  const handleDisconnect = async (accountId: string) => {
    setDisconnecting(accountId)
    try {
      const response = await fetch(`/api/accounts/${accountId}/disconnect`, {
        method: 'DELETE'
      })
      
      if (response.ok) {
        // Refresh page or update state
        window.location.reload()
      } else {
        console.error('Failed to disconnect account')
      }
    } catch (error) {
      console.error('Error disconnecting account:', error)
    } finally {
      setDisconnecting(null)
    }
  }

  const getProviderIcon = (provider: string) => {
    switch (provider) {
      case 'GMAIL':
        return <Mail className="h-5 w-5 text-red-500" />
      case 'OUTLOOK':
        return <Mail className="h-5 w-5 text-blue-500" />
      case 'IMAP':
        return <Mail className="h-5 w-5 text-gray-500" />
      default:
        return <Mail className="h-5 w-5 text-gray-400" />
    }
  }

  const getProviderStatus = (account: ConnectedAccount) => {
    if (account.expiresAt && new Date(account.expiresAt) < new Date()) {
      return { status: 'expired', color: 'bg-red-100 text-red-800' }
    }
    return { status: 'active', color: 'bg-green-100 text-green-800' }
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
      {/* Connected Accounts */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Verbundene E-Mail-Konten
          </CardTitle>
        </CardHeader>
        <CardContent>
          {accounts.length === 0 ? (
            <div className="text-center py-8">
              <Mail className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Keine Konten verbunden
              </h3>
              <p className="text-gray-600 mb-4">
                Verbinden Sie Ihre E-Mail-Konten, um mit der intelligenten Klassifikation zu beginnen.
              </p>
              <Link href="/connect">
                <Button>Konten verbinden</Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {accounts.map((account) => {
                const status = getProviderStatus(account)
                return (
                  <div
                    key={account.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      {getProviderIcon(account.provider)}
                      <div>
                        <h3 className="font-medium text-gray-900">
                          {account.providerLabel}
                        </h3>
                        <p className="text-sm text-gray-600">{account.username}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge className={`text-xs ${status.color}`}>
                            {status.status === 'active' ? 'Aktiv' : 'Abgelaufen'}
                          </Badge>
                          {account.expiresAt && (
                            <span className="text-xs text-gray-500">
                              Läuft ab: {formatDate(account.expiresAt)}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDisconnect(account.id)}
                        disabled={disconnecting === account.id}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        {disconnecting === account.id ? 'Trenne...' : 'Trennen'}
                      </Button>
                    </div>
                  </div>
                )
              })}
              
              <div className="pt-4 border-t">
                <Link href="/connect">
                  <Button variant="outline">
                    <Mail className="h-4 w-4 mr-2" />
                    Weitere Konten verbinden
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* App Settings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            App-Einstellungen
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900">Zeitzone</h3>
              <p className="text-sm text-gray-600">Europa/Zürich</p>
            </div>
            <Button variant="outline" size="sm">
              Ändern
            </Button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900">E-Mail-Überwachung</h3>
              <p className="text-sm text-gray-600">Alle 5 Minuten (IMAP) / Echtzeit (OAuth)</p>
            </div>
            <Button variant="outline" size="sm">
              Konfigurieren
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Privacy & Security */}
      <Card className="bg-blue-50 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-blue-900">
            <Shield className="h-5 w-5" />
            Datenschutz & Sicherheit
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm text-blue-800">
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
              <p>E-Mail-Zugangsdaten werden verschlüsselt gespeichert</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
              <p>E-Mail-Inhalte werden nur temporär für Klassifikation verarbeitet</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
              <p>Antworten werden nur als Entwürfe erstellt, nie automatisch versendet</p>
            </div>
            <div className="flex items-start gap-2">
              <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
              <p>Alle Services laufen in EU/CH-Regionen</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Account Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Konten-Aktionen
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900">Daten exportieren</h3>
              <p className="text-sm text-gray-600">Alle Ihre Daten herunterladen</p>
            </div>
            <Button variant="outline" size="sm">
              Exportieren
            </Button>
          </div>
          
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-gray-900">Konto löschen</h3>
              <p className="text-sm text-gray-600">Alle Daten permanent entfernen</p>
            </div>
            <Button variant="destructive" size="sm">
              Löschen
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
