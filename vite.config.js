import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

function createApiMiddleware(loader) {
  return async (req, res, next) => {
    if (!req.url?.startsWith('/api/')) return next();

    const routeName = req.url
      .split('?')[0]
      .replace(/^\/api\//, '')
      .replace(/[^a-zA-Z0-9_-]/g, '');
    const handlerPath = path.resolve(process.cwd(), 'api', `${routeName}.js`);
    if (!fs.existsSync(handlerPath)) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'API route not found' }));
      return;
    }

    try {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      const rawBody = Buffer.concat(chunks).toString('utf8');
      req.body = rawBody ? JSON.parse(rawBody) : {};

      const wrappedRes = {
        status(code) {
          res.statusCode = code;
          return this;
        },
        setHeader(k, v) {
          res.setHeader(k, v);
          return this;
        },
        json(payload) {
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(payload));
          return this;
        },
      };

      const mod = await loader(routeName, handlerPath);
      await mod.default(req, wrappedRes);
    } catch (err) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: err?.message || 'Internal server error' }));
    }
  };
}

/**
 * Local dev & preview middleware so Vercel-style /api/* serverless functions
 * work seamlessly during both `npm run dev` and `npm run preview`.
 */
function localApiPlugin() {
  const loadServerEnv = (mode) => {
    const env = loadEnv(mode || 'development', process.cwd(), '');
    if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
      process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
    }
    if (env.GEMINI_MODEL && !process.env.GEMINI_MODEL) {
      process.env.GEMINI_MODEL = env.GEMINI_MODEL;
    }
  };

  return {
    name: 'local-api-middleware',
    configureServer(server) {
      loadServerEnv(server.config.mode);
      server.middlewares.use(
        createApiMiddleware((routeName) => server.ssrLoadModule(`/api/${routeName}.js`))
      );
    },
    configurePreviewServer(server) {
      loadServerEnv(server.config.mode);
      server.middlewares.use(
        createApiMiddleware((_routeName, handlerPath) => import(pathToFileURL(handlerPath).href))
      );
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApiPlugin()],
  build: {
    outDir: 'dist',
  },
});
