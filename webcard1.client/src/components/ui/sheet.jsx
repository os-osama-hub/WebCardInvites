import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

// قائمة جانبية للموبايل (shadcn/ui Sheet على Radix Dialog)
export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

export function SheetContent({ className, title, children, ...props }) {
    return (
        <DialogPrimitive.Portal>
            <DialogPrimitive.Overlay className="fixed inset-0 z-[990] bg-navy/45" />
            <DialogPrimitive.Content
                className={cn(
                    'fixed inset-y-0 right-0 z-[1000] flex w-[min(320px,85vw)] flex-col gap-1 bg-paper p-4 shadow-2xl outline-none animate-sheet',
                    className,
                )}
                {...props}
            >
                <div className="mb-2 flex items-center justify-between">
                    <DialogPrimitive.Title className="m-0 text-base font-semibold text-navy">{title}</DialogPrimitive.Title>
                    <DialogPrimitive.Close
                        className="inline-flex size-9 cursor-pointer items-center justify-center rounded-lg border border-line bg-white text-ink hover:bg-cream"
                        aria-label="إغلاق"
                    >
                        <X className="size-[18px]" aria-hidden="true" />
                    </DialogPrimitive.Close>
                </div>
                <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
                {children}
            </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
    );
}
