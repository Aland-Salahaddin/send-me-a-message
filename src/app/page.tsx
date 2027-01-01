'use client';

import { useState, useCallback, useEffect } from 'react';
import { Mail, User, Clock, ChevronRight } from 'lucide-react';
import {
    Button,
    Input,
    Textarea,
    Card,
    CardContent,
    CardTitle,
    CardDescription,
} from '@/components/ui';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { sanitizeMessage, sanitizeSenderName } from '@/lib/sanitize';
import { cn } from '@/lib/utils';
import { canSubmit, getRemainingCooldown, recordSubmission, formatRemaining } from '@/lib/rate-limit';
import { SUBMISSION_COOLDOWN_MS } from '@/types/message';
import type { MessageTag } from '@/types/message';

const TAGS: MessageTag[] = [
    'General',
    'Advice',
    'Question',
    'Confession',
    'Appreciation',
];

export default function LetterBox() {
    const [formData, setFormData] = useState<{
        content: string;
        sender_name: string;
        tag: MessageTag;
    }>({ content: '', sender_name: '', tag: 'General' });
    const [submitting, setSubmitting] = useState(false);
    const [sent, setSent] = useState(false);
    const { toast } = useToast();

    const handleInputChange = useCallback(
        (key: keyof typeof formData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
            setFormData((prev) => ({ ...prev, [key]: e.target.value }));
        },
        [],
    );

    const handleTagChange = useCallback((tag: MessageTag) => {
        setFormData((prev) => ({ ...prev, tag }));
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        // Client-side rate limit
        if (!canSubmit()) {
            const remaining = formatRemaining(getRemainingCooldown());
            toast({
                description: `Please wait ${remaining} before sending another message.`,
            });
            return;
        }

        if (!formData.content.trim()) {
            toast({ description: 'Please write a message before sending.' });
            return;
        }

        setSubmitting(true);

        try {
            // Server-side rate limiting + insert via API route
            const res = await fetch('/api/messages', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content: sanitizeMessage(formData.content),
                    sender_name: sanitizeSenderName(formData.sender_name),
                    tag: formData.tag,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                // Could be rate limit from server
                const retryAfter = res.headers.get('retry-after');
                toast({
                    description: data.error || `Try again in ${retryAfter || '30'} seconds.`,
                });
                return;
            }

            recordSubmission();
            setSubmitting(false);
            setSent(true);
            toast({ description: 'Your message has been sent. Thank you.' });
        } catch {
            setSubmitting(false);
            toast({ description: 'Something went wrong. Please try again.' });
        }
    };

    const resetForm = () => {
        setFormData({ content: '', sender_name: '', tag: 'General' });
        setSent(false);
    };

    const charCount = formData.content.length;
    const overLimit = charCount > 2000;

    if (sent) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center p-4">
                <Card className="w-full max-w-md p-8 text-center">
                    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#262626] mb-4">
                        <Mail className="h-6 w-6 text-[#4CAF50]" />
                    </div>
                    <CardTitle className="text-balance">Message Sent</CardTitle>
                    <CardDescription>
                        Your letter has been delivered. Thank you for sharing.
                    </CardDescription>
                    <Button
                        onClick={resetForm}
                        className="mt-6 w-full"
                    >
                        <ChevronRight className="-ml-1 h-4 w-4" /> Send another message
                    </Button>
                </Card>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen flex-col items-center justify-center p-4">
            <Card className="w-full max-w-2xl p-8 md:p-12">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-semibold tracking-tight text-[#E8E8E8] mb-2 text-balance">
                        Do you have any message? Send me!
                    </h1>
                    <p className="text-[#8A8A8A] text-sm leading-relaxed">
                        Write whatever is on your mind—a note, advice, a secret, or just a hello.
                        Completely anonymous.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-[#A8A8A8]">
                            Your letter
                        </label>
                        <Textarea
                            placeholder="Start writing..."
                            value={formData.content}
                            onChange={handleInputChange('content')}
                            className="min-h-[200px]"
                            maxLength={2000}
                            required
                        />
                        <div className="flex justify-between text-xs text-[#6B6B6B]">
                            <span>{charCount} / 2000</span>
                            {overLimit && (
                                <span className="text-[#F44336]">Too long</span>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-[#A8A8A8]">
                                From (optional)
                            </label>
                            <Input
                                placeholder="e.g. Anonymous"
                                value={formData.sender_name}
                                onChange={handleInputChange('sender_name')}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium text-[#A8A8A8]">
                                Mood / Tag
                            </label>
                            <div className="flex gap-2">
                                {TAGS.map((tag) => (
                                    <button
                                        key={tag}
                                        type="button"
                                        onClick={() => handleTagChange(tag)}
                                        className={cn(
                                            'px-3 py-2 rounded-md text-xs font-medium transition-colors border',
                                            formData.tag === tag
                                                ? 'bg-[#262626] border-[#E8E8E8] text-[#E8E8E8]'
                                                : 'border-[#262626] text-[#8A8A8A] hover:border-[#6B6B6B]',
                                        )}
                                    >
                                        {tag}
                                    </button>
                                ))}
                            </div>
                            <input
                                type="hidden"
                                name="tag"
                                value={formData.tag}
                                readOnly
                            />
                        </div>
                    </div>

                    {/* Honeypot field to catch bots */}
                    <div className="absolute -top-9999px -left-9999px">
                        <input name="website" type="text" tabIndex={-1} />
                    </div>

                    <Button
                        type="submit"
                        disabled={submitting || overLimit}
                        className="w-full"
                    >
                        {submitting ? (
                            <>
                                <Clock className="mr-2 h-4 w-4 animate-spin" />
                                Sending...
                            </>
                        ) : (
                            <>
                                Send Message <ChevronRight className="ml-1 h-4 w-4" />
                            </>
                        )}
                    </Button>

                    {!canSubmit() && (
                        <p className="text-xs text-[#6B6B6B] text-center">
                            Cooldown: {formatRemaining(getRemainingCooldown())} remaining
                        </p>
                    )}
                </form>
            </Card>
        </div>
    );
}
