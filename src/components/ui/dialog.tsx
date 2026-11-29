import * as D from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/utils';

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;
export const DialogTitle = ({ className, ...p }: ComponentPropsWithoutRef<typeof D.Title>) => (
  <D.Title className={cn('font-display text-xl font-bold tracking-tight', className)} {...p} />
);
export const DialogDescription = ({ className, ...p }: ComponentPropsWithoutRef<typeof D.Description>) => (
  <D.Description className={cn('text-sm text-muted-foreground', className)} {...p} />
);

const sides = {
  center: 'dlg-center left-1/2 top-1/2 max-h-[92vh] w-[calc(100%-1.5rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-panel border border-border',
  right: 'dlg-right right-0 top-0 h-full w-full max-w-lg overflow-y-auto border-l border-border',
  bottom: 'dlg-bottom inset-x-0 bottom-0 max-h-[88vh] overflow-y-auto rounded-t-panel border-t border-border',
};

export function DialogContent({ className, children, side = 'center', hideClose, ...props }:
  ComponentPropsWithoutRef<typeof D.Content> & { side?: keyof typeof sides; hideClose?: boolean }) {
  return (
    <D.Portal>
      <D.Overlay className="dlg-overlay fixed inset-0 z-50 bg-black/55" />
      <D.Content aria-describedby={undefined} className={cn('fixed z-50 bg-background shadow-2xl focus:outline-none', sides[side], className)} {...props}>
        {children}
        {!hideClose && (
          <D.Close className="absolute right-3 top-3 z-10 rounded-full bg-background/90 p-2 hover:bg-secondary" aria-label="Close">
            <X className="h-4 w-4" />
          </D.Close>
        )}
      </D.Content>
    </D.Portal>
  );
}
