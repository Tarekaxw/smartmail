import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'
import { createGmailService } from '@smartmail/core'

export async function POST(request: NextRequest) {
  try {
    // Get all active Gmail accounts
    const gmailAccounts = await prisma.connectedAccount.findMany({
      where: {
        provider: 'GMAIL',
        isActive: true,
        expiresAt: {
          gt: new Date() // Not expired
        }
      },
      include: {
        user: true
      }
    })

    console.log(`Found ${gmailAccounts.length} active Gmail accounts`)

    for (const account of gmailAccounts) {
      try {
        const gmailService = await createGmailService(account.secretEnc, account.metaJson)
        
        // Get all messages (not just unread)
        const messageList = await gmailService.getMessages(20)
        
        console.log(`Found ${messageList.messages.length} unread messages for ${account.user.email}`)
        console.log('Message list:', JSON.stringify(messageList, null, 2))

        for (const messageRef of messageList.messages) {
          try {
            // Check if message already exists
            const existingMessage = await prisma.messageIndex.findUnique({
              where: {
                userId_provider_providerMessageId: {
                  userId: account.userId,
                  provider: 'GMAIL',
                  providerMessageId: messageRef.id
                }
              }
            })

            if (existingMessage) {
              continue // Skip if already processed
            }

            // Get full message details
            const message = await gmailService.getMessage(messageRef.id)
            const headers = await gmailService.getMessageHeaders(message)

            // Store message in database
            await prisma.messageIndex.create({
              data: {
                userId: account.userId,
                provider: 'GMAIL',
                providerMessageId: messageRef.id,
                threadId: messageRef.threadId,
                from: headers.from,
                subject: headers.subject,
                snippet: message.snippet,
                receivedAt: message.internalDate ? new Date(parseInt(message.internalDate)) : new Date(),
                labels: message.labelIds.join(','),
                isProcessed: false,
                draftCreated: false
              }
            })

            console.log(`Stored message: ${headers.subject} from ${headers.from}`)
          } catch (messageError) {
            console.error(`Error processing message ${messageRef.id}:`, messageError)
          }
        }
      } catch (accountError) {
        console.error(`Error syncing account ${account.user.email}:`, accountError)
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: `Synced ${gmailAccounts.length} Gmail accounts` 
    })
  } catch (error) {
    console.error('Email sync error:', error)
    return NextResponse.json(
      { error: 'Failed to sync emails' },
      { status: 500 }
    )
  }
}
