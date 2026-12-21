// Vercel serverless function. The YouTube key lives ONLY in the server environment (YOUTUBE_API_KEY).
declare const process: { env: Record<string, string | undefined> }
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
function secs(iso: string) { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(iso) ?? []; return (+(m[1] ?? 0)) * 3600 + (+(m[2] ?? 0)) * 60 + +(m[3] ?? 0) }
export async function GET(request: Request) {
  const key = process.env.YOUTUBE_API_KEY
  const sbUrl = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
  const sbKey = process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY
  if (!key || !sbUrl || !sbKey) return json({ error: 'الخادم غير مهيأ: أضيفي YOUTUBE_API_KEY.' }, 500)
  // Only logged-in users may spend the YouTube quota.
  const auth = request.headers.get('authorization') ?? ''
  const who = await fetch(`${sbUrl}/auth/v1/user`, { headers: { authorization: auth, apikey: sbKey } })
  if (!who.ok) return json({ error: 'يجب تسجيل الدخول.' }, 401)
  const q = (new URL(request.url).searchParams.get('q') ?? '').trim().slice(0, 100)
  if (q.length < 2) return json({ error: 'اكتبي حرفين على الأقل.' }, 400)
  const s = new URL('https://www.googleapis.com/youtube/v3/search')
  Object.entries({ part: 'snippet', type: 'video', videoEmbeddable: 'true', videoSyndicated: 'true', videoCategoryId: '10', maxResults: '12', safeSearch: 'moderate', q, key }).forEach(([k, v]) => s.searchParams.set(k, v))
  const r = await fetch(s); const d = await r.json()
  if (!r.ok) return json({ error: d?.error?.errors?.[0]?.reason === 'quotaExceeded' ? 'انتهت حصة البحث اليومية. حاولي غداً.' : 'تعذّر البحث في يوتيوب.' }, 502)
  const ids: string[] = (d.items ?? []).map((i: any) => i.id.videoId).filter(Boolean)
  const dur: Record<string, number> = {}
  if (ids.length) {
    const v = new URL('https://www.googleapis.com/youtube/v3/videos'); v.searchParams.set('part', 'contentDetails'); v.searchParams.set('id', ids.join(',')); v.searchParams.set('key', key)
    const vr = await fetch(v); if (vr.ok) for (const i of (await vr.json()).items ?? []) dur[i.id] = secs(i.contentDetails.duration)
  }
  const txt = (h: string) => h.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
  return json({ items: (d.items ?? []).filter((i: any) => i.id.videoId).map((i: any) => ({ id: i.id.videoId, title: txt(i.snippet.title), channel: txt(i.snippet.channelTitle), thumbnail: i.snippet.thumbnails?.medium?.url ?? i.snippet.thumbnails?.default?.url, duration: dur[i.id.videoId] ?? null })) })
}
