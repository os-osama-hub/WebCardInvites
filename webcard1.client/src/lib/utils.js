import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

// دمج كلاسات Tailwind (زي shadcn)
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}
