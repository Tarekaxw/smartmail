import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@smartmail/db'
import { encrypt } from '@smartmail/core'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')

  if (error) {
    console.error('Google OAuth error:', error)
    return NextResponse.redirect(new URL('/connect?error=oauth_error&details=' + encodeURIComponent(error), request.url))
  }

  if (!code) {
    console.error('No authorization code received')
    return NextResponse.redirect(new URL('/connect?error=no_code', request.url))
  }

  console.log('Google OAuth callback received:', { code: code.substring(0, 10) + '...', state })

  try {
    // Exchange code for access token
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        code,
        grant_type: 'authorization_code',
            redirect_uri: 'http://localhost:3000/api/oauth/google/callback',
      }),
    })

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text()
      console.error('Token exchange failed:', errorText)
      return NextResponse.redirect(new URL('/connect?error=token_exchange_failed&details=' + encodeURIComponent(errorText), request.url))
    }

    const tokens = await tokenResponse.json()
    
    // Get user info
    const userResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
      },
    })

    if (!userResponse.ok) {
      console.error('User info fetch failed:', await userResponse.text())
      return NextResponse.redirect(new URL('/connect?error=user_info_failed', request.url))
    }

    const userInfo = await userResponse.json()

    // Store tokens and user info in database
    try {
      
      // Find or create user
      let user = await prisma.user.findUnique({
        where: { email: userInfo.email }
      })
      
      if (!user) {
        user = await prisma.user.create({
          data: {
            email: userInfo.email,
            name: userInfo.name,
          }
        })
      }
      
      // Store or update connected account
      const encryptedRefreshToken = encrypt(tokens.refresh_token)
      const metaJson = JSON.stringify({
        accessToken: tokens.access_token,
        expiresAt: new Date(Date.now() + (tokens.expires_in * 1000)).toISOString(),
        scope: 'gmail.readonly gmail.modify gmail.compose'
      })
      
      // Check if account already exists
      const existingAccount = await prisma.connectedAccount.findFirst({
        where: {
          userId: user.id,
          provider: 'GMAIL'
        }
      })

      if (existingAccount) {
        // Update existing account
        await prisma.connectedAccount.update({
          where: { id: existingAccount.id },
          data: {
            secretEnc: encryptedRefreshToken,
            metaJson,
            expiresAt: new Date(Date.now() + (tokens.expires_in * 1000)),
            isActive: true,
            updatedAt: new Date()
          }
        })
      } else {
        // Create new account
        await prisma.connectedAccount.create({
          data: {
            userId: user.id,
            provider: 'GMAIL',
            providerLabel: 'Gmail',
            username: userInfo.email,
            secretEnc: encryptedRefreshToken,
            scope: 'gmail.readonly gmail.modify gmail.compose',
            expiresAt: new Date(Date.now() + (tokens.expires_in * 1000)),
            metaJson,
            isActive: true
          }
        })
      }
      
      console.log('Google OAuth successful and stored:', {
        email: userInfo.email,
        name: userInfo.name,
        userId: user.id
      })
    } catch (dbError) {
      console.error('Database error:', dbError)
      // Continue anyway - user can still use the app
    }

    return NextResponse.redirect(new URL('/inbox?connected=google', request.url))
  } catch (error) {
    console.error('Google OAuth callback error:', error)
    return NextResponse.redirect(new URL('/connect?error=callback_error', request.url))
  }
}