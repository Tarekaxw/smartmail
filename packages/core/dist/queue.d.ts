import { Job } from 'bullmq';
export declare const QUEUE_NAMES: {
    readonly EMAIL_SYNC: "email-sync";
    readonly EMAIL_CLASSIFY: "email-classify";
    readonly EMAIL_DRAFT: "email-draft";
    readonly GMAIL_DELTA: "gmail-delta";
    readonly GMAIL_BACKFILL: "gmail-backfill";
};
export interface EmailSyncJob {
    accountId: string;
    userId: string;
    provider: 'GMAIL' | 'MICROSOFT' | 'IMAP';
    maxResults?: number;
}
export interface GmailDeltaJob {
    accountId: string;
    userId: string;
    historyId: string;
}
export interface EmailClassifyJob {
    messageId: string;
    userId: string;
    content: string;
    subject: string;
    from: string;
}
export interface EmailDraftJob {
    messageId: string;
    userId: string;
    replyTo: string;
    subject: string;
    content: string;
}
export declare const emailSyncQueue: any;
export declare const emailClassifyQueue: any;
export declare const emailDraftQueue: any;
export declare const gmailDeltaQueue: any;
export declare const emailSyncProcessor: (job: Job<EmailSyncJob>) => any;
export declare const emailClassifyProcessor: (job: Job<EmailClassifyJob>) => any;
export declare const emailDraftProcessor: (job: Job<EmailDraftJob>) => any;
export declare const gmailDeltaProcessor: (job: Job<GmailDeltaJob>) => any;
export declare const queues: {
    emailSync: any;
    emailClassify: any;
    emailDraft: any;
    gmailDelta: any;
};
export declare const processors: {
    emailSync: (job: Job<EmailSyncJob>) => any;
    emailClassify: (job: Job<EmailClassifyJob>) => any;
    emailDraft: (job: Job<EmailDraftJob>) => any;
    gmailDelta: (job: Job<GmailDeltaJob>) => any;
};
