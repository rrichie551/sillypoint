import { defineConfig, loadEnv, type Plugin } from 'vite';
import { resolve } from 'node:path';
import { handle, type Env } from './functions/_lib/app';

// In development, /api/* runs the same handler that Cloudflare runs, with an in-memory stats table.
function devApi(env: Env): Plugin {
  const rows = new Map<string, number>();
  const DB = {
    prepare(sql: string) {
      return {
        bind(...v: any[]) {
          return {
            async run() { const k = `${v[0]}|${v[1]}`; rows.set(k, (rows.get(k) || 0) + 1); return {}; },
            async all() { return { results: [...rows].filter(([k]) => k.startsWith(`${v[0]}|`)).map(([k, n]) => ({ bucket: Number(k.split('|')[1]), n })) as any[] }; },
          };
        },
      };
    },
  };
  return {
    name: 'dev-api',
    configureServer(server) { server.middlewares.use(mw); },
    configurePreviewServer(server) { server.middlewares.use(mw); },
  };
  async function mw(req: any, res: any, next: any) {
    if (!req.url?.startsWith('/api/')) return next();
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c);
    const r = await handle(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }), { ...env, DB });
    res.statusCode = r.status;
    r.headers.forEach((v: string, k: string) => res.setHeader(k, v));
    res.end(Buffer.from(await r.arrayBuffer()));
  }
}

export default defineConfig(({ mode }) => {
  const e = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [devApi({ LAUNCH_DATE: e.LAUNCH_DATE, TOKEN_SECRET: e.TOKEN_SECRET || 'dev-secret', PRICE_LABEL_MONTHLY: e.PRICE_LABEL_MONTHLY, PRICE_LABEL_YEARLY: e.PRICE_LABEL_YEARLY, TRIAL_DAYS: e.TRIAL_DAYS, STRIPE_SECRET_KEY: e.STRIPE_SECRET_KEY, STRIPE_PRICE_MONTHLY: e.STRIPE_PRICE_MONTHLY, STRIPE_PRICE_YEARLY: e.STRIPE_PRICE_YEARLY })],
    build: {
      target: 'es2020',
      rollupOptions: { input: { main: resolve(__dirname, 'index.html') } },
      chunkSizeWarningLimit: 1200,
    },
    test: { include: ['tests/unit/**/*.test.ts'] },
  };
});
