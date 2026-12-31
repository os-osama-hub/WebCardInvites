import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

// زر واحد لكل الموقع (بنفس طريقة shadcn/ui)
// <Button variant="outline" size="sm">...</Button> · <Button asChild><Link to="/">...</Link></Button>
// eslint-disable-next-line react-refresh/only-export-components
export const buttonVariants = cva(
    'inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-transparent font-semibold no-underline transition-[background-color,border-color,color,transform] duration-150 active:scale-[.97] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-gold-2/40 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-[18px] [&_svg]:shrink-0',
    {
        variants: {
            variant: {
                default: 'bg-gold-dark text-white hover:bg-gold-darker',
                navy: 'bg-navy text-white hover:bg-navy-2',
                gold: 'bg-gold text-navy hover:bg-gold-light',
                outline: 'border-line bg-white text-ink hover:border-gold-2 hover:bg-cream-2',
                'outline-gold': 'border-gold/40 bg-transparent text-gold hover:bg-gold/10',
                ghost: 'text-gold-dark hover:bg-[#efe5d3]',
                danger: 'border-[#f3cdc4] bg-[#fff1ee] text-[#b3412b] hover:bg-[#fde2dc]',
                success: 'bg-[#4f8f46] text-white hover:bg-[#447d3c]',
                whatsapp: 'bg-[#1fa855] text-white hover:bg-[#1a9149]',
                link: 'h-auto rounded-none px-0 text-gold-dark underline-offset-4 hover:underline active:scale-100',
            },
            size: {
                xs: 'h-8 rounded-lg px-2.5 text-[13px] [&_svg]:size-4',
                sm: 'h-9 px-3 text-sm',
                default: 'h-11 px-5 text-[15px]',
                lg: 'h-12 px-6 text-base',
                icon: 'size-10 p-0',
            },
            block: { true: 'w-full' },
        },
        compoundVariants: [{ variant: 'link', className: 'h-auto px-0' }],
        defaultVariants: { variant: 'default', size: 'default' },
    },
);

export function Button({ className, variant, size, block, asChild = false, loading = false, children, disabled, ...props }) {
    const Comp = asChild ? Slot : 'button';
    return (
        <Comp
            className={cn(buttonVariants({ variant, size, block }), className)}
            disabled={asChild ? undefined : disabled || loading}
            {...(!asChild && !props.type ? { type: 'button' } : {})}
            {...props}
        >
            {asChild ? children : (
                <>
                    {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
                    {children}
                </>
            )}
        </Comp>
    );
}
