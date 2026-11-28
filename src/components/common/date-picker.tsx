'use client';

import { useId, useState } from 'react';
import { format, isValid, parse, startOfDay } from 'date-fns';
import { CalendarDays } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export interface DatePickerProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  minDate?: string;
  maxDate?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  className?: string;
  id?: string;
}

// Parse local calendar fields, never UTC strings or toISOString().
function parseDate(value: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const date = parse(value, 'yyyy-MM-dd', new Date(2000, 0, 1));
  return isValid(date) && format(date, 'yyyy-MM-dd') === value
    ? date
    : undefined;
}

export function DatePicker({
  value,
  onChange,
  label,
  placeholder = 'Select date',
  minDate = '',
  maxDate = '',
  disabled = false,
  required = false,
  error,
  className,
  id,
}: DatePickerProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const [open, setOpen] = useState(false);
  const selected = parseDate(value);
  const minimum = parseDate(minDate);
  const maximum = parseDate(maxDate);
  const today = startOfDay(new Date());
  const outsideRange = (date: Date) => {
    const day = startOfDay(date);
    return Boolean((minimum && day < minimum) || (maximum && day > maximum));
  };
  let initialMonth = selected ?? today;
  if (minimum && initialMonth < minimum) initialMonth = minimum;
  if (maximum && initialMonth > maximum) initialMonth = maximum;

  function choose(date: Date | undefined) {
    if (disabled || (date && outsideRange(date)) || (!date && required)) return;
    onChange(date ? format(date, 'yyyy-MM-dd') : '');
    setOpen(false);
  }

  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      {label && (
        <label htmlFor={controlId} className="block text-sm font-medium">
          {label}
          {required && (
            <span aria-hidden="true" className="text-destructive ml-1">
              *
            </span>
          )}
        </label>
      )}
      <Popover open={open && !disabled} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={controlId}
            variant="outline"
            disabled={disabled}
            aria-label={label ?? placeholder}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${controlId}-error` : undefined}
            className={cn(
              'border-input bg-background hover:bg-background hover:border-ring/50 focus-visible:border-ring focus-visible:ring-ring/30 aria-invalid:border-destructive aria-invalid:ring-destructive/20 h-10 w-full min-w-0 justify-between px-3 text-sm font-normal',
              !selected && 'text-muted-foreground',
            )}
          >
            <span className="truncate">
              {selected ? format(selected, 'dd-MM-yyyy') : placeholder}
            </span>
            <CalendarDays
              className="text-muted-foreground size-4 shrink-0"
              aria-hidden="true"
            />
            {required && <span className="sr-only">Required</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent aria-label={label ?? 'Choose date'}>
          <Calendar
            mode="single"
            selected={selected}
            onSelect={choose}
            required={required}
            autoFocus
            captionLayout="dropdown"
            defaultMonth={initialMonth}
            startMonth={
              minimum ??
              new Date(Math.min(1900, initialMonth.getFullYear()), 0, 1)
            }
            endMonth={
              maximum ??
              new Date(
                Math.max(today.getFullYear() + 100, initialMonth.getFullYear()),
                11,
                31,
              )
            }
            disabled={outsideRange}
          />
          <div className="flex items-center justify-between border-t px-3 py-2">
            <Button
              variant="ghost"
              className="h-8 px-2 text-xs"
              disabled={!value || required}
              onClick={() => choose(undefined)}
            >
              Clear
            </Button>
            <Button
              variant="ghost"
              className="h-8 px-2 text-xs"
              disabled={outsideRange(today)}
              onClick={() => choose(today)}
            >
              Today
            </Button>
          </div>
        </PopoverContent>
      </Popover>
      {error && (
        <p
          id={`${controlId}-error`}
          role="alert"
          className="text-destructive text-xs"
        >
          {error}
        </p>
      )}
    </div>
  );
}
