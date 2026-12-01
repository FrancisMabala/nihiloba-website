export const dynamic = 'force-dynamic';

type Context = {params: Promise<{path?: string[]}>};
const HEADERS = {'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'};
const QUERY_KEYS = new Set(['page', 'category', 'side', 'origin', 'destination', 'after']);
const PREVIEW_KEYS = ['reference', 'title', 'category', 'side', 'origin_city', 'origin_country',
  'destination_city', 'destination_country', 'departure_at', 'desired_date', 'capacity', 'unit',
  'weight_kg', 'price', 'currency', 'price_basis'] as const;

function preview(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  if (typeof row.reference !== 'string' || !/^MED_[A-Za-z0-9_-]{1,60}$/.test(row.reference)) return null;
  const result = Object.fromEntries(PREVIEW_KEYS.map(key => [key, row[key] ?? null]));
  const source = row.publisher_profile;
  if (source && typeof source === 'object' && !Array.isArray(source)) {
    const profile = source as Record<string, unknown>;
    if (typeof profile.display_name === 'string') {
      const avatar = profile.avatar;
      const url = avatar && typeof avatar === 'object' && !Array.isArray(avatar)
        ? (avatar as Record<string, unknown>).url : null;
      result.publisher_profile = {
        display_name: profile.display_name,
        avatar: typeof url === 'string' && url.startsWith(`/api/meda/listings/${row.reference}/avatar/`)
          ? {url} : null,
      };
    }
  }
  return result;
}

export async function GET(request: Request, context: Context) {
  const path = ((await context.params).path ?? []).join('/');
  const url = new URL(request.url);
  if (path !== 'listings' && !/^listings\/MED_[A-Za-z0-9_-]{1,60}\/avatar\/[A-Za-z0-9_-]{1,160}$/.test(path)) {
    return Response.json({detail: 'meda_unavailable'}, {status: 404, headers: HEADERS});
  }
  if (url.search.length > 700 || [...url.searchParams.keys()].some(key =>
    !QUERY_KEYS.has(key) || url.searchParams.getAll(key).length !== 1) || (path !== 'listings' && url.search)) {
    return Response.json({detail: 'meda_invalid'}, {status: 422, headers: HEADERS});
  }
  try {
    const base = new URL(process.env.SHIDA_API_BASE_URL ?? 'https://api.nihiloba.com');
    if (base.protocol !== 'https:' || base.username || base.password) throw Error('Invalid API origin');
    const upstream = await fetch(new URL(`/api/meda/${path}${url.search}`, base.origin), {
      cache: 'no-store', redirect: 'manual', signal: AbortSignal.timeout(15000),
      headers: {Accept: path === 'listings' ? 'application/json' : 'image/jpeg'},
    });
    if (!upstream.ok) return Response.json({detail: 'meda_unavailable'}, {
      status: upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502, headers: HEADERS,
    });
    if (path !== 'listings') {
      const mime = upstream.headers.get('content-type')?.split(';')[0];
      if (!mime || !['image/jpeg', 'image/png', 'image/webp'].includes(mime)) throw Error('Invalid avatar');
      const bytes = await upstream.arrayBuffer();
      if (bytes.byteLength > 5_000_000) throw Error('Oversized avatar');
      return new Response(bytes, {headers: {...HEADERS, 'Content-Type': mime}});
    }
    const bytes = await upstream.arrayBuffer();
    if (bytes.byteLength > 256_000) throw Error('Oversized listing response');
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    if (!payload || !Array.isArray(payload.items) || payload.items.length > 12) throw Error('Invalid listing response');
    const items = payload.items.map(preview);
    if (items.some((item: unknown) => !item)) throw Error('Invalid listing preview');
    return Response.json({items, page: Number.isInteger(payload.page) ? payload.page : 1,
      has_more: payload.has_more === true}, {headers: HEADERS});
  } catch {
    return Response.json({detail: 'meda_unavailable'}, {status: 503, headers: HEADERS});
  }
}
