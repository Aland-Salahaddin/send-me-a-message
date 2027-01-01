'use client';

import { toast as sonnerToast } from 'sonner';

export function useToast() {
    const toast = (options: {
        message?: string;
        description?: string;
        variant?: 'default' | 'destructive';
    }) => {
        const { message = '', description, variant = 'default' } = options;
        const content = message || description || '';
        const desc = message ? description : undefined;
        switch (variant) {
            case 'destructive':
                return sonnerToast.error(content, { description: desc });
            default:
                return sonnerToast.success(content, { description: desc });
        }
    };

    return { toast };
}
