import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Memories from './Memories'
import Letters from './Letters'
type P = { id: string; display_name: string; birthday: string; created_at: string }
export default function Admin({ allowed }: { allowed: boolean | null }) {
  const [users, setUsers] = useState<P[]>([]); const [counts, setCounts] = useState({ l: 0, m: 0 }); const [err, setErr] = useState('')
  useEffect(() => {
    if (!allowed) return
    ;(async () => {
      const [p, l, m] = await Promise.all([supabase.from('profiles').select('id,display_name,birthday,created_at'),
        supabase.from('letters').select('id', { count: 'exact', head: true }), supabase.from('memories').select('id', { count: 'exact', head: true })])
      if (p.error) setErr('تعذّر تحميل المستخدمين.'); else setUsers((p.data ?? []) as P[])
      setCounts({ l: l.count ?? 0, m: m.count ?? 0 })
    })()
  }, [allowed])
  if (allowed === null) return <p className="sub">جارٍ التحقق من الصلاحيات...</p>
  if (!allowed) return <div className="card"><h2>غير مصرّح</h2><p>هذه الصفحة لمالك الموقع فقط.</p></div>
  return <div className="admin">
    <h2>لوحة الإدارة</h2>
    <div className="count"><div><b>{counts.m}</b><span>ذكريات</span></div><div><b>{counts.l}</b><span>رسائل</span></div><div><b>{users.length}</b><span>مستخدمون</span></div></div>
    {err && <p className="err">{err}</p>}
    <div className="card"><h3>المستخدمون</h3>{users.map(u => <p key={u.id} className="user"><b>{u.display_name}</b> <small dir="ltr">{u.birthday} · {new Date(u.created_at).toLocaleDateString('en')}</small></p>)}</div>
    <Letters admin/><Memories admin/>
  </div>
}
