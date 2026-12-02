import { NextRequest, NextResponse } from 'next/server';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim().replace(/\/+$/, '') || '';

async function proxyToSupabase(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> }
) {
  if (!SUPABASE_URL) {
    return NextResponse.json({ error: 'NEXT_PUBLIC_SUPABASE_URL belum dikonfigurasi' }, { status: 500 });
  }

  const { path } = await context.params;
  const targetUrl = new URL(`${SUPABASE_URL}/${path.join('/')}`);
  targetUrl.search = req.nextUrl.search;

  const headers = new Headers();
  req.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === 'host' || lower === 'connection' || lower === 'content-length') return;
    headers.set(key, value);
  });

  const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
  const body = hasBody ? await req.arrayBuffer() : undefined;

  const upstream = await fetch(targetUrl.toString(), {
    method: req.method,
    headers,
    body: body && body.byteLength > 0 ? body : undefined
  });

  const resHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    const lower = key.toLowerCase();
    if (lower === 'content-encoding' || lower === 'transfer-encoding' || lower === 'content-length') return;
    resHeaders.set(key, value);
  });

  const resBody = await upstream.arrayBuffer();
  return new NextResponse(resBody, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: resHeaders
  });
}

export const GET = proxyToSupabase;
export const POST = proxyToSupabase;
export const PUT = proxyToSupabase;
export const PATCH = proxyToSupabase;
export const DELETE = proxyToSupabase;
export const OPTIONS = proxyToSupabase;
