# Send Me a Message

A minimalist, dark-mode-first anonymous message box with a secure admin panel.

## Features

- **Public letter box** (`/`) — Anyone can send an anonymous message
- **Admin login** (`/admin/login`) — Supabase Auth protected
- **Admin panel** (`/admin`) — Read, favorite, mark read/unread, delete messages
- **Spam protection** — 30s cooldown (client `localStorage` + server IP tracking) + honeypot field
- **XSS safe** — All user content is HTML-escaped before display
- **Real-time** — Admin panel updates when new messages arrive (Supabase Realtime)
- **Dark Noir theme** — `#0A0A0A` background, `#141414` cards, `#262626` borders

## Tech Stack

- Next.js 15 (App Router, TypeScript)
- Tailwind CSS
- Supabase (PostgreSQL + Auth)
- lucide-react icons
- sonner toasts

## Quick Start

### 1. Install dependencies

```bash
cd send-me-a-message
npm install
```

### 2. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and paste the contents of `supabase-schema.sql`
3. Create an admin user:
   ```bash
   npx supabase auth admin create --email admin@example.com --password 'your-secure-password'
   ```
   Or create the user via the Supabase Dashboard → Authentication → Users → Add user

### 3. Configure environment variables

Copy the example file and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Run locally

```bash
npm run dev
```

Open http://localhost:3000 for the public letter box and http://localhost:3000/admin/login for the admin panel.

## Database Schema (`supabase-schema.sql`)

```sql
CREATE TABLE messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content TEXT NOT NULL CHECK (length(content) > 0 AND length(content) <= 2000),
    sender_name TEXT NOT NULL DEFAULT 'Anonymous',
    tag TEXT NOT NULL DEFAULT 'General',
    is_read BOOLEAN NOT NULL DEFAULT false,
    is_favorite BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- RLS
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can insert messages"
    ON messages FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Authenticated users can read messages"
    ON messages FOR SELECT TO authenticated USING (true);

CREATE POLICY "Authenticated users can update messages"
    ON messages FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can delete messages"
    ON messages FOR DELETE TO authenticated USING (true);
```

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |

## Deploy to Vercel

1. Push your code to GitHub
2. Import the repository in [Vercel](https://vercel.com)
3. Add the environment variables from `.env.local` to the Vercel project settings
4. Deploy

Vercel will automatically detect Next.js and configure the build settings.

## Project Structure

```
src/
├── app/
│   ├── layout.tsx              # Root layout with AuthProvider
│   ├── page.tsx                # Public letter box (/)
│   ├── globals.css             # Noir theme styles
│   ├── admin/
│   │   ├── login/
│   │   │   └── page.tsx        # Admin sign-in
│   │   └── page.tsx            # Protected admin dashboard
│   └── api/
│       └── messages/
│           └── route.ts        # Message submission endpoint
├── components/
│   ├── toast.tsx               # Toast notifications
│   ├── ui/                     # shadcn-style primitives
│   ├── message-card.tsx        # Admin message list item
│   └── admin/                  # Admin-specific components
├── context/
│   └── auth-provider.tsx       # Supabase Auth context
├── hooks/
│   ├── use-toast.ts            # Toast hook
│   └── use-auth.ts             # Auth hook (placeholder)
├── lib/
│   ├── supabase.ts             # Supabase client
│   ├── sanitize.ts             # XSS escaping
│   ├── rate-limit.ts           # Client-side cooldown
│   └── utils.ts                # cn() helper
├── middleware.ts               # Route protection
├── types/
│   └── message.ts              # TypeScript types
└── supabase-schema.sql         # Database setup
```

## Security Notes

- **RLS** ensures only authenticated users can read/update/delete messages; anyone can insert.
- The admin route is protected by middleware that checks Supabase Auth session.
- All message content is HTML-escaped before rendering to prevent XSS.
- Rate limiting is applied both client-side (30s `localStorage` cooldown) and server-side (IP-based).
