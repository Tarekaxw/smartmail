import { EmailList } from '@/components/email/email-list'
import { Sidebar } from '@/components/layout/sidebar'
import { InboxClient } from './inbox-client'
import { EmailDetail } from '@/components/email/email-detail'

async function getEmails() {
  try {
    const response = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/emails`, {
      cache: 'no-store'
    })
    
    if (!response.ok) {
      throw new Error('Failed to fetch emails')
    }
    
    const data = await response.json()
    return data.messages || []
  } catch (error) {
    console.error('Error fetching emails:', error)
    return []
  }
}

export default async function InboxPage() {
  const emails = await getEmails()

  return (
    <div className="h-screen flex bg-gray-50">
      <Sidebar />
      <InboxClient emails={emails} />
    </div>
  )
}
