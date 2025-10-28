import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'
import { emailClassifyQueue } from '@smartmail/core'

export async function POST(request: NextRequest) {
  try {
    console.log('Starting AI classification for existing emails...')

    // Get all unprocessed messages
    const messages = await prisma.messageIndex.findMany({
      where: {
        isProcessed: {
          not: true
        }
      },
      take: 5 // Process only first 5 for testing
    })

    console.log(`Found ${messages.length} unprocessed messages`)

    let classifiedCount = 0

    // Queue each message for AI classification
    for (const message of messages) {
      try {
        await emailClassifyQueue.add('classify-email', {
          messageId: message.id,
          userId: message.userId,
          content: message.snippet || '',
          subject: message.subject || '',
          from: message.from || ''
        })

        classifiedCount++
        console.log(`✅ Queued message ${message.id} for classification`)
      } catch (error) {
        console.error(`❌ Error queuing message ${message.id}:`, error)
      }
    }

    return NextResponse.json({
      success: true,
      message: `Queued ${classifiedCount} messages for AI classification`,
      classifiedCount
    })
  } catch (error) {
    console.error('Classification error:', error)
    return NextResponse.json(
      { error: 'Classification failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}