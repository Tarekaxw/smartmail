"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.processors = exports.queues = exports.gmailDeltaProcessor = exports.emailDraftProcessor = exports.emailClassifyProcessor = exports.emailSyncProcessor = exports.gmailDeltaQueue = exports.emailDraftQueue = exports.emailClassifyQueue = exports.emailSyncQueue = exports.QUEUE_NAMES = void 0;
const bullmq_1 = require("bullmq");
const redis_1 = require("./redis");
const db_1 = require("@smartmail/db");
const gmail_1 = require("./providers/gmail");
const llm_1 = require("./llm");
// Queue names
exports.QUEUE_NAMES = {
    EMAIL_SYNC: 'email-sync',
    EMAIL_CLASSIFY: 'email-classify',
    EMAIL_DRAFT: 'email-draft',
    GMAIL_DELTA: 'gmail-delta',
    GMAIL_BACKFILL: 'gmail-backfill'
};
// Create queues
exports.emailSyncQueue = new bullmq_1.Queue(exports.QUEUE_NAMES.EMAIL_SYNC, {
    connection: redis_1.redis,
    defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 50,
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 2000,
        },
    },
});
exports.emailClassifyQueue = new bullmq_1.Queue(exports.QUEUE_NAMES.EMAIL_CLASSIFY, {
    connection: redis_1.redis,
    defaultJobOptions: {
        removeOnComplete: 50,
        removeOnFail: 25,
        attempts: 2,
        backoff: {
            type: 'exponential',
            delay: 1000,
        },
    },
});
exports.emailDraftQueue = new bullmq_1.Queue(exports.QUEUE_NAMES.EMAIL_DRAFT, {
    connection: redis_1.redis,
    defaultJobOptions: {
        removeOnComplete: 50,
        removeOnFail: 25,
        attempts: 2,
        backoff: {
            type: 'exponential',
            delay: 1000,
        },
    },
});
exports.gmailDeltaQueue = new bullmq_1.Queue(exports.QUEUE_NAMES.GMAIL_DELTA, {
    connection: redis_1.redis,
    defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 50,
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 2000,
        },
    },
});
// Queue processors
const emailSyncProcessor = async (job) => {
    const { accountId, userId, provider, maxResults = 20 } = job.data;
    console.log(`🔄 Processing email sync job for account ${accountId}`);
    try {
        // Get account details
        const account = await db_1.prisma.connectedAccount.findUnique({
            where: { id: accountId },
            include: { user: true }
        });
        if (!account) {
            throw new Error(`Account ${accountId} not found`);
        }
        if (provider === 'GMAIL') {
            const gmailService = await (0, gmail_1.createGmailService)(account.secretEnc, account.metaJson);
            // Get recent messages
            const messageList = await gmailService.getMessages(maxResults);
            console.log(`📧 Found ${messageList.messages?.length || 0} messages for ${account.user.email}`);
            if (messageList.messages) {
                for (const messageRef of messageList.messages) {
                    try {
                        // Check if message already exists
                        const existingMessage = await db_1.prisma.messageIndex.findUnique({
                            where: {
                                userId_provider_providerMessageId: {
                                    userId: account.userId,
                                    provider: 'GMAIL',
                                    providerMessageId: messageRef.id
                                }
                            }
                        });
                        if (existingMessage) {
                            continue; // Skip if already processed
                        }
                        // Get full message details
                        const message = await gmailService.getMessage(messageRef.id);
                        const headers = await gmailService.getMessageHeaders(message);
                        // Store message in database
                        const newMessage = await db_1.prisma.messageIndex.create({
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
                        });
                        // Queue for AI classification
                        await exports.emailClassifyQueue.add('classify-email', {
                            messageId: newMessage.id,
                            userId: account.userId,
                            content: message.snippet,
                            subject: headers.subject,
                            from: headers.from
                        });
                        console.log(`✅ Stored and queued message: ${headers.subject}`);
                    }
                    catch (messageError) {
                        console.error(`❌ Error processing message ${messageRef.id}:`, messageError);
                    }
                }
            }
        }
        console.log(`✅ Email sync completed for account ${accountId}`);
    }
    catch (error) {
        console.error(`❌ Email sync failed for account ${accountId}:`, error);
        throw error;
    }
};
exports.emailSyncProcessor = emailSyncProcessor;
const emailClassifyProcessor = async (job) => {
    const { messageId, userId, content, subject, from } = job.data;
    console.log(`🤖 Processing email classification for message ${messageId}`);
    try {
        // Try AI classification first, fallback to simple classification
        let label = 'Unklar';
        let confidence = 0.5;
        try {
            // AI classification
            const classification = await (0, llm_1.classifyEmail)(from, subject, content);
            label = classification.label;
            confidence = classification.confidence;
            console.log(`🧠 AI classified: ${subject} -> ${label} (${confidence})`);
        }
        catch (aiError) {
            console.log(`⚠️ AI classification failed, using fallback: ${aiError}`);
            // Fallback: Basic keyword-based classification
            const subjectLower = subject.toLowerCase();
            const contentLower = content.toLowerCase();
            if (subjectLower.includes('rechnung') || subjectLower.includes('invoice') || contentLower.includes('€') || contentLower.includes('$')) {
                label = 'Rechnung';
                confidence = 0.8;
            }
            else if (subjectLower.includes('newsletter') || contentLower.includes('unsubscribe') || contentLower.includes('abmelden')) {
                label = 'Newsletter';
                confidence = 0.7;
            }
            else if (subjectLower.includes('bewerbung') || subjectLower.includes('application') || subjectLower.includes('cv')) {
                label = 'Bewerbung';
                confidence = 0.8;
            }
            else if (subjectLower.includes('support') || subjectLower.includes('help') || subjectLower.includes('hilfe')) {
                label = 'Support';
                confidence = 0.7;
            }
            else if (from.includes('@gmail.com') || from.includes('@outlook.com') || from.includes('@yahoo.com')) {
                label = 'Privat';
                confidence = 0.6;
            }
        }
        // Update message with classification
        await db_1.prisma.messageIndex.update({
            where: { id: messageId },
            data: {
                isProcessed: true,
                labels: label,
                confidence: confidence
            }
        });
        // Queue for draft generation
        await exports.emailDraftQueue.add('generate-draft', {
            messageId,
            userId,
            replyTo: from,
            subject: `Re: ${subject}`,
            content: content
        });
        console.log(`✅ Email classified: ${subject} -> ${label} (${confidence})`);
    }
    catch (error) {
        console.error(`❌ Email classification failed for ${messageId}:`, error);
        throw error;
    }
};
exports.emailClassifyProcessor = emailClassifyProcessor;
const emailDraftProcessor = async (job) => {
    const { messageId, userId, replyTo, subject, content } = job.data;
    console.log(`✍️ Processing email draft generation for message ${messageId}`);
    try {
        // Get the classification from the message
        const message = await db_1.prisma.messageIndex.findUnique({
            where: { id: messageId }
        });
        if (!message) {
            throw new Error(`Message ${messageId} not found`);
        }
        let draft = '';
        const label = message.labels || 'Unklar';
        try {
            // Try AI draft generation first
            draft = await (0, llm_1.generateDraft)(replyTo, subject, content, label);
            console.log(`🧠 AI generated draft for: ${subject}`);
        }
        catch (aiError) {
            console.log(`⚠️ AI draft generation failed, using fallback: ${aiError}`);
            // Fallback: Simple draft generation
            switch (label) {
                case 'Rechnung':
                    draft = `Hallo,\n\nvielen Dank für Ihre Rechnung. Ich werde diese zeitnah bearbeiten.\n\nMit freundlichen Grüßen`;
                    break;
                case 'Newsletter':
                    draft = `Hallo,\n\nvielen Dank für den Newsletter. Ich werde ihn gerne lesen.\n\nMit freundlichen Grüßen`;
                    break;
                case 'Bewerbung':
                    draft = `Hallo,\n\nvielen Dank für Ihre Bewerbung. Wir werden uns zeitnah bei Ihnen melden.\n\nMit freundlichen Grüßen`;
                    break;
                case 'Support':
                    draft = `Hallo,\n\nvielen Dank für Ihre Anfrage. Wir werden uns zeitnah um Ihr Anliegen kümmern.\n\nMit freundlichen Grüßen`;
                    break;
                case 'Privat':
                    draft = `Hallo,\n\nvielen Dank für Ihre E-Mail. Ich werde mich zeitnah bei Ihnen melden.\n\nLiebe Grüße`;
                    break;
                default:
                    draft = `Hallo,\n\nvielen Dank für Ihre E-Mail. Ich werde mich zeitnah bei Ihnen melden.\n\nMit freundlichen Grüßen`;
            }
        }
        // Update message with draft
        await db_1.prisma.messageIndex.update({
            where: { id: messageId },
            data: {
                draftCreated: true,
                // Store draft in a separate field (we'll need to add this to the schema)
                // For now, we'll use the snippet field to store the draft
                snippet: `${message.snippet}\n\n--- DRAFT ---\n${draft}`
            }
        });
        console.log(`✅ Draft generated for: ${subject}`);
    }
    catch (error) {
        console.error(`❌ Draft generation failed for ${messageId}:`, error);
        throw error;
    }
};
exports.emailDraftProcessor = emailDraftProcessor;
const gmailDeltaProcessor = async (job) => {
    const { accountId, userId, historyId } = job.data;
    console.log(`🔄 Processing Gmail delta for account ${accountId}, historyId: ${historyId}`);
    try {
        // Get account details
        const account = await db_1.prisma.connectedAccount.findUnique({
            where: { id: accountId },
            include: { user: true }
        });
        if (!account) {
            throw new Error(`Account ${accountId} not found`);
        }
        const gmailService = await (0, gmail_1.createGmailService)(account.secretEnc, account.metaJson);
        // Get history changes
        const history = await gmailService.getHistory(historyId);
        console.log(`📧 Found ${history.history?.length || 0} history changes`);
        if (history.history) {
            for (const historyItem of history.history) {
                // Process messagesAdded
                if (historyItem.messagesAdded) {
                    for (const messageAdded of historyItem.messagesAdded) {
                        const messageId = messageAdded.message?.id;
                        if (messageId) {
                            // Queue individual message processing
                            await exports.emailSyncQueue.add('process-message', {
                                accountId,
                                userId,
                                provider: 'GMAIL',
                                maxResults: 1
                            });
                        }
                    }
                }
            }
        }
        console.log(`✅ Gmail delta processed for account ${accountId}`);
    }
    catch (error) {
        console.error(`❌ Gmail delta failed for account ${accountId}:`, error);
        throw error;
    }
};
exports.gmailDeltaProcessor = gmailDeltaProcessor;
// Export all queues and processors
exports.queues = {
    emailSync: exports.emailSyncQueue,
    emailClassify: exports.emailClassifyQueue,
    emailDraft: exports.emailDraftQueue,
    gmailDelta: exports.gmailDeltaQueue,
};
exports.processors = {
    emailSync: exports.emailSyncProcessor,
    emailClassify: exports.emailClassifyProcessor,
    emailDraft: exports.emailDraftProcessor,
    gmailDelta: exports.gmailDeltaProcessor,
};
