import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Accessibility, Contrast, X } from 'lucide-react';
import { useHighContrast, useTextSize, type TextSize } from '../hooks/use-high-contrast';
import { ACCESSIBILITY_STATEMENT } from '../content/accessibility-statement';

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
const SIZES: Array<[TextSize, string]> = [
  ['normal', 'Normal'],
  ['large', 'Large'],
  ['larger', 'Larger'],
];

// The Accessibility options dialog: High contrast, text size and the accessibility statement.
// Opened from the sidebar or header control of each app. Escape closes it, Tab stays inside it,
// and focus returns to the control that opened it.
export function AccessibilityMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { highContrast, toggleHighContrast } = useHighContrast();
  const { textSize, setTextSize } = useTextSize();
  const [showStatement, setShowStatement] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    openerRef.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    panel?.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && panel) {
        const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.hasAttribute('disabled'));
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      openerRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;
  const S = ACCESSIBILITY_STATEMENT;
  const ring = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B25D34]';

  // Rendered at the document root so no sidebar or panel stacking context can cover it.
  return createPortal(
    <div className="fixed inset-0 z-[10050] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="a11y-menu-title"
        className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-lg bg-white text-gray-900 shadow-2xl dark:bg-gray-900 dark:text-gray-100"
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3 dark:border-gray-700">
          <h2 id="a11y-menu-title" className="flex items-center gap-2 text-base font-semibold">
            <Accessibility size={18} aria-hidden="true" />
            Accessibility options
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`rounded-full p-1.5 hover:bg-gray-100 dark:hover:bg-gray-800 ${ring}`}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-5 px-5 py-4 text-sm">
          <section aria-labelledby="a11y-display-title">
            <h3 id="a11y-display-title" className="mb-2 font-semibold">
              Display
            </h3>
            <div className="flex items-center justify-between gap-4">
              <span id="a11y-hc-label" className="flex items-center gap-2">
                <Contrast size={16} aria-hidden="true" />
                High contrast
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={highContrast}
                aria-labelledby="a11y-hc-label"
                onClick={toggleHighContrast}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${ring} ${
                  highContrast ? 'bg-[#AB613B]' : 'bg-gray-300 dark:bg-gray-600'
                }`}
              >
                <span
                  className={`absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                    highContrast ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between gap-4">
              <span id="a11y-ts-label">Text size</span>
              <div
                role="group"
                aria-labelledby="a11y-ts-label"
                className="inline-flex overflow-hidden rounded-md border border-gray-300 dark:border-gray-600"
              >
                {SIZES.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={textSize === value}
                    onClick={() => setTextSize(value)}
                    className={`px-3 py-1.5 text-sm ${ring} focus-visible:outline-offset-[-2px] ${
                      textSize === value
                        ? 'bg-[#AB613B] text-white'
                        : 'bg-white text-gray-800 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-100 dark:hover:bg-gray-700'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section aria-labelledby="a11y-statement-title">
            <h3 id="a11y-statement-title" className="mb-2 font-semibold">
              Accessibility statement
            </h3>
            <button
              type="button"
              aria-expanded={showStatement}
              aria-controls="a11y-statement"
              onClick={() => setShowStatement((v) => !v)}
              className={`underline underline-offset-2 ${ring}`}
            >
              {showStatement ? 'Hide the statement' : 'Read the statement'}
            </button>
            {showStatement && (
              <div id="a11y-statement" className="mt-3 space-y-3 leading-relaxed">
                <p className="font-medium">{S.title}</p>
                {S.sections.map((sec) => (
                  <div key={sec.heading}>
                    <h4 className="font-semibold">{sec.heading}</h4>
                    {sec.paragraphs?.map((p) => (
                      <p key={p.slice(0, 40)} className="mt-1">
                        {p}
                      </p>
                    ))}
                    {sec.list && (
                      <ul className="mt-1 list-disc space-y-1 pl-5">
                        {sec.list.map((item) => (
                          <li key={item.slice(0, 40)}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
            <p className="mt-3 text-gray-700 dark:text-gray-300">
              Accessibility feedback and grievances:{' '}
              <a
                href={`mailto:${S.contactEmail}`}
                className={`underline ${ring}`}
                style={{ textDecoration: 'underline' }}
              >
                {S.contactEmail}
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>,
    document.body,
  );
}
