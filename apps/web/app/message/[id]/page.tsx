import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import { authOptions } from '../../api/auth/[...nextauth]/authOptions'
import { prisma } from '@smartmail/db'
import { MessageDetailClient } from './message-detail-client'

interface MessagePageProps {
  params: {
    id: string
  }
}

export default async function MessagePage({ params }: MessagePageProps) {
  const session = await getServerSession(authOptions)
  
  if (!session?.user?.email) {
    redirect('/api/auth/signin')
  }

  // Get message
  const message = await prisma.messageIndex.findFirst({
    where: {
      id: params.id,
      user: {
        email: session.user.email
      }
    }
  })

  if (!message) {
    redirect('/inbox')
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <MessageDetailClient message={message} />
      </div>
    </div>
  )
}
