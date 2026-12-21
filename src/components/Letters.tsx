import { FormEvent, useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
type Letter = { id: string; title: string; body: string; is_secret: boolean; created_at: string }
export default function Letters({ admin }: { admin: boolean }) {
  const [list, setList] = useState<Letter[]>([]); const [loading, setLoading] = useState(true); const [err, setErr] = useState('')
  const [open, setOpen] = useState<string | null>(null); const [broken, setBroken] = useState<Set<string>>(new Set())
  const [edit, setEdit] = useState<Partial<Letter> | null>(null); const [busy, setBusy] = useState(false)
  const load = useCallback(async () => {
    const { data, error } = await supabase.from('letters').select('*').order('created_at', { ascending: false })
    if (error) setErr('تعذّر تحميل الرسائل. تحققي من الاتصال.'); else setList((data ?? []) as Letter[]); setLoading(false)
  }, [])
  useEffect(() => { load() }, [load])
  const tap = (l: Letter) => { if (open === l.id) return setOpen(null); if (l.is_secret && !broken.has(l.id)) return; setOpen(l.id) }
  const breakSeal = (l: Letter) => { setBroken(new Set(broken).add(l.id)); setOpen(l.id) }
  function random() {
    const pool = list.filter(l => !l.is_secret); if (!pool.length) return
    const l = pool[Math.floor(Math.random() * pool.length)]; setOpen(l.id)
    setTimeout(() => document.getElementById('l-' + l.id)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
  }
  async function save(e: FormEvent) {
    e.preventDefault(); if (!edit) return; setErr('')
    const title = (edit.title ?? '').trim(), body = (edit.body ?? '').trim()
    if (!title || !body) return setErr('اكتبي عنواناً ونصاً للرسالة.')
    setBusy(true)
    const row = { title, body, is_secret: !!edit.is_secret }
    const r = edit.id ? await supabase.from('letters').update(row).eq('id', edit.id) : await supabase.from('letters').insert(row)
    if (r.error) setErr('فشل الحفظ: ' + r.error.message); else { setEdit(null); await load() }
    setBusy(false)
  }
  async function del(l: Letter) {
    if (!confirm('حذف هذه الرسالة نهائياً؟')) return
    const r = await supabase.from('letters').delete().eq('id', l.id); if (r.error) setErr('فشل الحذف: ' + r.error.message); else load()
  }
  return <section className="wide">
    <h2>رسائلي إليكِ ✉️</h2>
    <div className="row"><button className="btn" onClick={random} disabled={!list.length}>رسالة عشوائية 🎲</button>
      {admin && <button className="btn ghost" onClick={() => setEdit({ title: '', body: '', is_secret: false })}>رسالة جديدة</button>}</div>
    {err && <p className="err" role="alert">{err}</p>}
    {edit && <form className="card" onSubmit={save}><h3>{edit.id ? 'تعديل الرسالة' : 'رسالة جديدة'}</h3>
      <input placeholder="العنوان" value={edit.title ?? ''} maxLength={120} onChange={e => setEdit({ ...edit, title: e.target.value })}/>
      <textarea rows={8} placeholder="اكتبي هنا..." value={edit.body ?? ''} onChange={e => setEdit({ ...edit, body: e.target.value })}/>
      <label className="chk"><input type="checkbox" checked={!!edit.is_secret} onChange={e => setEdit({ ...edit, is_secret: e.target.checked })}/> رسالة سرّية (تُفتح بكسر الختم)</label>
      <div className="row"><button className="btn" disabled={busy}>{busy ? '...' : 'حفظ'}</button><button type="button" className="btn ghost" onClick={() => setEdit(null)}>إلغاء</button></div></form>}
    {loading ? <p className="sub">جارٍ التحميل...</p> : !list.length ? <div className="card empty"><span>💌</span><p>لا توجد رسائل بعد. ستجدين هنا أول رسالة عندما تُكتب.</p></div>
      : <ol className="timeline">{list.map(l => { const isOpen = open === l.id, sealed = l.is_secret && !broken.has(l.id)
        return <li key={l.id} id={'l-' + l.id}>
          <time>{new Date(l.created_at).toLocaleDateString('ar', { year: 'numeric', month: 'long', day: 'numeric' })}</time>
          <div className={`env ${isOpen ? 'open' : ''}`}>
            <button className="flap" onClick={() => tap(l)} aria-expanded={isOpen}><span className="envTitle">{l.is_secret ? '🔒 ' : ''}{l.title}</span></button>
            {sealed && <button className="seal" onClick={() => breakSeal(l)}>♥ اكسري الختم لتقرئي السر</button>}
            <article className="paper"><h3>{l.title}</h3><p>{l.body}</p></article></div>
          {admin && <div className="row"><button className="btn ghost sm" onClick={() => setEdit(l)}>تعديل</button><button className="btn ghost sm" onClick={() => del(l)}>حذف</button></div>}
        </li> })}</ol>}
  </section>
}
