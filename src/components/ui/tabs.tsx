import * as T from '@radix-ui/react-tabs';
import type { ComponentPropsWithoutRef } from 'react';
import { cn } from '@/lib/utils';

export const Tabs = T.Root;
export const TabsList = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.List>) => (
  <T.List className={cn('inline-flex rounded-full bg-secondary p-1', className)} {...p} />
);
export const TabsTrigger = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.Trigger>) => (
  <T.Trigger className={cn('rounded-full px-5 py-2 text-sm font-medium text-muted-foreground transition-colors data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm', className)} {...p} />
);
export const TabsContent = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.Content>) => (
  <T.Content className={cn('mt-6 focus-visible:outline-none', className)} {...p} />
);
