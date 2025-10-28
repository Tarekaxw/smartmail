import { prisma } from '@smartmail/db'

async function main() {
  console.log('Seeding database...')
  
  // Create a test user
  const user = await prisma.user.upsert({
    where: { email: 'test@smartmail.com' },
    update: {},
    create: {
      email: 'test@smartmail.com',
      name: 'Test User',
      timeZone: 'Europe/Zurich'
    }
  })

  console.log('Created user:', user.email)
  console.log('Seeding completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

