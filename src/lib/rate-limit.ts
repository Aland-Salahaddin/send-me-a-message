const COOLDOWN_KEY = 'apex_message_cooldown';
const COOLDOWN_MS = 30_000; // 30 seconds

export function getLastSubmissionTime(): number | null {
    if (typeof window === 'undefined') return null;
    try {
        const raw = localStorage.getItem(COOLDOWN_KEY);
        if (!raw) return null;
        return parseInt(raw, 10);
    } catch {
        return null;
    }
}

export function canSubmit(): boolean {
    const last = getLastSubmissionTime();
    if (!last) return true;
    return Date.now() - last >= COOLDOWN_MS;
}

export function getRemainingCooldown(): number {
    const last = getLastSubmissionTime();
    if (!last) return 0;
    const remaining = COOLDOWN_MS - (Date.now() - last);
    return Math.max(0, remaining);
}

export function recordSubmission(): void {
    if (typeof window === 'undefined') return;
    try {
        localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
    } catch {
        // localStorage may be disabled; fail silently
    }
}

export function formatRemaining(ms: number): string {
    const seconds = Math.ceil(ms / 1000);
    return seconds > 0 ? `${seconds}s` : '0s';
}
