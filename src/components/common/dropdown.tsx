'use client';

import { useId } from 'react';
import { LoaderCircle } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export interface DropdownOption {
  label: string;
  value: string;
  disabled?: boolean;
}

export interface DropdownProps {
  options: readonly DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  className?: string;
  id?: string;
}

export function Dropdown({
  options,
  value,
  onChange,
  placeholder = 'Select an option',
  label,
  disabled = false,
  loading = false,
  error,
  className,
  id,
}: DropdownProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const selected = options.find((option) => option.value === value);
  // Radix reserves "" for the placeholder. Prefix every option so an explicit
  // empty/default option can be selected without colliding with real API values.
  const internalValue = value !== '' || selected ? `option:${value}` : '';

  return (
    <div className={cn('min-w-0 space-y-1.5', className)}>
      {label && (
        <label htmlFor={controlId} className="block text-sm font-medium">
          {label}
        </label>
      )}
      <Select
        value={internalValue}
        onValueChange={(next) => onChange(next.slice('option:'.length))}
        disabled={disabled || loading}
      >
        <SelectTrigger
          id={controlId}
          aria-label={label ? undefined : placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${controlId}-error` : undefined}
          aria-busy={loading}
        >
          {loading && (
            <LoaderCircle
              className="text-muted-foreground size-4 shrink-0 animate-spin motion-reduce:animate-none"
              aria-hidden="true"
            />
          )}
          <SelectValue data-slot="select-value" placeholder={placeholder}>
            {loading ? 'Loading…' : selected?.label}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={`option:${option.value}`}
              disabled={option.disabled ?? false}
              textValue={option.label}
            >
              {option.label}
            </SelectItem>
          ))}
          {options.length === 0 && (
            <p className="text-muted-foreground px-2 py-3 text-sm">
              No options available
            </p>
          )}
        </SelectContent>
      </Select>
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
