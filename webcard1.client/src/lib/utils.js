import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// tailwind-merge لازم يعرف أحجام الخط تبعتنا (text-body...) عشان ما يفكرها لون ويشيل text-navy
const twMerge = extendTailwindMerge({
    extend: {
        theme: {
            text: ['display', 'title', 'section', 'body', 'small'],
            radius: ['control', 'card'],
            shadow: ['overlay'],
        },
    },
});

// دمج كلاسات Tailwind (زي shadcn)
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}
