import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Toaster } from '@/components/toast';
import { AuthProvider } from '@/context/auth-provider';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
    title: 'Send Me a Message',
    description: 'Do you have any message? Send me an anonymous letter.',
    openGraph: {
        title: 'Send Me a Message',
        description: 'Write whatever is on your mind—a note, advice, a secret, or just a hello. Completely anonymous.',
        type: 'website',
    },
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className="h-full">
            <body className={`h-full ${inter.variable}`}>
                <AuthProvider>
                    {children}
                    <Toaster position="bottom-right" richColors />
                </AuthProvider>
            </body>
        </html>
    );
}
