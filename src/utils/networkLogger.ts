/* eslint-disable @typescript-eslint/no-explicit-any */

interface LogEntry {
  timestamp: string;
  type: 'fetch' | 'xhr' | 'asset';
  url: string;
  method?: string;
  status?: number;
  duration: number;
  assetType?: string;
  size?: number;
  error?: string;
}

let logQueue: LogEntry[] = [];
let timeoutId: any = null;

// Keep original fetch reference to send logs without interception
const originalFetch = typeof window !== 'undefined' ? window.fetch : (() => Promise.reject('No window.fetch')) as any;

function formatLogEntry(log: LogEntry): string {
  const timeStr = log.timestamp || new Date().toISOString();
  if (log.type === 'asset') {
    const sizeStr = log.size !== undefined ? `${log.size}B` : 'unknown size';
    return `[${timeStr}] [ASSET] [${log.assetType?.toUpperCase() || 'OTHER'}] ${log.url} - Size: ${sizeStr} - Duration: ${log.duration}ms\n`;
  } else {
    const statusStr = log.status !== undefined ? log.status : 'error';
    const errorStr = log.error ? ` - Error: ${log.error}` : '';
    return `[${timeStr}] [API] [${log.type.toUpperCase()}] ${log.method || 'GET'} ${log.url} - Status: ${statusStr} - Duration: ${log.duration}ms${errorStr}\n`;
  }
}

function sendQueue() {
  if (!import.meta.env.DEV) return;
  if (logQueue.length === 0) return;
  const payload = [...logQueue];
  logQueue = [];

  originalFetch('/api/log-performance', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  }).catch((err: any) => {
    console.error('Failed to send performance logs:', err);
  });
}

function queueLog(entry: LogEntry) {
  // Always save formatted log to sessionStorage for direct client download
  try {
    const formatted = formatLogEntry(entry);
    const existing = sessionStorage.getItem('network_performance_logs') || '';
    sessionStorage.setItem('network_performance_logs', existing + formatted);
  } catch (err) {
    console.warn('Failed to save log to sessionStorage:', err);
  }

  // Only call server performance API in local development mode
  if (import.meta.env.DEV) {
    logQueue.push(entry);

    if (logQueue.length >= 10) {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      sendQueue();
    } else if (!timeoutId) {
      timeoutId = setTimeout(() => {
        timeoutId = null;
        sendQueue();
      }, 1000);
    }
  }
}

// Check if a URL belongs to Vite development or internal endpoints
function isDevResource(url: string): boolean {
  if (!url) return true;
  return (
    url.includes('/api/log-performance') ||
    url.includes('node_modules') ||
    url.includes('/@vite/') ||
    url.includes('/@fs/') ||
    url.includes('/@id/') ||
    url.includes('vite/client') ||
    url.includes('hot-update') ||
    url.includes('__vite_ping') ||
    url.includes('ws://') ||
    url.includes('wss://') ||
    /\.(tsx|ts|jsx|js|css\.ts)$/.test(url.split('?')[0]) // Vite dev module TS/JS files
  );
}

export function initNetworkLogger() {
  if (typeof window === 'undefined') return;

  // Clear previous logs on startup/reload
  try {
    sessionStorage.removeItem('network_performance_logs');
  } catch (err) {}

  if (import.meta.env.DEV) {
    originalFetch('/api/log-performance', { method: 'DELETE' }).catch((err: any) => {
      console.error('Failed to clear performance logs:', err);
    });
  }

  // 1. Intercept Fetch
  if (window.fetch && !(window as any).__network_logger_fetch_patched__) {
    (window as any).__network_logger_fetch_patched__ = true;

    window.fetch = async function (this: any, ...args: any[]) {
      const start = performance.now();
      const timestamp = new Date().toISOString();
      let url = '';
      let method = 'GET';

      if (typeof args[0] === 'string') {
        url = args[0];
      } else if (args[0] instanceof Request) {
        url = args[0].url;
        method = args[0].method || 'GET';
      } else if (args[0] && typeof args[0] === 'object' && 'href' in args[0]) {
        url = (args[0] as URL).href;
      }

      if (args[1] && args[1].method) {
        method = args[1].method;
      }

      // Bypass log calls to prevent infinite loops
      if (url.includes('/api/log-performance')) {
        return originalFetch.apply(this, args as any);
      }

      try {
        const response = await originalFetch.apply(this, args as any);
        const duration = performance.now() - start;

        // Skip dev tooling noise
        if (!isDevResource(url)) {
          queueLog({
            timestamp,
            type: 'fetch',
            url,
            method,
            status: response.status,
            duration: Math.round(duration),
          });
        }
        return response;
      } catch (error: any) {
        const duration = performance.now() - start;
        if (!isDevResource(url)) {
          queueLog({
            timestamp,
            type: 'fetch',
            url,
            method,
            status: 0,
            duration: Math.round(duration),
            error: error instanceof Error ? error.message : String(error),
          });
        }
        throw error;
      }
    };
  }

  // 2. Intercept XMLHttpRequest
  if (window.XMLHttpRequest && !(window as any).__network_logger_xhr_patched__) {
    (window as any).__network_logger_xhr_patched__ = true;

    const originalOpen = XMLHttpRequest.prototype.open;
    const originalSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function (
      this: any,
      method: string,
      url: string | URL,
      ...args: any[]
    ) {
      this._method = method;
      this._url = typeof url === 'string' ? url : (url as URL).href;
      this._startTime = performance.now();
      this._timestamp = new Date().toISOString();
      return originalOpen.apply(this, [method, url, ...args] as any);
    } as any;

    XMLHttpRequest.prototype.send = function (this: any, ...args: any[]) {
      const url = this._url;
      if (url && url.includes('/api/log-performance')) {
        return originalSend.apply(this, args as any);
      }

      this.addEventListener('loadend', () => {
        const duration = performance.now() - this._startTime;
        const timestamp = this._timestamp || new Date().toISOString();
        const method = this._method || 'UNKNOWN';

        if (url && !isDevResource(url)) {
          queueLog({
            timestamp,
            type: 'xhr',
            url,
            method,
            status: this.status,
            duration: Math.round(duration),
          });
        }
      });

      return originalSend.apply(this, args as any);
    };
  }

  // 3. Observe non-API resources using PerformanceObserver
  if (window.PerformanceObserver) {
    try {
      const observer = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry: any) => {
          // Only look at resource entries
          if (entry.entryType !== 'resource') return;

          // Skip fetch/xhr since we intercept them directly to get status & method
          if (entry.initiatorType === 'fetch' || entry.initiatorType === 'xmlhttprequest') {
            return;
          }

          const url = entry.name;
          if (isDevResource(url)) return;

          // Enqueue asset load info
          queueLog({
            timestamp: new Date().toISOString(),
            type: 'asset',
            url,
            duration: Math.round(entry.duration),
            assetType: entry.initiatorType || 'other',
            size: entry.transferSize || entry.encodedBodySize || 0,
          });
        });
      });

      observer.observe({ entryTypes: ['resource'] });
    } catch (e) {
      console.warn('PerformanceObserver registration failed:', e);
    }
  }

  // 4. Ensure any remaining logs are flushed when navigating away
  window.addEventListener('pagehide', () => {
    if (import.meta.env.DEV && logQueue.length > 0) {
      try {
        const blob = new Blob([JSON.stringify(logQueue)], { type: 'application/json' });
        navigator.sendBeacon('/api/log-performance', blob);
      } catch (err) {
        console.error('Failed to flush logs during pagehide via sendBeacon:', err);
      }
    }
  });
}
