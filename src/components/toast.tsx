'use client';

import { Toaster, type ToasterProps, toast as sonnerToast } from 'sonner';

export { Toaster };
export type { ToasterProps };

export function toast(message: string, options?: { description?: string; variant?: 'default' | 'destructive' }) {
    const { variant = 'default', description } = options ?? {};
    switch (variant) {
        case 'destructive':
            return sonnerToast.error(message, { description });
        default:
            return sonnerToast.success(message, { description });
    }
}
