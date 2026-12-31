import * as DialogPrimitive from '@radix-ui/react-dialog';
import { cn } from '../../lib/utils';

// نافذة منبثقة (shadcn/ui Dialog على Radix)
export const Dialog = DialogPrimitive.Root;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({ className, title, description, children, ...props }) {
    return (
        <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-[990] bg-navy/50" />
            <DialogPrimitive.Content
                dir="rtl"
                className={cn(
                    'fixed left-1/2 top-1/2 z-[1000] w-[min(440px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-card bg-surface p-6 text-text shadow-overlay outline-none',
                    className,
                )}
                {...props}
            >
                <DialogPrimitive.Title className="m-0 text-section font-semibold text-navy">{title}</DialogPrimitive.Title>
                {description
                    ? <DialogPrimitive.Description className="mt-1 text-small text-text-muted">{description}</DialogPrimitive.Description>
                    : <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>}
                {children}
            </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
    );
}
