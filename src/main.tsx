import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import ToastCustom from './components/Toast/ToastCustom.tsx';
import { ThemeProvider } from './hooks/use-theme.tsx';
import { initNetworkLogger } from './utils/networkLogger.ts';
import { HighContrastProvider } from './hooks/use-high-contrast.tsx';

// Initialize network performance logging
initNetworkLogger();


createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ThemeProvider>
      <HighContrastProvider>
        <App />
      </HighContrastProvider>
      <ToastCustom />
    </ThemeProvider>
  </StrictMode>
);
