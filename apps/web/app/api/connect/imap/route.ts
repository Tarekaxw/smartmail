import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../auth/[...nextauth]/authOptions'
import { prisma } from '@smartmail/db'
import { encrypt } from '@smartmail/core'
import { ImapFlow } from 'imapflow'

const PROVIDER_CONFIGS = {
  icloud: {
    imapHost: 'imap.mail.me.com',
    imapPort: 993,
    imapSecure: true,
    smtpHost: 'smtp.mail.me.com',
    smtpPort: 587,
    smtpSecure: false,
    label: 'iCloud'
  },
  hostpoint: {
    imapHost: 'imap.mail.hostpoint.ch',
    imapPort: 993,
    imapSecure: true,
    smtpHost: 'asmtp.mail.hostpoint.ch',
    smtpPort: 465,
    smtpSecure: true,
    label: 'Hostpoint'
  }
}

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const { email, password, provider } = await request.json()

    // Validate provider
    if (!['icloud', 'hostpoint'].includes(provider)) {
      return NextResponse.json({ error: 'Invalid provider' }, { status: 400 })
    }

    const config = PROVIDER_CONFIGS[provider as keyof typeof PROVIDER_CONFIGS]

    // Test IMAP connection
    const client = new ImapFlow({
      host: config.imapHost,
      port: config.imapPort,
      secure: config.imapSecure,
      auth: {
        user: email,
        pass: password
      }
    })

    await client.connect()
    await client.logout()

    // Get or create user
    let user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: session.user.email,
          name: 'Unknown User'
        }
      })
    }

    // Check if account already exists
    const existingAccount = await prisma.connectedAccount.findFirst({
      where: {
        userId: user.id,
        provider: 'IMAP',
        username: email
      }
    })

    const encryptedPassword = await encrypt(password)

    if (existingAccount) {
      // Update existing account
      await prisma.connectedAccount.update({
        where: { id: existingAccount.id },
        data: {
          secretEnc: encryptedPassword,
          metaJson: JSON.stringify({
            ...config,
            lastSeenUid: 0
          }),
          isActive: true,
          updatedAt: new Date()
        }
      })
    } else {
      // Create new account
      await prisma.connectedAccount.create({
        data: {
          userId: user.id,
          provider: 'IMAP',
          providerLabel: config.label,
          username: email,
          secretEnc: encryptedPassword,
          scope: 'imap',
          metaJson: JSON.stringify({
            ...config,
            lastSeenUid: 0
          })
        }
      })
    }

    return NextResponse.json({ success: true, provider: config.label })
  } catch (error) {
    console.error('IMAP connection error:', error)
    return NextResponse.json({ 
      error: 'Failed to connect to IMAP. Please check your credentials.' 
    }, { status: 500 })
  }
}
