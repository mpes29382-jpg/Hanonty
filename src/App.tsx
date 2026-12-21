import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, configured } from './lib/supabase'
import Floaters from './components/Floaters'
import Welcome from './components/Welcome'
import Auth from './components/Auth'
import Dashboard from './components/Dashboard'

export default function App() {
  const [entered, setEntered] = useState(false)
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(false)
  const [recovery, setRecovery] = useState(false)
  useEffect(() => {
    if (!configured) { setReady(true); return }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true) })
    const { data } = supabase.auth.onAuthStateChange((ev, s) => { setSession(s); if (ev === 'PASSWORD_RECOVERY') setRecovery(true) })
    return () => data.subscription.unsubscribe()
  }, [])
  return (<>
    <Floaters />
    {!ready ? <div className="center"><div className="pulse">♥</div></div>
      : !entered ? <Welcome onEnter={() => setEntered(true)} />
      : !configured ? <div className="center card"><h2>الموقع غير مرتبط بعد</h2><p>أضيفي بيانات Supabase في ملف <code>.env</code> ثم أعيدي التشغيل. التفاصيل في README.</p></div>
      : !session || recovery ? <Auth recovery={recovery} onDone={() => setRecovery(false)} />
      : <Dashboard session={session} />}
  </>)
}
