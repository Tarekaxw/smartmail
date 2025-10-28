import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'

export async function DELETE(request: NextRequest) {
  try {
    // Delete all demo messages
    const deletedMessages = await prisma.messageIndex.deleteMany({
      where: {
        OR: [
          { providerMessageId: { startsWith: 'demo-' } },
          { subject: { contains: 'Demo E-Mail' } }
        ]
      }
    })

    console.log(`🗑️ Deleted ${deletedMessages.count} demo messages`)

    return NextResponse.json({
      success: true,
      message: `Deleted ${deletedMessages.count} demo messages`,
      deletedCount: deletedMessages.count
    })
  } catch (error) {
    console.error('Cleanup error:', error)
    return NextResponse.json(
      { error: 'Cleanup failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
