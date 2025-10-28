import { Worker } from 'bullmq'
import { redis } from '@smartmail/core'
import { processors, QUEUE_NAMES } from '@smartmail/core'

console.log('🚀 Starting SmartMail Worker Service...')

// Create workers for each queue
const workers = [
  new Worker(QUEUE_NAMES.EMAIL_SYNC, processors.emailSync, {
    connection: redis,
    concurrency: 5,
  }),
  new Worker(QUEUE_NAMES.EMAIL_CLASSIFY, processors.emailClassify, {
    connection: redis,
    concurrency: 10,
  }),
  new Worker(QUEUE_NAMES.EMAIL_DRAFT, processors.emailDraft, {
    connection: redis,
    concurrency: 5,
  }),
  new Worker(QUEUE_NAMES.GMAIL_DELTA, processors.gmailDelta, {
    connection: redis,
    concurrency: 3,
  }),
]

// Worker event handlers
workers.forEach((worker, index) => {
  const queueName = Object.values(QUEUE_NAMES)[index]
  
  worker.on('ready', () => {
    console.log(`✅ Worker ready for queue: ${queueName}`)
  })

  worker.on('active', (job) => {
    console.log(`🔄 Processing job ${job.id} in queue ${queueName}`)
  })

  worker.on('completed', (job) => {
    console.log(`✅ Job ${job.id} completed in queue ${queueName}`)
  })

  worker.on('failed', (job, err) => {
    console.error(`❌ Job ${job?.id} failed in queue ${queueName}:`, err.message)
  })

  worker.on('error', (err) => {
    console.error(`❌ Worker error in queue ${queueName}:`, err)
  })
})

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('🛑 Shutting down workers...')
  
  await Promise.all(workers.map(worker => worker.close()))
  
  console.log('✅ All workers stopped')
  process.exit(0)
})

process.on('SIGTERM', async () => {
  console.log('🛑 Received SIGTERM, shutting down workers...')
  
  await Promise.all(workers.map(worker => worker.close()))
  
  console.log('✅ All workers stopped')
  process.exit(0)
})

console.log('🎯 SmartMail Worker Service is running!')
console.log('📊 Monitoring queues:', Object.values(QUEUE_NAMES))
