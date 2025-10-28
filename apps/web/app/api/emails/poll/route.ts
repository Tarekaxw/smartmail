import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'
import { createGmailService } from '@smartmail/core'

export async function POST(request: NextRequest) {
  try {
    console.log('Starting email polling...')

    // Get all active Gmail accounts
    const gmailAccounts = await prisma.connectedAccount.findMany({
      where: {
        provider: 'GMAIL',
        isActive: true
        // Temporarily remove expiresAt check for debugging
      },
      include: {
        user: true
      }
    })

    console.log(`Found ${gmailAccounts.length} active Gmail accounts`)

    let totalNewEmails = 0

    // Direct Gmail API integration (bypass BullMQ for now)
    for (const account of gmailAccounts) {
      try {
        console.log(`📧 Fetching emails directly for ${account.user.email}...`)
        
        // Create Gmail service
        const gmailService = await createGmailService(account.secretEnc, account.metaJson)
        
        // Get recent messages (last 20)
        const messageList = await gmailService.getMessages(20)
        
        console.log(`📧 Found ${messageList.messages?.length || 0} recent messages for ${account.user.email}`)

        if (messageList.messages && messageList.messages.length > 0) {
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
                  threadId: message.threadId,
                  from: headers.from,
                  subject: headers.subject,
                  snippet: message.snippet,
                  receivedAt: message.internalDate ? new Date(parseInt(message.internalDate)) : new Date(),
                  labels: message.labelIds.join(','),
                  isProcessed: false,
                  draftCreated: false
                }
              })

              totalNewEmails++
              console.log(`✅ Stored real Gmail message: ${headers.subject} from ${headers.from}`)
            } catch (messageError) {
              console.error(`❌ Error processing message ${messageRef.id}:`, messageError)
            }
          }
        } else {
          console.log(`📭 No new messages found for ${account.user.email}`)
        }
      } catch (accountError) {
        console.error(`❌ Error fetching emails for ${account.user.email}:`, accountError)
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: `Polled ${gmailAccounts.length} accounts, found ${totalNewEmails} new emails`,
      newEmails: totalNewEmails
    })
  } catch (error) {
    console.error('❌ Email polling error:', error)
    return NextResponse.json(
      { error: 'Failed to poll emails' },
      { status: 500 }
    )
  }
}