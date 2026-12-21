import { useEffect, useState } from 'react'
export function nextBirthday(now = new Date()) {
  let t = new Date(now.getFullYear(), 11, 23)
  if (now.getTime() > t.getTime() + 864e5 - 1) t = new Date(now.getFullYear() + 1, 11, 23)
  return t
}
export default function Countdown() {
  const [now, setNow] = useState(new Date())
  useEffect(() => { const i = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(i) }, [])
  const t = nextBirthday(now), today = now >= new Date(now.getFullYear(), 11, 23) && now < new Date(now.getFullYear(), 11, 24)
  if (today) return <p className="today">اليوم عيد ميلادكِ يا حنين! 🎂</p>
  const d = Math.max(0, t.getTime() - now.getTime()), s = Math.floor(d / 1000)
  const parts: [number, string][] = [[Math.floor(s / 86400), 'يوم'], [Math.floor(s % 86400 / 3600), 'ساعة'], [Math.floor(s % 3600 / 60), 'دقيقة'], [s % 60, 'ثانية']]
  return <div className="count">{parts.map(([n, l]) => <div key={l}><b>{n}</b><span>{l}</span></div>)}</div>
}
