import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import contactHandler from './api/contact';
import chatHandler from './api/chat';

function localApiMiddleware(env: Record<string, string>): Plugin {
  return {
    name: 'local-api-middleware',
    configureServer(server) {
      // Populate Node process.env for local serverless handlers (server-side only, never bundled)
      for (const [k, v] of Object.entries(env)) {
        if (!k.startsWith('VITE_') && v !== undefined && process.env[k] === undefined) {
          process.env[k] = v;
        }
      }

      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0];
        if (url !== '/api/contact' && url !== '/api/chat') {
          return next();
        }

        const chunks: Buffer[] = [];
        req.on('data', (chunk: Buffer) => chunks.push(chunk));
        req.on('end', async () => {
          let parsedBody: Record<string, unknown> = {};
          try {
            const raw = Buffer.concat(chunks).toString('utf8');
            if (raw) parsedBody = JSON.parse(raw);
          } catch {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Invalid JSON body' }));
            return;
          }

          const mockRes = {
            status(code: number) {
              res.statusCode = code;
              return {
                json(payload: unknown) {
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify(payload));
                },
              };
            },
          };

          const mockReq = {
            method: req.method,
            headers: req.headers,
            body: parsedBody,
          };

          try {
            if (url === '/api/contact') {
              await contactHandler(mockReq, mockRes);
            } else {
              await chatHandler(mockReq, mockRes);
            }
          } catch (err) {
            console.error('Local API middleware error:', err);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Internal server error' }));
          }
        });
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), localApiMiddleware(env)],
    build: {
      emptyOutDir: true,
      rollupOptions: {
        output: {
          manualChunks: {
            'three-vendor': ['three', '@react-three/fiber', '@react-three/drei'],
            'motion-vendor': ['framer-motion'],
            'supabase-vendor': ['@supabase/supabase-js'],
          },
        },
      },
    },
  };
});
