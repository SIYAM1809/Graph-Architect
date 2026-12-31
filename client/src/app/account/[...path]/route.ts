import type { NextRequest } from 'next/server';

// Keep both OAuth cookies first-party, even when the socket server is on another site.
async function relay(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (
    !/^\/account\/(?:me|logout|socket-ticket|(?:github|google)\/(?:login|callback)|projects(?:\/[\w-]{1,100}){0,2})$/.test(
      pathname,
    )
  )
    return new Response(null, { status: 404 });
  const endpoint =
    process.env.NEXT_PUBLIC_SOCKET_URL ||
    (process.env.NODE_ENV === 'development' ? 'http://localhost:5000' : '');
  if (!endpoint) return new Response(null, { status: 503 });
  const headers = new Headers({ 'X-Graph-Relay': '1' });
  // Never send the frontend host's other cookies, credentials or forwarding headers.
  const cookies = req.cookies
    .getAll()
    .filter(
      ({ name, value }) =>
        /^(?:__Host-)?ga(?:-login)?$/.test(name) && /^[\w-]{43}$/.test(value),
    );
  if (cookies.length)
    headers.set(
      'cookie',
      cookies.map(({ name, value }) => name + '=' + value).join('; '),
    );
  const post = req.method === 'POST';
  if (post) {
    const origin = req.headers.get('origin');
    if (!origin || origin !== req.nextUrl.origin)
      return new Response(null, { status: 403 });
    headers.set('origin', origin);
    headers.set('content-type', 'application/json');
  }
  const body = post ? await req.text() : undefined;
  if (body && body.length > 32768) return new Response(null, { status: 413 });
  try {
    const upstream = await fetch(new URL(pathname + search, endpoint), {
      method: req.method,
      headers,
      body,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(45000),
    });
    const out = new Headers({
      'Cache-Control': 'private, no-store',
      'Referrer-Policy': 'no-referrer',
    });
    for (const name of ['location', 'content-type']) {
      const value = upstream.headers.get(name);
      if (value) out.set(name, value);
    }
    for (const value of upstream.headers.getSetCookie()) {
      if (/^(?:__Host-)?ga(?:-login)?=/.test(value))
        out.append('Set-Cookie', value);
    }
    return new Response(upstream.body, {
      status: upstream.status,
      headers: out,
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
export { relay as GET, relay as POST };
