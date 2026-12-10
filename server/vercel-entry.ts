import type { IncomingMessage, ServerResponse } from 'http';
import { app } from './app.ts';

export default function handler(req: IncomingMessage, res: ServerResponse) {
  const rawUrl = req.url || '/api';
  const parsed = new URL(rawUrl, 'http://localhost');
  const forwardedPath = parsed.searchParams.get('__path');

  if (forwardedPath !== null) {
    parsed.searchParams.delete('__path');
  }

  const remainingSearch = parsed.searchParams.toString();
  const suffix = remainingSearch ? `?${remainingSearch}` : '';

  if (
    forwardedPath !== null &&
    (parsed.pathname === '/api/index' ||
      parsed.pathname === '/api/index.js' ||
      parsed.pathname === '/api' ||
      parsed.pathname === '/')
  ) {
    const cleanSubpath = forwardedPath.replace(/^\/+/, '');
    req.url = cleanSubpath ? `/api/${cleanSubpath}${suffix}` : `/api${suffix}`;
  } else if (!parsed.pathname.startsWith('/api')) {
    const cleanPath = parsed.pathname.replace(/^\/+/, '');
    req.url = cleanPath ? `/api/${cleanPath}${suffix}` : `/api${suffix}`;
  } else {
    req.url = `${parsed.pathname}${suffix}`;
  }

  return app(req, res);
}
