import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import { Check } from 'lucide-react';
import { cn } from '../../lib/utils';

// قائمة منسدلة (shadcn/ui على Radix)
export const DropdownMenu = DropdownMenuPrimitive.Root;
export const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

export function DropdownMenuContent({ className, sideOffset = 8, ...props }) {
    return (
        <DropdownMenuPrimitive.Portal>
            <DropdownMenuPrimitive.Content
                sideOffset={sideOffset}
                className={cn(
                    'z-[1000] max-h-[70vh] min-w-[220px] overflow-y-auto rounded-card border border-line bg-surface p-2 text-text shadow-overlay animate-in',
                    className,
                )}
                {...props}
            />
        </DropdownMenuPrimitive.Portal>
    );
}

export function DropdownMenuLabel({ className, ...props }) {
    return <DropdownMenuPrimitive.Label className={cn('px-2.5 pb-1.5 pt-1 text-[13px] text-muted', className)} {...props} />;
}

export function DropdownMenuItem({ className, selected, children, ...props }) {
    return (
        <DropdownMenuPrimitive.Item
            className={cn(
                'flex min-h-11 cursor-pointer select-none items-center gap-2 rounded-control px-2 text-body outline-none data-[highlighted]:bg-cream',
                selected && 'bg-cream-2 text-gold-dark',
                className,
            )}
            {...props}
        >
            {children}
            {selected && <Check className="ms-auto size-4 text-gold-2" aria-hidden="true" />}
        </DropdownMenuPrimitive.Item>
    );
}
