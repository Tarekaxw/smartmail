import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../../[...nextauth]/authOptions'

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions)
  
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    // Generate OAuth URL for Microsoft
    const msAuthUrl = new URL(`https://login.microsoftonline.com/${process.env.MS_TENANT_ID}/oauth2/v2.0/authorize`)
    msAuthUrl.searchParams.set('client_id', process.env.MS_CLIENT_ID!)
    msAuthUrl.searchParams.set('response_type', 'code')
    msAuthUrl.searchParams.set('redirect_uri', process.env.MS_REDIRECT_URI!)
    msAuthUrl.searchParams.set('scope', 'openid email profile https://graph.microsoft.com/Mail.Read https://graph.microsoft.com/Mail.ReadWrite')
    msAuthUrl.searchParams.set('response_mode', 'query')
    msAuthUrl.searchParams.set('state', session.user.email)

    return NextResponse.json({ authUrl: msAuthUrl.toString() })
  } catch (error) {
    console.error('Microsoft OAuth error:', error)
    return NextResponse.json({ error: 'Failed to generate OAuth URL' }, { status: 500 })
  }
}
