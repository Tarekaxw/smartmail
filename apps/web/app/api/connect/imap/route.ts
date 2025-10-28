import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../auth/[...nextauth]/authOptions'
import { prisma } from '@smartmail/db'
import { encrypt } from '@smartmail/core'

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const formData = await request.formData()
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const provider = formData.get('provider') as string
    const imapHost = formData.get('imapHost') as string
    const imapPort = parseInt(formData.get('imapPort') as string)
    const imapSecure = formData.get('imapSecure') === 'true'
    const smtpHost = formData.get('smtpHost') as string
    const smtpPort = parseInt(formData.get('smtpPort') as string)
    const smtpSecure = formData.get('smtpSecure') === 'true'

    if (!email || !password || !provider) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Get user
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Encrypt credentials
    const credentials = {
      username: email,
      password: password,
      config: {
        imapHost,
        imapPort,
        imapSecure,
        smtpHost,
        smtpPort,
        smtpSecure,
        lastSeenUid: 0
      }
    }

    const encryptedCredentials = encrypt(JSON.stringify(credentials), process.env.ENCRYPTION_KEY!)

    // Create connected account
    await prisma.connectedAccount.create({
      data: {
        userId: user.id,
        provider: 'IMAP',
        providerLabel: provider,
        username: email,
        secretEnc: encryptedCredentials,
        scope: 'imap',
        metaJson: {
          imapHost,
          imapPort,
          imapSecure,
          smtpHost,
          smtpPort,
          smtpSecure,
          lastSeenUid: 0
        }
      }
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('IMAP connection error:', error)
    return NextResponse.json({ error: 'Failed to connect IMAP account' }, { status: 500 })
  }
}
