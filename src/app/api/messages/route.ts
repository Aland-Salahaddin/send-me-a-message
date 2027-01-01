import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { sanitizeMessage, sanitizeSenderName } from '@/lib/sanitize';
import { SUBMISSION_COOLDOWN_MS } from '@/types/message';

const RATE_LIMIT_WINDOW_MS = SUBMISSION_COOLDOWN_MS;
const ipRequestLog = new Map<string, number[]>(); // In-memory rate limiter (serverless caveat: per-instance)

function getClientIp(req: NextRequest): string {
    const forwarded = req.headers.get('x-forwarded-for');
    if (forwarded) return forwarded.split(',')[0].trim();
    const real = req.headers.get('x-real-ip');
    if (real) return real;
    return 'unknown';
}

function isRateLimited(ip: string): { limited: boolean; retryAfter: number } {
    const now = Date.now();
    const timestamps = ipRequestLog.get(ip) ?? [];
    const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);

    if (recent.length > 0) {
        const oldest = Math.min(...recent);
        const retryAfter = Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000);
        return { limited: true, retryAfter: Math.max(1, retryAfter) };
    }

    return { limited: false, retryAfter: 0 };
}

function recordRequest(ip: string) {
    const now = Date.now();
    const timestamps = ipRequestLog.get(ip) ?? [];
    timestamps.push(now);
    ipRequestLog.set(ip, timestamps);
}

export async function POST(req: NextRequest) {
    try {
        const ip = getClientIp(req);
        const rate = isRateLimited(ip);

        if (rate.limited) {
            return NextResponse.json(
                { error: `Please wait ${rate.retryAfter} seconds before sending again.` },
                { status: 429, headers: { 'Retry-After': String(rate.retryAfter) } },
            );
        }

        const body = await req.json();
        const { content, sender_name, tag } = body as {
            content?: string;
            sender_name?: string;
            tag?: string;
        };

        if (!content || typeof content !== 'string' || content.trim().length === 0) {
            return NextResponse.json({ error: 'Message content is required.' }, { status: 400 });
        }

        if (content.length > 2000) {
            return NextResponse.json({ error: 'Message too long (max 2000 characters).' }, { status: 400 });
        }

        const validTags = ['General', 'Advice', 'Question', 'Confession', 'Appreciation'];
        const safeTag = tag && validTags.includes(tag) ? tag : 'General';

        const { error } = await supabase.from('messages').insert({
            content: sanitizeMessage(content),
            sender_name: sanitizeSenderName(sender_name ?? ''),
            tag: safeTag,
        });

        if (error) {
            console.error('Supabase insert error:', error);
            return NextResponse.json({ error: 'Failed to send message.' }, { status: 500 });
        }

        recordRequest(ip);

        return NextResponse.json({ success: true }, { status: 200 });
    } catch (err) {
        console.error('API error:', err);
        return NextResponse.json({ error: 'Internal server error.' }, { status: 500 });
    }
}
