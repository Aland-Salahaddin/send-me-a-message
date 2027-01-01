'use client';

import { useState } from 'react';
import { Mail, Shield, ChevronRight } from 'lucide-react';
import {
    Button,
    Input,
    Card,
    CardContent,
    CardTitle,
    CardDescription,
} from '@/components/ui';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { sanitizeSenderName } from '@/lib/sanitize';

export default function AdminLogin() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const { toast } = useToast();
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email.trim() || !password.trim()) {
            toast({ description: 'Please enter both email and password.' });
            return;
        }
        setLoading(true);
        try {
            const { error } = await supabase.auth.signInWithPassword({
                email: email.trim(),
                password,
            });
            if (error) {
                toast({ description: 'Invalid email or password.' });
                return;
            }
            toast({ description: 'Welcome back.' });
            router.push('/admin');
            router.refresh();
        } catch {
            toast({ description: 'Something went wrong. Try again.' });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen flex-col items-center justify-center p-4">
            <Card className="w-full max-w-md p-8">
                <div className="flex items-center gap-2 mb-6">
                    <Shield className="h-5 w-5 text-[#4CAF50]" />
                    <CardTitle className="text-xl">Admin Panel</CardTitle>
                </div>
                <CardDescription className="mb-6">
                    Sign in to manage received messages.
                </CardDescription>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-[#A8A8A8]">
                            Email
                        </label>
                        <Input
                            type="email"
                            placeholder="admin@example.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-[#A8A8A8]">
                            Password
                        </label>
                        <Input
                            type="password"
                            placeholder="••••••••"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                    </div>
                    <Button type="submit" disabled={loading} className="w-full">
                        {loading ? (
                            <>
                                <ChevronRight className="mr-2 h-4 w-4 animate-spin" />
                                Signing in...
                            </>
                        ) : (
                            <>
                                Sign In <ChevronRight className="ml-1 h-4 w-4" />
                            </>
                        )}
                    </Button>
                </form>
                <p className="mt-6 text-xs text-[#6B6B6B] text-center">
                    Admin accounts are pre-created in Supabase Auth. No public sign-up.
                </p>
            </Card>
        </div>
    );
}
