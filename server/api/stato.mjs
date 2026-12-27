import { getCache } from '@vercel/functions';
// Stato condiviso: { idProdotto: { v: 1 preso | 0 no, t: quando } }. Per ogni prodotto vince la modifica più recente.
const KEY = 'stato-v1', TTL = 60 * 60 * 24 * 30;
let mem = {};
const H = {
  'access-control-allow-origin': 'https://sampoai67.github.io',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
  'access-control-allow-headers': 'content-type',
  'cache-control': 'no-store', 'content-type': 'application/json',
};
const merge = (a, b) => {
  const o = { ...a }; let n = 0;
  for (const [i, x] of Object.entries(b || {})) {
    if (!/^p-[a-zà-ú0-9-]{1,90}$/.test(i) || !x || !Number.isFinite(x.t) || x.t > Date.now() + 864e5) continue;
    if (!o[i] && Object.keys(o).length >= 100) continue;
    if (!o[i] || x.t > o[i].t) { o[i] = { v: x.v ? 1 : 0, t: x.t }; n++; }
  }
  return [o, n];
};
const load = async () => { [mem] = merge(mem, await getCache().get(KEY)); return mem; };
const out = (s = 200) => new Response(JSON.stringify(mem), { status: s, headers: H });
export function OPTIONS() { return new Response(null, { status: 204, headers: H }); }
export async function GET() { await load(); return out(); }
export async function POST(req) {
  const txt = await req.text(); let b;
  if (txt.length > 20000) return new Response('{}', { status: 413, headers: H });
  try { b = JSON.parse(txt); } catch { return new Response('{}', { status: 400, headers: H }); }
  await load();
  const [m, n] = merge(mem, b); mem = m;
  if (n) await getCache().set(KEY, mem, { ttl: TTL });
  return out();
}
