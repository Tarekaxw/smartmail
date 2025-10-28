import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'

export async function GET(request: NextRequest) {
  try {
    // Get all users
    const users = await prisma.user.findMany({
      include: {
        connectedAccounts: true
      }
    })

    // Get all connected accounts
    const accounts = await prisma.connectedAccount.findMany({
      include: {
        user: true
      }
    })

    // Get all messages
    const messages = await prisma.messageIndex.findMany({
      include: {
        user: true
      }
    })

    return NextResponse.json({
      users,
      accounts,
      messages,
      counts: {
        users: users.length,
        accounts: accounts.length,
        messages: messages.length
      }
    })
  } catch (error) {
    console.error('Debug error:', error)
    return NextResponse.json(
      { error: 'Debug failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
