import path from 'path';
import fs from 'fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  base: '/geospatial/',
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'network-performance-logger',
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url === '/api/log-performance' && req.method === 'POST') {
            let body = '';
            req.on('data', (chunk) => {
              body += chunk;
            });
            req.on('end', () => {
              try {
                const logs = JSON.parse(body);
                const logsArray = Array.isArray(logs) ? logs : [logs];
                let logLines = '';

                for (const log of logsArray) {
                  const timeStr = log.timestamp || new Date().toISOString();
                  if (log.type === 'asset') {
                    const sizeStr =
                      log.size !== undefined ? `${log.size}B` : 'unknown size';
                    logLines += `[${timeStr}] [ASSET] [${log.assetType?.toUpperCase() || 'OTHER'}] ${log.url} - Size: ${sizeStr} - Duration: ${log.duration}ms\n`;
                  } else {
                    const statusStr =
                      log.status !== undefined ? log.status : 'error';
                    const errorStr = log.error ? ` - Error: ${log.error}` : '';
                    logLines += `[${timeStr}] [API] [${log.type.toUpperCase()}] ${log.method || 'GET'} ${log.url} - Status: ${statusStr} - Duration: ${log.duration}ms${errorStr}\n`;
                  }
                }

                if (logLines) {
                  const logPath = path.resolve(
                    process.cwd(),
                    'network_performance.log',
                  );
                  fs.appendFileSync(logPath, logLines, 'utf8');
                }

                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ status: 'success' }));
              } catch (err) {
                console.error('Error handling performance log request:', err);
                res.writeHead(400, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Failed to process logs' }));
              }
            });
          } else if (
            req.url === '/api/log-performance' &&
            req.method === 'GET'
          ) {
            const logPath = path.resolve(
              process.cwd(),
              'network_performance.log',
            );
            if (fs.existsSync(logPath)) {
              res.writeHead(200, {
                'Content-Type': 'text/plain',
                'Content-Disposition':
                  'attachment; filename="network_performance.log"',
              });
              fs.createReadStream(logPath).pipe(res);
            } else {
              res.writeHead(404, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'Log file not found' }));
            }
          } else if (
            req.url === '/api/log-performance' &&
            req.method === 'DELETE'
          ) {
            const logPath = path.resolve(
              process.cwd(),
              'network_performance.log',
            );
            try {
              if (fs.existsSync(logPath)) {
                fs.writeFileSync(logPath, '', 'utf8');
              }
              res.writeHead(200, { 'Content-Type': 'application/json' });
              res.end(
                JSON.stringify({ status: 'success', message: 'Logs cleared' }),
              );
            } catch (err) {
              console.error('Error clearing performance log file:', err);
              res.writeHead(500, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'Failed to clear logs' }));
            }
          } else {
            next();
          }
        });
      },
    },
  ],
  // base: '/unfpa-population/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  optimizeDeps: {
    // maplibre-gl ships its tile-decoding worker as a separate worker entry
    // (maplibre-gl-worker.mjs). esbuild's dependency pre-bundler doesn't
    // preserve that split-out worker file in node_modules/.vite/deps, so the
    // worker 404s at runtime and every map is left blank. Excluding the
    // package from pre-bundling makes Vite load it as-shipped instead.
    exclude: ['maplibre-gl'],
  },
  build: {
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      output: {
        entryFileNames: 'assets/[hash]-[name].js',
        chunkFileNames: 'assets/[hash]-[name].js',
        assetFileNames: 'assets/[hash]-[name].[ext]',
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (
              id.includes('apexcharts') ||
              id.includes('react-apexcharts') ||
              id.includes('recharts')
            ) {
              return 'vendor-charts';
            }
            if (
              id.includes('maplibre-gl') ||
              id.includes('pmtiles') ||
              id.includes('maplibre-cog-protocol') ||
              id.includes('mapbox-gl-draw') ||
              id.includes('geojson') ||
              id.includes('turf') ||
              // geotiff decodes the COG rasters that maplibre-cog-protocol
              // renders. Leaving it out of this bucket put its codec
              // internals (ZSTDDecoder, Lerc, etc.) in vendor-core while
              // their only consumer (maplibre-cog-protocol) stayed in
              // vendor-gis, producing a vendor-gis <-> vendor-core circular
              // chunk that crashed with a TDZ ReferenceError at load time.
              id.includes('geotiff')
            ) {
              return 'vendor-gis';
            }
            if (id.includes('dayjs')) {
              return 'vendor-dayjs';
            }
            if (
              id.includes('framer-motion') ||
              id.includes('lucide-react') ||
              id.includes('@radix-ui')
            ) {
              return 'vendor-ui';
            }
            if (id.includes('xlsx') || id.includes('papaparse')) {
              return 'vendor-data';
            }
            return 'vendor-core';
          }
        },
      },
    },
  },

  server: {
    port: 5173,
    // CORS bypass for local development only
    // Requests to /api-proxy/* are forwarded to the real API server.
    // `changeOrigin` rewrites the Host header so the server sees a same-origin
    // request, eliminating CORS pre-flight failures.
    // Remove (or disable via env flag) before deploying to production.
    // proxy: {
    //   '/api-proxy': {
    //     target: 'https://dicra.nabard.org',
    //     changeOrigin: true,
    //     secure: true, // set to false if the target uses a self-signed cert
    //     rewrite: (path) => path.replace(/^\/api-proxy/, ''),
    //   },
    // },
  },
});
