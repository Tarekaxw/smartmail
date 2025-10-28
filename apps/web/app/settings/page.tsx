import { SettingsClient } from './settings-client'

export default function SettingsPage() {
  // Demo accounts for testing
  const demoAccounts = [
    {
      id: '1',
      provider: 'GMAIL',
      providerLabel: 'Gmail',
      username: 'demo@gmail.com',
      isActive: true,
      expiresAt: null
    },
    {
      id: '2',
      provider: 'IMAP',
      providerLabel: 'iCloud',
      username: 'demo@icloud.com',
      isActive: true,
      expiresAt: null
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Einstellungen</h1>
          <p className="text-gray-600 mt-2">
            Verwalten Sie Ihre verbundenen E-Mail-Konten und App-Einstellungen
          </p>
        </div>
        
        <SettingsClient accounts={demoAccounts} />
      </div>
    </div>
  )
}
