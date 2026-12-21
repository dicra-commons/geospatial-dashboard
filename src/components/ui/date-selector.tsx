/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { DayPicker } from 'react-day-picker';
import { CalendarIcon } from 'lucide-react';
import { useMemo } from 'react';
import { Button } from './button';

export function DateSelector({
  selected,
  onSelect,
  disabled,
  inline = false, // <-- NEW PROP
}: {
  selected: string | undefined;
  onSelect: (d: string | undefined) => void;
  disabled: any;
  inline?: boolean; // <-- NEW PROP TYPE
}) {
  // Convert allowed Set logic unchanged...
  const allowedSet = useMemo(() => {
    if (!disabled) return null;
    if (typeof disabled === 'function') return null;
    if (Array.isArray(disabled)) {
      const s = new Set<string>();
      disabled.forEach((d: any) => {
        if (!d) return;
        const dt: Date = d instanceof Date ? d : new Date(d);
        s.add(dt.toDateString());
      });
      return s;
    }
    return null;
  }, [disabled]);

  const dayDisabled = allowedSet
    ? (date: Date) => !allowedSet.has(date.toDateString())
    : typeof disabled === 'function'
    ? disabled
    : undefined;

  const parseDDMMYYYY = (s?: string): Date | undefined => {
    if (!s) return undefined;
    const [dd, mm, yyyy] = s.split('-');
    return new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
  };

  const formatDDMMYYYY = (d?: Date | null): string | undefined => {
    if (!d) return undefined;
    const dd = `${d.getDate() < 10 ? '0' : ''}${d.getDate()}`;
    const mm = `${d.getMonth() + 1 < 10 ? '0' : ''}${d.getMonth() + 1}`;
    return `${dd}-${mm}-${d.getFullYear()}`;
  };

  const selectedDateForPicker = parseDDMMYYYY(selected);

  // INLINE MODE to return only the calendar
  if (inline) {
    return (
      <div className="w-[320px] p-2 ">
        <DayPicker
          mode="single"
          selected={selectedDateForPicker}
          onSelect={(date) => {
            const formatted = formatDDMMYYYY(date || undefined);
            onSelect(formatted);
          }}
          disabled={dayDisabled}
          captionLayout="dropdown"
          fromYear={2000}
          toYear={2030}
        />
      </div>
    );
  }

  // DEFAULT MODE to popover with trigger button
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={'default'}
          className="w-full
                    whitespace-nowrap rounded-sm text-xs md:text-sm
                    px-3 py-1 md:px-3 md:py-2
                    font-medium border hover:cursor-pointer
                    hover:border hover:border-black hover:bg-white hover:text-black
                    bg-[#C47B55] hc:bg-[#AB613B] text-white border-transparent
                  "
        >
          <CalendarIcon className="h-4 w-4" />
          {selected ? selected : 'Select Date'}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        className="w-auto p-2 bg-white shadow-lg rounded-lg z-50"
        align="center"
      >
        <DayPicker
          mode="single"
          selected={selectedDateForPicker}
          onSelect={(date) => {
            const formatted = formatDDMMYYYY(date || undefined);
            onSelect(formatted);
          }}
          disabled={dayDisabled}
          captionLayout="dropdown"
          fromYear={2000}
          toYear={2030}
        />
      </PopoverContent>
    </Popover>
  );
}
