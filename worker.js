import chatHandler from './api/chat.js';
import leadHandler from './api/lead.js';
import leaderProfileHandler from './api/leader-profile.js';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

async function runVercelHandler(handler, request) {
  const url = new URL(request.url);
  const query = {};
  for (const [k, v] of url.searchParams.entries()) {
    query[k] = v;
  }

  const headers = {};
  for (const [k, v] of request.headers.entries()) {
    headers[k.toLowerCase()] = v;
  }

  let body = undefined;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    const ct = headers['content-type'] || '';
    const raw = await request.text();
    if (ct.includes('application/json')) {
      try {
        body = raw ? JSON.parse(raw) : {};
      } catch {
        body = raw;
      }
    } else {
      body = raw;
    }
  }

  const req = {
    method: request.method,
    url: url.pathname + url.search,
    headers,
    query,
    body,
    socket: { remoteAddress: headers['cf-connecting-ip'] || 'unknown' },
  };

  let statusCode = 200;
  const resHeaders = new Headers();
  let ended = false;
  let responseBody = '';

  const res = {
    setHeader(k, v) {
      if (Array.isArray(v)) {
        resHeaders.delete(k);
        for (const item of v) resHeaders.append(k, String(item));
      } else {
        resHeaders.set(k, String(v));
      }
      return res;
    },
    getHeader(k) {
      return resHeaders.get(k);
    },
    status(code) {
      statusCode = code;
      return res;
    },
    json(data) {
      resHeaders.set('Content-Type', 'application/json; charset=utf-8');
      responseBody = JSON.stringify(data);
      ended = true;
      return res;
    },
    send(data) {
      if (typeof data === 'object' && data !== null && !(data instanceof Uint8Array)) {
        return res.json(data);
      }
      responseBody = data ?? '';
      ended = true;
      return res;
    },
    end(data) {
      if (data !== undefined) responseBody = data;
      ended = true;
      return res;
    },
  };

  await handler(req, res);
  if (!ended) responseBody = responseBody || '';
  return new Response(responseBody, { status: statusCode, headers: resHeaders });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname, search } = url;

    // 1. Reverse proxy /troly and /troly/* to Chị Vân's Assistant app on Vercel
    if (pathname === '/troly' || pathname.startsWith('/troly/')) {
      const targetUrl = `https://tro-ly-khanh-van.vercel.app${pathname}${search}`;
      const proxyReq = new Request(targetUrl, request);
      return fetch(proxyReq);
    }

    // 2. API routes
    if (pathname === '/api/chat') return runVercelHandler(chatHandler, request);
    if (pathname === '/api/lead') return runVercelHandler(leadHandler, request);
    if (pathname === '/api/leader-profile') return runVercelHandler(leaderProfileHandler, request);

    // 3. Static SPA assets (with cleanUrls + SPA fallback)
    const assetRes = await env.ASSETS.fetch(request);
    const out = new Response(assetRes.body, assetRes);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) {
      if (!out.headers.has(k)) out.headers.set(k, v);
    }
    return out;
  },
};
