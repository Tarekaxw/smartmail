import { MessageDetailClient } from './message-detail-client'
import { Sidebar } from '@/components/layout/sidebar'
import { prisma } from '@smartmail/db'

interface MessagePageProps {
  params: {
    id: string
  }
}

async function getMessage(id: string) {
  try {
    const message = await prisma.messageIndex.findUnique({
      where: { id },
      include: {
        user: true
      }
    })

    if (!message) {
      return null
    }

    return {
      id: message.id,
      from: message.from,
      subject: message.subject,
      snippet: message.snippet,
      receivedAt: message.receivedAt ? new Date(message.receivedAt) : new Date(),
      labels: message.labels ? message.labels.split(',').filter(Boolean) : [],
      confidence: message.confidence || 0,
      draftCreated: message.draftCreated || false,
      provider: message.provider,
      providerMessageId: message.providerMessageId
    }
  } catch (error) {
    console.error('Error fetching message:', error)
    return null
  }
}

export default async function MessagePage({ params }: MessagePageProps) {
  const message = await getMessage(params.id)

  if (!message) {
    return (
      <div className="h-screen flex bg-gray-50">
        <Sidebar />
        <div className="flex-1 p-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">E-Mail nicht gefunden</h1>
            <p className="text-gray-600">Die angeforderte E-Mail konnte nicht gefunden werden.</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-screen flex bg-gray-50">
      <Sidebar />
      <div className="flex-1 p-8">
        <MessageDetailClient message={message} />
      </div>
    </div>
  )
}
