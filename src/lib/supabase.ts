import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let supabaseInstance: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
    if (supabaseInstance) return supabaseInstance;

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseAnonKey) {
        throw new Error(
            'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY environment variables. ' +
            'Copy .env.example to .env.local and fill in your Supabase credentials.',
        );
    }

    supabaseInstance = createClient(supabaseUrl, supabaseAnonKey);
    return supabaseInstance;
}

// Exported for convenience; call getSupabase() in components/pages instead of importing directly
export const supabase = new Proxy({} as SupabaseClient, {
    get(_target, prop) {
        return getSupabase()[prop as keyof SupabaseClient];
    },
});

export type Database = {
    public: {
        Tables: {
            messages: {
                Row: {
                    id: string;
                    content: string;
                    sender_name: string;
                    tag: string;
                    is_read: boolean;
                    is_favorite: boolean;
                    created_at: string;
                };
                Insert: {
                    id?: string;
                    content: string;
                    sender_name?: string;
                    tag?: string;
                    is_read?: boolean;
                    is_favorite?: boolean;
                    created_at?: string;
                };
                Update: {
                    id?: string;
                    content?: string;
                    sender_name?: string;
                    tag?: string;
                    is_read?: boolean;
                    is_favorite?: boolean;
                    created_at?: string;
                };
            };
        };
    };
};
