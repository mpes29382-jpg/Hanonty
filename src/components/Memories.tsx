import { FormEvent, useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
type Mem = { id: string; caption: string | null; taken_on: string | null; media_path: string; media_type: 'image' | 'video' | null; url?: string }
const MAX = 50 * 1024 * 1024
const fmt = (d: string | null) => d ? new Date(d + 'T00:00:00').toLocaleDateString('ar', { year: 'numeric', month: 'long', day: 'numeric' }) : ''
export default function Memories({ admin }: { admin: boolean }) {
  const [items, setItems] = useState<Mem[]>([]); const [loading, setLoading] = useState(true); const [err, setErr] = useState('')
  const [view, setView] = useState<number | null>(null)
  const [file, setFile] = useState<File | null>(null); const [cap, setCap] = useState(''); const [date, setDate] = useState(''); const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    setErr('')
    const { data, error } = await supabase.from('memories').select('*').order('taken_on', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false })
    if (error) { setErr('تعذّر تحميل الذكريات. تحققي من الاتصال.'); setLoading(false); return }
    const rows = (data ?? []) as Mem[]
    if (rows.length) {
      const { data: s, error: e2 } = await supabase.storage.from('memories').createSignedUrls(rows.map(r => r.media_path), 3600)
      if (e2) setErr('تعذّر تحميل الصور والفيديو.')
      rows.forEach((r, i) => { r.url = s?.[i]?.signedUrl ?? undefined })
    }
    setItems(rows); setLoading(false)
  }, [])
  useEffect(() => { load() }, [load])
  const images = items.filter(i => i.media_type === 'image' && i.url)
  useEffect(() => {
    if (view === null) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') setView(null); if (e.key === 'ArrowLeft') setView(v => v === null ? v : (v + 1) % images.length); if (e.key === 'ArrowRight') setView(v => v === null ? v : (v - 1 + images.length) % images.length) }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [view, images.length])
  async function upload(e: FormEvent) {
    e.preventDefault(); setErr('')
    if (!file) return setErr('اختاري صورة أو فيديو أولاً.')
    const type = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : null
    if (!type) return setErr('الملف يجب أن يكون صورة أو فيديو.')
    if (file.size > MAX) return setErr('الحجم الأقصى ٥٠ ميغابايت. (حد Supabase المجاني قد يكون أقل.)')
    setBusy(true)
    const path = `${crypto.randomUUID()}.${file.name.split('.').pop()?.toLowerCase() || 'bin'}`
    const up = await supabase.storage.from('memories').upload(path, file, { contentType: file.type })
    if (up.error) { setErr('فشل الرفع: ' + up.error.message); setBusy(false); return }
    const ins = await supabase.from('memories').insert({ caption: cap.trim() || null, taken_on: date || null, media_path: path, media_type: type })
    if (ins.error) { await supabase.storage.from('memories').remove([path]); setErr('فشل الحفظ: ' + ins.error.message) }
    else { setFile(null); setCap(''); setDate(''); (e.target as HTMLFormElement).reset(); await load() }
    setBusy(false)
  }
  async function del(m: Mem) {
    if (!confirm('حذف هذه الذكرى نهائياً؟')) return
    const r = await supabase.from('memories').delete().eq('id', m.id)
    if (r.error) return setErr('فشل الحذف: ' + r.error.message)
    await supabase.storage.from('memories').remove([m.media_path]); load()
  }
  const cur = view !== null ? images[view] : null
  return <section className="wide">
    <h2>ذكرياتنا ♡</h2>
    {admin && <form className="card" onSubmit={upload}><h3>إضافة ذكرى</h3>
      <input type="file" accept="image/*,video/*" onChange={e => setFile(e.target.files?.[0] ?? null)} aria-label="ملف الذكرى"/>
      <input placeholder="وصف الذكرى" value={cap} maxLength={300} onChange={e => setCap(e.target.value)}/>
      <input type="date" dir="ltr" value={date} onChange={e => setDate(e.target.value)}/>
      <button className="btn" disabled={busy}>{busy ? 'جارٍ الرفع...' : 'رفع'}</button></form>}
    {err && <p className="err" role="alert">{err}</p>}
    {loading ? <p className="sub">جارٍ التحميل...</p> : !items.length ? <div className="card empty"><span>📷</span><p>لا توجد ذكريات بعد. ستظهر هنا أول صورة أو فيديو يُرفع.</p></div>
      : <div className="grid">{items.map(m => <figure key={m.id} className="mem">
        {!m.url ? <div className="ph">تعذّر العرض</div> : m.media_type === 'video' ? <video src={m.url} controls preload="metadata" playsInline/>
          : <button onClick={() => setView(images.findIndex(i => i.id === m.id))} aria-label="عرض بملء الشاشة"><img src={m.url} alt={m.caption ?? 'ذكرى'} loading="lazy"/></button>}
        <figcaption>{m.caption && <b>{m.caption}</b>}<small>{fmt(m.taken_on)}</small></figcaption>
        {admin && <button className="del" onClick={() => del(m)}>حذف</button>}</figure>)}</div>}
    {cur && <div className="lightbox" role="dialog" aria-modal onClick={() => setView(null)}>
      <img src={cur.url} alt={cur.caption ?? ''} onClick={e => e.stopPropagation()}/>
      <p onClick={e => e.stopPropagation()}>{cur.caption} <small>{fmt(cur.taken_on)}</small></p>
      {images.length > 1 && <><button className="nav r" onClick={e => { e.stopPropagation(); setView((view! - 1 + images.length) % images.length) }} aria-label="السابق">›</button>
        <button className="nav l" onClick={e => { e.stopPropagation(); setView((view! + 1) % images.length) }} aria-label="التالي">‹</button></>}
      <button className="close" onClick={() => setView(null)} aria-label="إغلاق">✕</button></div>}
  </section>
}
