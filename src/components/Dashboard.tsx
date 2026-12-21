import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import Countdown from './Countdown'
import Birthday from './Birthday'
import Memories from './Memories'
import Letters from './Letters'
import Music from './Music'
import Admin from './Admin'
import { useAdmin } from '../lib/useAdmin'
const daily = ['وجودكِ يجعل أبسط الأيام جميلة.', 'ابتسامتكِ هي أحب شيء إلى قلبي.', 'أنتِ الخبر الجميل في يومي.', 'كل لحظة معكِ تستحق أن تُحفظ.', 'حنين، اسمكِ يشبهكِ تماماً.']
export default function Dashboard({ session }: { session: Session }) {
  const [tab, setTab] = useState('home'); const admin = useAdmin(); const [name, setName] = useState('Hanonty♥️'); const [err, setErr] = useState('')
  useEffect(() => { supabase.from('profiles').select('display_name').eq('id', session.user.id).maybeSingle()
    .then(({ data, error }) => { if (error) setErr('تعذّر تحميل الملف الشخصي.'); else if (data?.display_name) setName(data.display_name) }) }, [session])
  const msg = daily[Math.floor(Date.now() / 864e5) % daily.length]
  return <main className="dash">
    <header><h1 className="logo sm">Hanonty♥️</h1><button className="btn ghost" onClick={() => supabase.auth.signOut()}>خروج</button></header>
    <nav className="tabs" aria-label="الأقسام">{[['home','الرئيسية'],['mem','الذكريات'],['let','الرسائل'],['mus','الموسيقى'],...(admin ? [['adm','الإدارة']] : [])].map(([k, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>)}</nav>
    {tab === 'mem' && <Memories admin={false}/>}{tab === 'let' && <Letters admin={false}/>}{tab === 'mus' && <Music userId={session.user.id}/>}{tab === 'adm' && <Admin allowed={admin}/>}
    {tab === 'home' && <><section className="card hero"><h2>أهلاً {name}</h2><p className="lead">{msg}</p>{err && <p className="err">{err}</p>}
      <p className="sub">العد التنازلي لعيد ميلادكِ ٢٣ ديسمبر</p><Countdown/></section>
    <Birthday/>
</>}
  </main>
}
