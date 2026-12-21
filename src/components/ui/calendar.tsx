/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import * as React from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@radix-ui/react-icons';
import { DayPicker } from 'react-day-picker';
import 'react-day-picker/style.css';

import { cn } from '../../lib/utils';

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

function Calendar({
  className,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('p-3 space-y-2', className)}
      components={
        {
          IconLeft: () => <ChevronLeftIcon className="h-5 w-5" />,
          IconRight: () => <ChevronRightIcon className="h-5 w-5" />,
        } as any
      }
      {...props}
    />
  );
}
Calendar.displayName = 'Calendar';

export { Calendar };
