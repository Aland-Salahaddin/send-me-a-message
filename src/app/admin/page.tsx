'use client';

import { useEffect, useState, useCallback, useMemo } from 'react';
import {
    Mail,
    Eye,
    EyeOff,
    Star,
    Star as StarFilled,
    Trash2,
    Search,
    Filter,
    LogOut,
    ChevronLeft,
    ChevronRight as ChevronRightIcon,
    Clock,
} from 'lucide-react';
import {
    Button,
    Input,
    Card,
    CardContent,
    CardTitle,
    CardDescription,
} from '@/components/ui';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/lib/supabase';
import { escapeHtml } from '@/lib/sanitize';
import type { MessageTag, Message } from '@/types/message';

type Filter = 'All' | 'Unread' | 'Favorites';

function relativeTime(iso: string): string {
    const d = new Date(iso);
    const now = new Date();
    const seconds = Math.floor((now.getTime() - d.getTime()) / 1000);

    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days} day${days > 1 ? 's' : ''} ago`;
    const dateStr = d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
    });
    return dateStr;
}

export default function AdminDashboard() {
    const { toast } = useToast();
    const [messages, setMessages] = useState<Message[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<Filter>('All');
    const [search, setSearch] = useState('');
    const [openId, setOpenId] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const fetchMessages = useCallback(async () => {
        setLoading(true);
        try {
            const { data, error } = await supabase
                .from('messages')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setMessages((data ?? []) as Message[]);
        } catch (err) {
            console.error(err);
            toast({ description: 'Failed to load messages.' });
        } finally {
            setLoading(false);
        }
    }, [toast]);

    useEffect(() => {
        fetchMessages();

        // Subscribe to real-time inserts (optional enhancement)
        const channel = supabase.channel('messages-changes').on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'messages' },
            () => fetchMessages(),
        );
        channel.subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [fetchMessages]);

    const filteredMessages = useMemo(() => {
        return messages.filter((m) => {
            const matchesFilter =
                filter === 'All' ||
                (filter === 'Unread' && !m.is_read) ||
                (filter === 'Favorites' && m.is_favorite);
            const matchesSearch =
                !search ||
                m.content.toLowerCase().includes(search.toLowerCase()) ||
                m.sender_name.toLowerCase().includes(search.toLowerCase());
            return matchesFilter && matchesSearch;
        });
    }, [messages, filter, search]);

    const counts = useMemo(() => {
        return {
            total: messages.length,
            unread: messages.filter((m) => !m.is_read).length,
            favorites: messages.filter((m) => m.is_favorite).length,
        };
    }, [messages]);

    const toggleRead = async (id: string, current: boolean) => {
        const { error } = await supabase
            .from('messages')
            .update({ is_read: !current })
            .eq('id', id);

        if (error) {
            toast({ description: 'Failed to update message.' });
        } else {
            setMessages((prev) =>
                prev.map((m) => (m.id === id ? { ...m, is_read: !current } : m)),
            );
            if (openId === id) setOpenId(null);
        }
    };

    const toggleFavorite = async (id: string, current: boolean) => {
        const { error } = await supabase
            .from('messages')
            .update({ is_favorite: !current })
            .eq('id', id);

        if (error) {
            toast({ description: 'Failed to update favorite.' });
        } else {
            setMessages((prev) =>
                prev.map((m) => (m.id === id ? { ...m, is_favorite: !current } : m)),
            );
        }
    };

    const handleDelete = async (id: string) => {
        setDeletingId(id);
        const { error } = await supabase.from('messages').delete().eq('id', id);
        setDeletingId(null);
        if (error) {
            toast({ description: 'Failed to delete message.' });
        } else {
            setMessages((prev) => prev.filter((m) => m.id !== id));
            if (openId === id) setOpenId(null);
            toast({ description: 'Message deleted.' });
        }
    };

    if (loading) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center p-4">
                <Card className="p-8">
                    <Clock className="mx-auto h-6 w-6 animate-spin mb-3" />
                    <CardTitle>Loading messages...</CardTitle>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen p-4 md:p-8">
            {/* Header */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-semibold text-[#E8E8E8]">Admin Panel</h1>
                    <p className="text-[#8A8A8A] text-sm">Manage received messages</p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2 border border-[#262626] rounded-xl bg-[#141414] px-3 py-2">
                        <Search className="h-4 w-4 text-[#6B6B6B]" />
                        <Input
                            placeholder="Search messages..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-64 bg-transparent border-0 focus:ring-0 text-sm"
                        />
                    </div>

                    <div className="flex gap-2">
                        {(['All', 'Unread', 'Favorites'] as Filter[]).map((f) => {
                            const active = filter === f;
                            return (
                                <Button
                                    key={f}
                                    size="sm"
                                    variant={active ? 'default' : 'outline'}
                                    onClick={() => setFilter(f)}
                                    className="text-xs px-3"
                                >
                                    {f}
                                    {f === 'Unread' && counts.unread > 0 && (
                                        <span className="ml-1 h-4 w-4 rounded-full bg-[#F44336] text-[10px] text-white flex items-center justify-center">
                                            {counts.unread}
                                        </span>
                                    )}
                                    {f === 'Favorites' && counts.favorites > 0 && (
                                        <span className="ml-1 h-4 w-4 rounded-full bg-[#4CAF50] text-[10px] text-white flex items-center justify-center">
                                            {counts.favorites}
                                        </span>
                                    )}
                                </Button>
                            );
                        })}
                    </div>

                    <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => {
                            if (window.confirm('Sign out of admin panel?')) {
                                supabase.auth.signOut().then(() => {
                                    window.location.href = '/admin/login';
                                });
                            }
                        }}
                    >
                        <LogOut className="mr-2 h-4 w-4" />
                        Logout
                    </Button>
                </div>
            </div>

            {/* Stats bar */}
            <div className="grid grid-cols-3 gap-4 mb-6">
                {[
                    { label: 'Total', value: counts.total, icon: Mail, color: '#E8E8E8' },
                    {
                        label: 'Unread',
                        value: counts.unread,
                        icon: Eye,
                        color: counts.unread > 0 ? '#F44336' : '#8A8A8A',
                    },
                    {
                        label: 'Favorites',
                        value: counts.favorites,
                        icon: Star,
                        color: counts.favorites > 0 ? '#4CAF50' : '#8A8A8A',
                    },
                ].map((stat) => (
                    <Card key={stat.label} className="p-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs text-[#6B6B6B]">{stat.label}</p>
                                <p className="text-2xl font-semibold text-[#E8E8E8]">
                                    {stat.value}
                                </p>
                            </div>
                            <stat.icon className={`h-5 w-5 ${stat.color}`} />
                        </div>
                    </Card>
                ))}
            </div>

            {/* Message list */}
            <div className="space-y-3">
                {filteredMessages.length === 0 ? (
                    <Card className="p-12 text-center">
                        <div className="flex flex-col items-center gap-3">
                            <Mail className="h-8 w-8 text-[#3A3A3A]" />
                            <CardTitle className="text-lg">No messages</CardTitle>
                            <CardDescription>
                                {filter === 'All'
                                    ? 'No messages received yet.'
                                    : filter === 'Unread'
                                    ? 'All messages have been read.'
                                    : 'No favorited messages.'}
                            </CardDescription>
                            {filter !== 'All' && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setFilter('All')}
                                >
                                    Show all messages
                                </Button>
                            )}
                        </div>
                    </Card>
                ) : (
                    <div className="space-y-2">
                        {filteredMessages.map((msg) => (
                            <MessageCard
                                key={msg.id}
                                message={msg}
                                relativeTime={relativeTime(msg.created_at)}
                                isOpen={openId === msg.id}
                                onOpen={() => setOpenId(msg.id)}
                                onClose={() => setOpenId(null)}
                                onToggleRead={() => toggleRead(msg.id, msg.is_read)}
                                onToggleFavorite={() => toggleFavorite(msg.id, msg.is_favorite)}
                                onDelete={() => handleDelete(msg.id)}
                                deleting={deletingId === msg.id}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Message reader modal */}
            {openId && (
                <MessageReaderModal
                    message={filteredMessages.find((m) => m.id === openId) ?? undefined}
                    onClose={() => setOpenId(null)}
                    onToggleRead={() => {
                        const m = filteredMessages.find((mm) => mm.id === openId);
                        if (m) toggleRead(m.id, m.is_read);
                    }}
                    onToggleFavorite={() => {
                        const m = filteredMessages.find((mm) => mm.id === openId);
                        if (m) toggleFavorite(m.id, m.is_favorite);
                    }}
                    onDelete={() => {
                        if (openId) handleDelete(openId);
                        setOpenId(null);
                    }}
                />
            )}
        </div>
    );
}

interface MessageCardProps {
    message: Message;
    relativeTime: string;
    isOpen: boolean;
    onOpen: () => void;
    onClose: () => void;
    onToggleRead: () => void;
    onToggleFavorite: () => void;
    onDelete: () => void;
    deleting: boolean;
}

function MessageCard({
    message,
    relativeTime,
    isOpen,
    onOpen,
    onClose,
    onToggleRead,
    onToggleFavorite,
    onDelete,
    deleting,
}: MessageCardProps) {
    return (
        <Card
            className={cn(
                'cursor-pointer group border transition-all hover:border-[#4CAF50]/50',
                !message.is_read && 'border-[#4CAF50]/30 bg-[#1A1A1A]/50',
                isOpen && 'ring-2 ring-[#4CAF50] bg-[#1A1A1A]',
            )}
            onClick={onOpen}
        >
            <div className="p-4">
                <div className="flex flex-col md:flex-row md:items-center gap-3">
                    <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2">
                            <span className="font-medium text-[#E8E8E8] truncate">
                                {message.sender_name || 'Anonymous'}
                            </span>
                            {!message.is_read && (
                                <span className="h-2 w-2 rounded-full bg-[#4CAF50]" />
                            )}
                        </div>
                        <Badge tag={message.tag} />
                        <p className="mt-2 line-clamp-2 text-[#8A8A8A] leading-relaxed">
                            {escapeHtml(message.content)}
                        </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#6B6B6B]">
                        <Clock className="h-3 w-3" />
                        <span>{relativeTime}</span>
                    </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-[#6B6B6B]">
                        <Eye className="h-3 w-3" />
                        <span>{message.is_read ? 'Read' : 'Unread'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleRead();
                            }}
                        >
                            {message.is_read ? (
                                <EyeOff className="h-4 w-4" />
                            ) : (
                                <Eye className="h-4 w-4" />
                            )}
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorite();
                            }}
                        >
                            {message.is_favorite ? (
                                <StarFilled className="h-4 w-4 text-[#4CAF50]" />
                            ) : (
                                <Star className="h-4 w-4" />
                            )}
                        </Button>
                        <Button
                            variant="destructive"
                            size="sm"
                            disabled={deleting}
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete();
                            }}
                        >
                            {deleting ? (
                                <ChevronRightIcon className="h-3 w-3 animate-spin" />
                            ) : (
                                <Trash2 className="h-4 w-4" />
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </Card>
    );
}

function Badge({ tag }: { tag: MessageTag }) {
    const colors: Record<MessageTag, string> = {
        General: '#6B6B6B',
        Advice: '#4CAF50',
        Question: '#2196F3',
        Confession: '#9C27B0',
        Appreciation: '#FF9800',
    };
    return (
        <span className={`text-xs font-medium border px-2 py-0.5 rounded-full border-[#262626] text-[#A8A8A8] bg-[#1A1A1A]`}>
            {tag}
        </span>
    );
}

