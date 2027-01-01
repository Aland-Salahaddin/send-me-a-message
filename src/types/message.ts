export type MessageTag = 'General' | 'Advice' | 'Question' | 'Confession' | 'Appreciation';

export interface Message {
    id: string;
    content: string;
    sender_name: string;
    tag: MessageTag;
    is_read: boolean;
    is_favorite: boolean;
    created_at: string;
}

export interface MessageFormData {
    content: string;
    sender_name: string;
    tag: MessageTag;
}

export interface AdminMessage extends Message {
    // Additional admin-only fields could go here
}

export const DEFAULT_TAG: MessageTag = 'General';

export const MESSAGE_TAGS: MessageTag[] = [
    'General',
    'Advice',
    'Question',
    'Confession',
    'Appreciation',
];

export const MAX_MESSAGE_LENGTH = 2000;
export const SUBMISSION_COOLDOWN_MS = 30_000; // 30 seconds
