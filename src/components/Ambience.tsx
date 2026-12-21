import { useRef, useState } from 'react'
// Put YOUR licensed file at public/ambience.mp3. It never starts by itself.
export default function Ambience() {
  const a = useRef<HTMLAudioElement>(null); const [on, setOn] = useState(false); const [err, setErr] = useState('')
  async function toggle() {
    const el = a.current; if (!el) return
    if (on) { el.pause(); setOn(false); return }
    try { el.volume = 0.4; await el.play(); setOn(true); setErr('') } catch { setErr('لم يُضف ملف الموسيقى الهادئة بعد.') }
  }
  return <div className="amb"><audio ref={a} src="/ambience.mp3" loop preload="none"/>
    <button className="btn ghost" onClick={toggle} aria-pressed={on}>{on ? '❚❚ إيقاف الموسيقى الهادئة' : '♪ موسيقى هادئة'}</button>{err && <small className="err">{err}</small>}</div>
}
