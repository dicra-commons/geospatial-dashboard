import * as React from 'react';
import { cn } from '@/lib/utils';

interface SvgIconProps extends React.HTMLAttributes<HTMLSpanElement> {
  src: string; // SVG file imported with ?raw
  size?: number; // default Lucide size
}

export function SvgIcon({ src, size = 24, className, ...props }: SvgIconProps) {
  return (
    <span
      role="img"
      aria-hidden="true"
      className={cn(
        'inline-flex items-center justify-center text-current [&>svg]:w-full [&>svg]:h-full',
        className
      )}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: src }}
      {...props}
    />
  );
}
