import { NextRequest } from 'next/server'
import { prisma } from '@smartmail/db'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const userId = searchParams.get('userId')

  if (!userId) {
    return new Response('Missing userId parameter', { status: 400 })
  }

  // Set up Server-Sent Events
  const stream = new ReadableStream({
    start(controller) {
      const encoder = new TextEncoder()
      
      // Send initial connection message
      const sendEvent = (data: any) => {
        const message = `data: ${JSON.stringify(data)}\n\n`
        controller.enqueue(encoder.encode(message))
      }

      sendEvent({ type: 'connected', message: 'SSE connection established' })

      // Poll for new emails every 10 seconds
      const pollInterval = setInterval(async () => {
        try {
          // Get latest messages for this user
          const messages = await prisma.messageIndex.findMany({
            where: {
              userId: userId,
              isProcessed: false
            },
            orderBy: {
              receivedAt: 'desc'
            },
            take: 5
          })

          if (messages.length > 0) {
            sendEvent({
              type: 'new_emails',
              count: messages.length,
              messages: messages.map(msg => ({
                id: msg.id,
                from: msg.from,
                subject: msg.subject,
                snippet: msg.snippet,
                receivedAt: msg.receivedAt
              }))
            })
          }
        } catch (error) {
          console.error('SSE polling error:', error)
          sendEvent({ type: 'error', message: 'Polling failed' })
        }
      }, 10000) // Poll every 10 seconds

      // Cleanup on disconnect
      request.signal.addEventListener('abort', () => {
        clearInterval(pollInterval)
        controller.close()
      })
    }
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Cache-Control'
    }
  })
}
