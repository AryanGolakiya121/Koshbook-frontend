'use client';

import { DayPicker, type DayPickerProps } from 'react-day-picker';
import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Calendar({
  className,
  classNames,
  components,
  ...props
}: DayPickerProps) {
  return (
    <DayPicker
      showOutsideDays
      navLayout="after"
      className={cn('relative p-3', className)}
      classNames={{
        months: 'flex flex-col gap-4',
        month: 'w-full space-y-3',
        month_caption: 'flex h-9 items-center pr-18',
        caption_label: 'flex items-center gap-1 text-sm font-medium',
        dropdowns: 'flex min-w-0 items-center gap-2',
        dropdown_root:
          'relative rounded-md border px-1.5 py-1 focus-within:ring-2 focus-within:ring-ring',
        dropdown: 'absolute inset-0 w-full cursor-pointer opacity-0',
        nav: 'absolute top-3 right-3 flex gap-1',
        button_previous:
          'flex size-8 items-center justify-center rounded-md border hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring outline-none disabled:opacity-40 disabled:cursor-not-allowed',
        button_next:
          'flex size-8 items-center justify-center rounded-md border hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring outline-none disabled:opacity-40 disabled:cursor-not-allowed',
        month_grid: 'w-full table-fixed border-collapse',
        weekday: 'h-8 text-center text-xs font-normal text-muted-foreground',
        day: 'p-0.5 text-center text-sm',
        day_button:
          'flex h-9 w-full items-center justify-center rounded-md hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring outline-none disabled:cursor-not-allowed',
        selected:
          '[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:font-semibold',
        today: '[&>button]:ring-1 [&>button]:ring-primary/40',
        outside: 'text-muted-foreground/60',
        disabled: 'opacity-30 [&>button]:hover:bg-transparent',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation, className: iconClass }) => {
          const Icon =
            orientation === 'left'
              ? ChevronLeft
              : orientation === 'right'
                ? ChevronRight
                : ChevronDown;
          return (
            <Icon className={cn('size-3.5', iconClass)} aria-hidden="true" />
          );
        },
        ...components,
      }}
      {...props}
    />
  );
}
