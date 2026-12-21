import React from 'react';

interface ValueLineProps {
  data?: {
    min?: number | null;
    avg?: number | null;
    max?: number | null;
  };
}

const ValueLine: React.FC<ValueLineProps> = ({ data = {} }) => {
  // Normalize data (default 0 for missing values)
  const min = data.min ?? 0;
  const avg = data.avg ?? 0;
  const max = data.max ?? 0;

  const points = [
    { label: 'Min', value: min },
    { label: 'Avg', value: avg },
    { label: 'Max', value: max },
  ];

  return (
    <div className="w-full flex flex-col items-center justify-center">
      {/* Line with Dots */}
      <div className="relative w-full max-w-md h-10 flex items-center justify-between">
        {/* Connecting line */}
        <div className="absolute left-0 right-0 h-0.5 bg-[#D9D9D9] top-1/2 -translate-y-1/2" />

        {points.map((p, i) => (
          <div
            key={i}
            className="relative flex flex-col items-center justify-center"
          >
            {/* Value (top) */}
            <div className="font-mono absolute -top-6 text-sm font-medium text-foreground">
              {p.value}
            </div>

            {/* Dot */}
            <div className="w-3 h-3 rounded-full bg-[#D9D9D9] relative z-10" />

            {/* Label (bottom) */}
            <div className="absolute -bottom-5 text-xs text-muted-foreground">
              {p.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ValueLine;
