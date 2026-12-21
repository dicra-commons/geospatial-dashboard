/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useEffect, useState } from 'react';

// Accessibility preferences shared by all DiCRA apps on the domain, kept in localStorage and
// applied as classes on <html> before the first paint:
//   hc            High contrast: darker text and control colours that reach 4.5 to 1 (the hc: Tailwind variant)
//   ts-lg, ts-xl  Text size large (112.5 percent) and larger (125 percent), the rem based layout follows
const CONTRAST_KEY = 'dicra-high-contrast';
const SIZE_KEY = 'dicra-text-size';

export type TextSize = 'normal' | 'large' | 'larger';

type AccessibilityContextType = {
  highContrast: boolean;
  toggleHighContrast: () => void;
  textSize: TextSize;
  setTextSize: (size: TextSize) => void;
};

const AccessibilityContext = createContext<AccessibilityContextType | null>(null);

function readContrast(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(CONTRAST_KEY) === 'on';
  } catch {
    return false;
  }
}

function readTextSize(): TextSize {
  if (typeof window === 'undefined') return 'normal';
  try {
    const v = localStorage.getItem(SIZE_KEY);
    return v === 'large' || v === 'larger' ? v : 'normal';
  } catch {
    return 'normal';
  }
}

function applyTextSize(size: TextSize) {
  const root = document.documentElement;
  root.classList.remove('ts-lg', 'ts-xl');
  if (size === 'large') root.classList.add('ts-lg');
  if (size === 'larger') root.classList.add('ts-xl');
}

export function HighContrastProvider({ children }: { children: React.ReactNode }) {
  const [highContrast, setHighContrast] = useState<boolean>(() => {
    const on = readContrast();
    if (on && typeof document !== 'undefined') document.documentElement.classList.add('hc');
    return on;
  });
  const [textSize, setTextSizeState] = useState<TextSize>(() => {
    const size = readTextSize();
    if (typeof document !== 'undefined') applyTextSize(size);
    return size;
  });

  useEffect(() => {
    document.documentElement.classList.toggle('hc', highContrast);
    try {
      localStorage.setItem(CONTRAST_KEY, highContrast ? 'on' : 'off');
    } catch {
      // storage unavailable, the choice lasts for this page only
    }
  }, [highContrast]);

  useEffect(() => {
    applyTextSize(textSize);
    try {
      localStorage.setItem(SIZE_KEY, textSize);
    } catch {
      // storage unavailable, the choice lasts for this page only
    }
  }, [textSize]);

  const toggleHighContrast = () => setHighContrast((v) => !v);
  const setTextSize = (size: TextSize) => setTextSizeState(size);

  return (
    <AccessibilityContext.Provider value={{ highContrast, toggleHighContrast, textSize, setTextSize }}>
      {children}
    </AccessibilityContext.Provider>
  );
}

function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) {
    throw new Error('useHighContrast and useTextSize must be used within HighContrastProvider');
  }
  return ctx;
}

export function useHighContrast() {
  const { highContrast, toggleHighContrast } = useAccessibility();
  return { highContrast, toggleHighContrast };
}

export function useTextSize() {
  const { textSize, setTextSize } = useAccessibility();
  return { textSize, setTextSize };
}
