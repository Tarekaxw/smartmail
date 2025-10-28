import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  try {
    // This would be called by a cron job or external service
    const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/emails/poll`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    })

    const data = await response.json()
    
    return NextResponse.json({
      success: true,
      message: 'Cron job executed successfully',
      result: data
    })
  } catch (error) {
    console.error('Cron job error:', error)
    return NextResponse.json(
      { error: 'Cron job failed' },
      { status: 500 }
    )
  }
}
