import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'

export async function POST(request: NextRequest) {
  try {
    console.log('Fixing processed status for all messages...')

    // Get all messages
    const allMessages = await prisma.messageIndex.findMany()
    
    console.log(`Total messages: ${allMessages.length}`)
    console.log(`First message isProcessed: ${allMessages[0]?.isProcessed}`)
    console.log(`First message labels: ${allMessages[0]?.labels}`)

    let updatedCount = 0

    // Update each message individually
    for (const message of allMessages) {
      try {
        await prisma.messageIndex.update({
          where: { id: message.id },
          data: {
            isProcessed: false
          }
        })
        updatedCount++
        console.log(`Updated message ${message.id}: ${message.subject}`)
      } catch (error) {
        console.error(`Error updating message ${message.id}:`, error)
      }
    }

    console.log(`Updated ${updatedCount} messages`)

    return NextResponse.json({
      success: true,
      message: `Updated ${updatedCount} messages`,
      updatedCount
    })
  } catch (error) {
    console.error('Fix error:', error)
    return NextResponse.json(
      { error: 'Fix failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
