/* eslint-disable @typescript-eslint/no-explicit-any */

export function Tag({
  children,
  className = '',
  selected = false,
  disabled = false,
}: {
  children: any;
  className: any;
  selected: boolean;
  disabled?: boolean;
}) {
  return (
    <span
      className={`
        uppercase text-md tracking-wider font-semibold
        ${disabled ? 'cursor-default' : 'hover:cursor-pointer'}
        ${
          selected
            ? 'underline decoration-2 underline-offset-4'
            : 'no-underline'
        }
        ${className}
      `}
    >
      {children}
    </span>
  );
}
