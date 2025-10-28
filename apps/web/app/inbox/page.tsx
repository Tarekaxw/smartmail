import { InboxClient } from './inbox-client'

export default function InboxPage() {
  // Demo messages for testing
  const demoMessages = [
    {
      id: '1',
      from: 'support@example.com',
      subject: 'Ihr Support-Ticket wurde bearbeitet',
      snippet: 'Vielen Dank für Ihre Anfrage. Wir haben Ihr Problem gelöst...',
      receivedAt: new Date('2024-01-15T10:30:00'),
      labels: ['Support'],
      confidence: 0.95,
      draftCreated: true
    },
    {
      id: '2',
      from: 'bewerbung@company.com',
      subject: 'Bewerbung als Software Engineer',
      snippet: 'Sehr geehrte Damen und Herren, ich bewerbe mich um die Position...',
      receivedAt: new Date('2024-01-14T14:20:00'),
      labels: ['Bewerbung'],
      confidence: 0.88,
      draftCreated: true
    },
    {
      id: '3',
      from: 'newsletter@tech.com',
      subject: 'Weekly Tech News - AI Updates',
      snippet: 'Diese Woche in der Tech-Welt: Neue KI-Entwicklungen...',
      receivedAt: new Date('2024-01-13T09:15:00'),
      labels: ['Newsletter'],
      confidence: 0.92,
      draftCreated: false
    }
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Inbox</h1>
          <p className="text-gray-600 mt-2">
            Ihre E-Mails werden automatisch klassifiziert und Antwortentwürfe erstellt
          </p>
        </div>
        
        <InboxClient initialMessages={demoMessages} />
      </div>
    </div>
  )
}
