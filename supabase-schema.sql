-- ============================================================================
-- Supabase Schema for "Send Me a Message"
-- Paste this into the Supabase SQL Editor
-- ============================================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create messages table
CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content TEXT NOT NULL CHECK (length(content) > 0 AND length(content) <= 2000),
    sender_name TEXT NOT NULL DEFAULT 'Anonymous',
    tag TEXT NOT NULL DEFAULT 'General' CHECK (tag IN ('General', 'Advice', 'Question', 'Confession', 'Appreciation')),
    is_read BOOLEAN NOT NULL DEFAULT false,
    is_favorite BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Add helpful indexes
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_messages_is_read ON messages(is_read);
CREATE INDEX IF NOT EXISTS idx_messages_is_favorite ON messages(is_favorite);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

-- Allow anyone (including anonymous) to insert messages
CREATE POLICY "Anyone can insert messages"
    ON messages FOR INSERT
    TO anon
    WITH CHECK (true);

-- Only authenticated users can read messages
CREATE POLICY "Authenticated users can read messages"
    ON messages FOR SELECT
    TO authenticated
    USING (true);

-- Only authenticated users can update messages (read/favorite/delete flags)
CREATE POLICY "Authenticated users can update messages"
    ON messages FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

-- Only authenticated users can delete messages
CREATE POLICY "Authenticated users can delete messages"
    ON messages FOR DELETE
    TO authenticated
    USING (true);

-- ============================================================================
-- Real-time (optional) - enable for live updates in admin panel
-- ============================================================================
-- ALTER PUBLICATION supabase_realtime ADD TABLE messages;

-- ============================================================================
-- Example: Create an admin user via Supabase Auth dashboard or CLI:
--   supabase auth admin create --email admin@example.com --password 'your-secure-password'
-- ============================================================================
