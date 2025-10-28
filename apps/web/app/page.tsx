import Link from 'next/link'

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-6">
            SmartMail
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            Privacy-First E-Mail Assistant mit KI-Klassifikation
          </p>
          <div className="space-y-4">
            <Link
              href="/inbox"
              className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              Demo starten
            </Link>
            <div className="mt-4">
              <Link
                href="/connect"
                className="inline-block bg-gray-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-gray-700 transition-colors mr-4"
              >
                E-Mail-Konten verbinden
              </Link>
              <Link
                href="/settings"
                className="inline-block bg-gray-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-gray-700 transition-colors"
              >
                Einstellungen
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
