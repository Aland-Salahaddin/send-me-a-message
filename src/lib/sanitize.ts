// Simple HTML escaping to prevent XSS when rendering user-submitted content.
// We escape all HTML entities so messages are displayed as plain text.
const escapeMap: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
    '/': '&#x2F;',
    '`': '&#x60;',
    '=': '&#x3D;',
};

export function escapeHtml(unsafe: string): string {
    return unsafe.replace(/[&<>"'`=\/]/g, (s) => escapeMap[s] ?? s);
}

/**
 * Sanitize a message for safe display. Since we don't want any HTML in messages,
 * we simply escape everything and return plain text.
 */
export function sanitizeMessage(content: string): string {
    return escapeHtml(content.trim());
}

export function sanitizeSenderName(name: string): string {
    return escapeHtml(name.trim()) || 'Anonymous';
}
