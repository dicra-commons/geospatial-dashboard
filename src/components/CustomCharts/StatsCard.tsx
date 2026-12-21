import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface StatsCardProps {
  title: string;
  value: string | number;
  content: React.ReactNode;
  /** Optional max height for the card */
  maxHeight?: string | number;
  /** Optional additional classes for the card */
  className?: string;
}

const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  content,
  maxHeight = 250,
  className = '',
}) => {
  return (
    <Card
      className={`h-full rounded-lg shadow-sm min-h-[100px] max-h-[${
        typeof maxHeight === 'number' ? maxHeight + 'px' : maxHeight
      }] flex flex-col ${className}`}
    >
      {/* Header */}
      <CardHeader>
        <CardTitle className="text-[#454545] font-bold text-[20px] leading-[34.49px] tracking-[0px]">
          {title}
        </CardTitle>
      </CardHeader>

      {/* Content */}
      <CardContent className="flex-1 flex flex-col overflow-hidden">
        {/* Value */}
        <div className="text-[#09090B] font-bold text-[40px] leading-[34.49px] tracking-[-0.65px] mb-2">
          {value}
        </div>

        {/* Dynamic JSX content */}
        <div
          className={`flex-1 w-full h-full overflow-hidden ${
            content ? 'mt-3' : ''
          }`}
        >
          {content}
        </div>
      </CardContent>
    </Card>
  );
};

export default StatsCard;
