import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Get messages from database
    const messages = await prisma.messageIndex.findMany({
      orderBy: {
        receivedAt: 'desc'
      },
      take: limit,
      skip: offset,
      include: {
        user: true
      }
    })

    // Transform to UI format
    const formattedMessages = messages.map(msg => ({
      id: msg.id,
      from: msg.from,
      subject: msg.subject,
      snippet: msg.snippet || '',
      receivedAt: msg.receivedAt ? new Date(msg.receivedAt).toISOString() : new Date().toISOString(),
      labels: msg.labels ? msg.labels.split(',').filter(Boolean) : [],
      confidence: msg.confidence || 0,
      draftCreated: msg.draftCreated,
      isUnread: !msg.isProcessed,
      provider: msg.provider,
      providerMessageId: msg.providerMessageId,
      aiLabel: msg.labels && !msg.labels.includes('UNREAD') && !msg.labels.includes('IMPORTANT') && !msg.labels.includes('CATEGORY_PERSONAL') && !msg.labels.includes('INBOX') ? msg.labels : undefined
    }))

    return NextResponse.json({
      messages: formattedMessages,
      total: messages.length,
      hasMore: messages.length === limit
    })
  } catch (error) {
    console.error('Error fetching emails:', error)
    return NextResponse.json(
      { error: 'Failed to fetch emails' },
      { status: 500 }
    )
  }
}
