import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'
import { createGmailService } from '@smartmail/core'

export async function GET(request: NextRequest) {
  try {
    // Get the first Gmail account
    const account = await prisma.connectedAccount.findFirst({
      where: {
        provider: 'GMAIL',
        isActive: true
      },
      include: {
        user: true
      }
    })

    if (!account) {
      return NextResponse.json({ error: 'No Gmail account found' })
    }

    console.log('Testing Gmail account:', account.user.email)
    console.log('Account data:', {
      id: account.id,
      provider: account.provider,
      username: account.username,
      hasSecret: !!account.secretEnc,
      hasMeta: !!account.metaJson,
      expiresAt: account.expiresAt
    })

    try {
      const gmailService = await createGmailService(account.secretEnc, account.metaJson)
      
      // Test getting messages
      const messageList = await gmailService.getMessages(5)
      
      return NextResponse.json({
        success: true,
        account: {
          email: account.user.email,
          provider: account.provider
        },
        messageList,
        messageCount: messageList.messages?.length || 0
      })
    } catch (gmailError) {
      console.error('Gmail API error:', gmailError)
      return NextResponse.json({
        success: false,
        error: gmailError.message,
        account: {
          email: account.user.email,
          provider: account.provider
        }
      })
    }
  } catch (error) {
    console.error('Debug error:', error)
    return NextResponse.json(
      { error: 'Debug failed', details: error.message },
      { status: 500 }
    )
  }
}
