import { ConnectClient } from './connect-client'
import { Sidebar } from '@/components/layout/sidebar'

export default function ConnectPage() {
  return (
    <div className="h-screen flex bg-gray-50">
      <Sidebar />
      <div className="flex-1 p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">E-Mail-Konten verbinden</h1>
          <p className="text-gray-600 mt-2">
            Verbinden Sie Ihre E-Mail-Konten für intelligente Klassifikation und Antwortentwürfe
          </p>
        </div>
        
        <ConnectClient />
      </div>
    </div>
  )
}
