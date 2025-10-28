import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../../auth/[...nextauth]/authOptions'

export async function POST(request: NextRequest) {
  // Demo mode: Skip authentication for now
  const demoEmail = 'demo@smartmail.com'

  try {
    // Generate OAuth URL for Microsoft
    const msAuthUrl = new URL('https://login.microsoftonline.com/common/oauth2/v2.0/authorize')
    msAuthUrl.searchParams.set('client_id', process.env.MS_CLIENT_ID!)
    msAuthUrl.searchParams.set('response_type', 'code')
    msAuthUrl.searchParams.set('redirect_uri', 'http://localhost:3002/api/oauth/microsoft/callback')
    msAuthUrl.searchParams.set('scope', 'openid email profile https://graph.microsoft.com/Mail.Read https://graph.microsoft.com/Mail.ReadWrite https://graph.microsoft.com/Mail.Send')
    msAuthUrl.searchParams.set('response_mode', 'query')
    msAuthUrl.searchParams.set('state', demoEmail)

    return NextResponse.json({ authUrl: msAuthUrl.toString() })
  } catch (error) {
    console.error('Microsoft OAuth error:', error)
    return NextResponse.json({ error: 'Failed to generate OAuth URL' }, { status: 500 })
  }
}
