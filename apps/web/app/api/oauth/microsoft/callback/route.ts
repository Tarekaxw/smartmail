import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const code = searchParams.get('code')
  const state = searchParams.get('state')
  const error = searchParams.get('error')

  if (error) {
    console.error('Microsoft OAuth error:', error)
    return NextResponse.redirect(new URL('/connect?error=oauth_error', request.url))
  }

  if (!code) {
    console.error('No authorization code received')
    return NextResponse.redirect(new URL('/connect?error=no_code', request.url))
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: process.env.MS_CLIENT_ID!,
        client_secret: process.env.MS_CLIENT_SECRET!,
        code,
        grant_type: 'authorization_code',
            redirect_uri: 'http://localhost:3002/api/oauth/microsoft/callback',
        scope: 'openid email profile https://graph.microsoft.com/Mail.Read https://graph.microsoft.com/Mail.ReadWrite https://graph.microsoft.com/Mail.Send',
      }),
    })

    if (!tokenResponse.ok) {
      console.error('Token exchange failed:', await tokenResponse.text())
      return NextResponse.redirect(new URL('/connect?error=token_exchange_failed', request.url))
    }

    const tokens = await tokenResponse.json()
    
    // Get user info
    const userResponse = await fetch('https://graph.microsoft.com/v1.0/me', {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`,
      },
    })

    if (!userResponse.ok) {
      console.error('User info fetch failed:', await userResponse.text())
      return NextResponse.redirect(new URL('/connect?error=user_info_failed', request.url))
    }

    const userInfo = await userResponse.json()

    // TODO: Store tokens and user info in database
    console.log('Microsoft OAuth successful:', {
      email: userInfo.mail || userInfo.userPrincipalName,
      name: userInfo.displayName,
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
    })

    return NextResponse.redirect(new URL('/inbox?connected=microsoft', request.url))
  } catch (error) {
    console.error('Microsoft OAuth callback error:', error)
    return NextResponse.redirect(new URL('/connect?error=callback_error', request.url))
  }
}