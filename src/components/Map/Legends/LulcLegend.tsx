import React from 'react';

const LulcLegend: React.FC = () => {
  const items = [
    { color: '#1A5BAB', label: 'Water' },
    { color: '#358221', label: 'Trees' },
    { color: '#87D19E', label: 'Flooded Vegetation' },
    { color: '#FFDB5C', label: 'Crops' },
    { color: '#ED022A', label: 'Built Area' },
    { color: '#91908e', label: 'Bare Ground' },
    { color: '#F2FAFF', label: 'Snow / Ice' },
    { color: '#C8C8C8', label: 'Clouds' },
    { color: '#C6AD8D', label: 'Rangeland' },
  ];

  return (
    <div className="py-2">
      {/* Change grid-cols-1 to grid-cols-2 */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-left">
        {items.map((item) => (
          <div key={item.label} className="flex items-center gap-3">
            <span
              className="inline-block h-3 w-3 rounded-sm"
              style={{ backgroundColor: item.color }}
            ></span>
            <span className="text-sm">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LulcLegend;
