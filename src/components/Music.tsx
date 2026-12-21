import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../lib/supabase'
declare global { interface Window { YT: any; onYouTubeIframeAPIReady?: () => void } }
type Track = { id: string; title: string; channel: string; thumbnail: string; duration?: number | null }
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
const BAD: Record<number, string> = { 2: 'رابط الفيديو غير صالح.', 5: 'تعذّر تشغيل الفيديو في هذا المتصفح.', 100: 'هذا الفيديو غير متاح أو حُذف.', 101: 'صاحب الفيديو لا يسمح بتشغيله داخل المواقع.', 150: 'صاحب الفيديو لا يسمح بتشغيله داخل المواقع.' }
function loadYT(): Promise<void> {
  return new Promise(res => {
    if (window.YT?.Player) return res()
    const prev = window.onYouTubeIframeAPIReady; window.onYouTubeIframeAPIReady = () => { prev?.(); res() }
    if (!document.getElementById('yt-api')) { const s = document.createElement('script'); s.id = 'yt-api'; s.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(s) }
  })
}
export default function Music({ userId }: { userId: string }) {
  const host = useRef<HTMLDivElement>(null); const player = useRef<any>(null); const queue = useRef<Track[]>([]); const pending = useRef<Track | null>(null)
  const [q, setQ] = useState(''); const [results, setResults] = useState<Track[]>([]); const [searching, setSearching] = useState(false); const [searched, setSearched] = useState(false)
  const [favs, setFavs] = useState<Track[]>([]); const [hist, setHist] = useState<Track[]>([])
  const [now, setNow] = useState<Track | null>(null); const [playing, setPlaying] = useState(false); const [cur, setCur] = useState(0); const [dur, setDur] = useState(0)
  const [vol, setVol] = useState(70); const [err, setErr] = useState(''); const [bad, setBad] = useState('')
  const rowTrack = (r: any): Track => ({ id: r.video_id, title: r.title ?? '', channel: r.channel ?? '', thumbnail: r.thumbnail ?? '' })
  const loadLists = useCallback(async () => {
    const [f, h, p] = await Promise.all([
      supabase.from('favorites').select('*').order('id'), supabase.from('play_history').select('*').order('played_at', { ascending: false }).limit(30),
      supabase.from('preferences').select('volume').eq('user_id', userId).maybeSingle()])
    if (f.error || h.error) setErr('تعذّر تحميل المفضلة أو السجل.')
    setFavs((f.data ?? []).map(rowTrack))
    const seen = new Set<string>(); setHist((h.data ?? []).map(rowTrack).filter(t => !seen.has(t.id) && seen.add(t.id)).slice(0, 10))
    if (typeof p.data?.volume === 'number') setVol(p.data.volume)
  }, [userId])
  useEffect(() => { loadLists() }, [loadLists])
  useEffect(() => {
    let dead = false
    loadYT().then(() => { if (dead || !host.current) return
      const el = document.createElement('div'); host.current.appendChild(el)
      player.current = new window.YT.Player(el, { width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0, origin: window.location.origin }, events: {
        onReady: () => { player.current.setVolume(vol); if (pending.current) { player.current.loadVideoById(pending.current.id); pending.current = null } },
        onStateChange: (e: any) => { setPlaying(e.data === 1); if (e.data === 1 || e.data === 2) setDur(player.current.getDuration() || 0); if (e.data === 0) next() },
        onError: (e: any) => { setPlaying(false); setBad(BAD[e.data] ?? 'تعذّر تشغيل هذا الفيديو.') } } }) })
    const t = setInterval(() => { try { if (player.current?.getCurrentTime) setCur(player.current.getCurrentTime()) } catch { /* player not ready */ } }, 500)
    return () => { dead = true; clearInterval(t); player.current?.destroy?.(); player.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  async function search(e: FormEvent) {
    e.preventDefault(); setErr(''); if (q.trim().length < 2) return setErr('اكتبي اسم الأغنية أو الفنان.')
    setSearching(true)
    try {
      const { data } = await supabase.auth.getSession()
      const r = await fetch('/api/search?q=' + encodeURIComponent(q.trim()), { headers: { authorization: 'Bearer ' + data.session?.access_token } })
      const ct = r.headers.get('content-type') ?? ''
      if (!ct.includes('json')) throw new Error('خدمة البحث غير متاحة. شغّلي الموقع عبر "npx vercel dev" أو بعد النشر على Vercel.')
      const j = await r.json(); if (!r.ok) throw new Error(j.error ?? 'فشل البحث.')
      setResults(j.items); setSearched(true)
    } catch (x) { setErr(x instanceof Error ? x.message : 'تحقّقي من الاتصال وحاولي مجدداً.') }
    setSearching(false)
  }
  async function play(t: Track, list: Track[]) {
    setBad(''); setNow(t); setCur(0); setDur(t.duration ?? 0); queue.current = list
    if (player.current?.loadVideoById) player.current.loadVideoById(t.id); else pending.current = t
    const r = await supabase.from('play_history').insert({ video_id: t.id, title: t.title, channel: t.channel, thumbnail: t.thumbnail })
    if (!r.error) loadLists()
  }
  function next() {
    setNow(n => { if (!n) return n; const i = queue.current.findIndex(x => x.id === n.id); const t = queue.current[i + 1]
      if (t) { setTimeout(() => play(t, queue.current), 0); return n } return n })
  }
  const isFav = (id: string) => favs.some(f => f.id === id)
  async function toggleFav(t: Track) {
    const r = isFav(t.id) ? await supabase.from('favorites').delete().eq('video_id', t.id).eq('user_id', userId)
      : await supabase.from('favorites').insert({ video_id: t.id, title: t.title, channel: t.channel, thumbnail: t.thumbnail })
    if (r.error) setErr('تعذّر تحديث المفضلة.'); else loadLists()
  }
  const toggle = () => playing ? player.current?.pauseVideo() : player.current?.playVideo()
  const setVolume = (v: number) => { setVol(v); player.current?.setVolume?.(v) }
  const saveVol = () => { supabase.from('preferences').upsert({ user_id: userId, volume: vol }) }
  const Row = ({ t, list }: { t: Track; list: Track[] }) => <li className={`trk ${now?.id === t.id ? 'on' : ''}`}>
    <button className="tp" onClick={() => play(t, list)} aria-label={'تشغيل ' + t.title}><img src={t.thumbnail} alt="" loading="lazy"/>
      <span><b>{t.title}</b><small>{t.channel}{t.duration ? ' · ' + mmss(t.duration) : ''}</small></span></button>
    <button className={`heart ${isFav(t.id) ? 'f' : ''}`} onClick={() => toggleFav(t)} aria-pressed={isFav(t.id)} aria-label="المفضلة">♥</button></li>
  return <section className="wide music">
    <h2>Her Music Corner ♡</h2>
    <form className="search" onSubmit={search}><input value={q} onChange={e => setQ(e.target.value)} placeholder="اسم الأغنية أو الفنان" maxLength={100} aria-label="بحث"/><button className="btn" disabled={searching}>{searching ? '...' : 'بحث'}</button></form>
    {err && <p className="err" role="alert">{err}</p>}
    <div className="card player"><div className="ytwrap" ref={host}/>
      {now ? <><p className="np"><b>{now.title}</b><small>{now.channel}</small></p>
        {bad && <p className="err" role="alert">{bad} <a href={'https://www.youtube.com/watch?v=' + now.id} target="_blank" rel="noopener noreferrer">افتحيها على يوتيوب ↗</a></p>}
        <div className="bar" dir="ltr"><small>{mmss(cur)}</small><input type="range" min={0} max={Math.max(dur, 1)} step={1} value={Math.min(cur, dur || 1)} onChange={e => { setCur(+e.target.value); player.current?.seekTo(+e.target.value, true) }} aria-label="التقدم"/><small>{mmss(dur)}</small></div>
        <div className="ctl" dir="ltr"><button className="btn round" onClick={toggle} aria-label={playing ? 'إيقاف مؤقت' : 'تشغيل'}>{playing ? '❚❚' : '▶'}</button>
          <span>🔈</span><input type="range" min={0} max={100} value={vol} onChange={e => setVolume(+e.target.value)} onPointerUp={saveVol} onKeyUp={saveVol} aria-label="الصوت"/></div></>
        : <p className="sub">ابحثي عن أغنية واضغطي عليها لتبدأ ♪</p>}
      <small className="yt">التشغيل عبر مشغّل YouTube الرسمي.</small></div>
    {searching ? <p className="sub">جارٍ البحث...</p> : searched && !results.length ? <p className="sub">لا نتائج. جرّبي كلمات أخرى.</p> : results.length > 0 && <><h3>النتائج</h3><ul className="tl">{results.map(t => <Row key={t.id} t={t} list={results}/>)}</ul></>}
    <h3>قائمتي المفضلة</h3>{favs.length ? <ul className="tl">{favs.map(t => <Row key={t.id} t={t} list={favs}/>)}</ul> : <p className="sub">اضغطي ♥ على أي أغنية لتحفظيها هنا.</p>}
    <h3>شغّلتِها مؤخراً</h3>{hist.length ? <ul className="tl">{hist.map(t => <Row key={t.id} t={t} list={hist}/>)}</ul> : <p className="sub">لا شيء بعد.</p>}
  </section>
}