function cn(...classes: (string | boolean | undefined | null)[]): string {
    return classes.filter(Boolean).join(' ');
}

interface MessageReaderModalProps {
    message?: Message;
    onClose: () => void;
    onToggleRead: () => void;
    onToggleFavorite: () => void;
    onDelete: () => void;
}

function MessageReaderModal({
    message,
    onClose,
    onToggleRead,
    onToggleFavorite,
    onDelete,
}: MessageReaderModalProps) {
    if (!message) return null;

    return (
        <div
            className="fixed inset-0 z-[60] flex items-center justify-center"
            onClick={onClose}
        >
            <div
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={(e) => e.stopPropagation()}
            />
            <Card
                className="w-full max-w-2xl p-6 relative z-10 mx-4 md:mx-0"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between mb-6">
                    <div>
                        <div className="flex items-baseline gap-2 mb-1">
                            <span className="text-xl font-semibold text-[#E8E8E8]">
                                {message.sender_name || 'Anonymous'}
                            </span>
                            <span className="text-xs text-[#6B6B6B] uppercase tracking-wider">
                                {message.tag}
                            </span>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-[#6B6B6B]">
                            <Clock className="h-3 w-3" />
                            <span>
                                {new Date(message.created_at).toLocaleString()}
                            </span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleRead();
                            }}
                        >
                            {message.is_read ? 'Mark Unread' : 'Mark Read'}
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorite();
                            }}
                        >
                            {message.is_favorite ? 'Unfavorite' : 'Favorite'}
                        </Button>
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation();
                                onDelete();
                            }}
                        >
                            Delete
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={(e) => {
                                e.stopPropagation();
                                onClose();
                            }}
                        >
                            <ChevronLeft className="mr-1 h-4 w-4" />
                            Back
                        </Button>
                    </div>
                </div>

                <div className="prose prose-invert max-w-none text-[#E8E8E8] leading-relaxed">
                    {escapeHtml(message.content).replace(/\n/g, '\n\n')}
                </div>
            </Card>
        </div>
    );
}
