/* eslint-disable react-hooks/exhaustive-deps */
import * as React from 'react';
import { useMediaQuery } from 'react-responsive';

import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

import { getNearestAvailableDate } from '@/utils/formatters';
import { formatDateDisplay } from '@/utils/dateUtils';

interface PopoverDateSelectorProps {
  availableDates: string[];
  dateSelected: string;
  onDateSelect: (date: string) => void;
}

export const PopoverDateSelector: React.FC<PopoverDateSelectorProps> = ({
  availableDates,
  dateSelected,
  onDateSelect,
}) => {
  const isMobile = useMediaQuery({ maxWidth: 768 });

  const [open, setOpen] = React.useState(false);
  const [selectedYears, setSelectedYears] = React.useState<number[]>([]);

  /* helpers */

  const parseYear = (d: string) => Number(d.split('-')[2]);

  const sortedDates = React.useMemo(() => {
    return [...availableDates].sort(
      (a, b) =>
        new Date(a.split('-').reverse().join('-')).getTime() -
        new Date(b.split('-').reverse().join('-')).getTime(),
    );
  }, [availableDates]);

  const availableYears = React.useMemo(() => {
    return Array.from(new Set(sortedDates.map(parseYear))).sort(
      (a, b) => b - a,
    );
  }, [sortedDates]);

  const filteredDates = React.useMemo(() => {
    if (!selectedYears.length) return sortedDates;
    return sortedDates.filter((d) => selectedYears.includes(parseYear(d)));
  }, [sortedDates, selectedYears]);

  /* default selection logic */

  React.useEffect(() => {
    if (!availableDates.length) return;

    const currentYear = new Date().getFullYear();
    setSelectedYears([currentYear]);

    if (!dateSelected) {
      const nearest = getNearestAvailableDate(availableDates);
      if (nearest) onDateSelect(nearest);
    }
  }, [availableDates]);

  /* sync year filter with selected date */

  React.useEffect(() => {
    if (!dateSelected) return;

    const year = parseYear(dateSelected);
    setSelectedYears((prev) => (prev.includes(year) ? prev : [year]));
  }, [dateSelected]);

  /* render */

  return (
    <Popover open={open} onOpenChange={setOpen} data-no-swipe>
      <PopoverTrigger asChild>
        <Button
          size="sm"
          className={`
        flex justify-start
        ${isMobile ? 'w-44' : 'w-full'}
        bg-card text-card-foreground border border-border shadow-sm
        hover:bg-muted
        focus:outline-none focus:ring-2 focus:ring-ring
      `}
        >
          <span className="text-sm font-mono font-semibold text-black dark:text-primary truncate">
            {formatDateDisplay(dateSelected) || 'Select date'}
          </span>
        </Button>
      </PopoverTrigger>

      <PopoverContent
        side={isMobile ? 'bottom' : 'left'}
        align={isMobile ? 'center' : 'start'}
        className={`
      w-72 p-3 rounded-sm shadow-md border border-border
      bg-popover text-popover-foreground
      ${isMobile ? 'mt-2 mx-4' : 'mb-3'}
    `}
      >
        <div className="flex flex-col gap-3">
          {/* Heading */}
          <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground text-center">
            Available Dates
          </div>

          {/* Year Filter */}
          <TooltipProvider>
            <div className="grid grid-cols-4 gap-2 justify-items-center">
              {availableYears.map((year) => {
                const isSelected = selectedYears.includes(year);

                return (
                  <Tooltip key={year} delayDuration={200}>
                    <TooltipTrigger asChild>
                      <Badge
                        onClick={() =>
                          setSelectedYears((prev) =>
                            isSelected
                              ? prev.filter((y) => y !== year)
                              : [...prev, year],
                          )
                        }
                        className={`
                      cursor-pointer px-2 py-1 text-xs rounded-full w-full text-center transition
                      ${
                        isSelected
                          ? 'bg-primary text-primary-foreground border-transparent'
                          : 'bg-card text-card-foreground border border-border hover:bg-muted'
                      }
                    `}
                      >
                        {year}
                      </Badge>
                    </TooltipTrigger>
                    <TooltipContent side="top" align="center">
                      <span className="text-xs">
                        {isSelected ? 'Deselect year' : 'Select year'}
                      </span>
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </div>
          </TooltipProvider>

          {/* Date List */}
          <div className="max-h-64 overflow-y-auto thin-scrollbar flex flex-col gap-1">
            {[...filteredDates].reverse().map((date) => {
              const isActive = date === dateSelected;

              return (
                <button
                  key={date}
                  onClick={() => {
                    onDateSelect(date);
                    setOpen(false);
                  }}
                  className={`
                w-full px-3 py-2 text-sm rounded-md text-center transition
                ${
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'hover:bg-muted'
                }
              `}
                >
                  {formatDateDisplay(date)}
                </button>
              );
            })}

            {!filteredDates.length && (
              <div className="text-xs text-muted-foreground text-center py-2">
                No dates for selected years
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};
