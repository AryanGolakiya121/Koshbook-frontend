'use client';

import type { ReactNode } from 'react';
import * as Primitive from '@radix-ui/react-tooltip';

export const TooltipProvider = Primitive.Provider;

export function Tooltip({
  content,
  children,
}: {
  content: string;
  children: ReactNode;
}) {
  return (
    <Primitive.Root>
      <Primitive.Trigger asChild>{children}</Primitive.Trigger>
      <Primitive.Portal>
        <Primitive.Content
          sideOffset={6}
          collisionPadding={12}
          className="bg-popover text-popover-foreground z-50 max-w-[min(24rem,calc(100vw-2rem))] rounded-md border px-3 py-2 text-sm leading-5 break-words shadow-md"
        >
          {content}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
