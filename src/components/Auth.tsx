import { FormEvent, useState } from 'react'
import { supabase } from '../lib/supabase'
type Mode = 'login' | 'signup' | 'reset'
export default function Auth({ recovery, onDone }: { recovery: boolean; onDone: () => void }) {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState(''); const [pw, setPw] = useState('')
  const [msg, setMsg] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault(); setErr(''); setMsg('')
    if (!recovery && !/^\S+@\S+\.\S+$/.test(email)) return setErr('اكتبي بريداً إلكترونياً صحيحاً.')
    if (mode !== 'reset' && pw.length < 8) return setErr('كلمة المرور يجب أن تكون ٨ أحرف على الأقل.')
    setBusy(true)
    try {
      if (recovery) { const { error } = await supabase.auth.updateUser({ password: pw }); if (error) throw error; onDone() }
      else if (mode === 'login') { const { error } = await supabase.auth.signInWithPassword({ email, password: pw }); if (error) throw error }
      else if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password: pw, options: { data: { display_name: 'Hanonty♥️' } } })
        if (error) throw error; setMsg('تم إنشاء الحساب. إن طُلب تأكيد البريد فتحققي من صندوق الوارد.')
      } else { const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin }); if (error) throw error; setMsg('أرسلنا رابط إعادة تعيين كلمة المرور إلى بريدك.') }
    } catch (x) { setErr(x instanceof Error ? x.message : 'حدث خطأ. تحققي من الاتصال وحاولي مجدداً.') }
    setBusy(false)
  }
  return <main className="center"><form className="card" onSubmit={submit}>
    <h2>{recovery ? 'كلمة مرور جديدة' : mode === 'login' ? 'تسجيل الدخول' : mode === 'signup' ? 'إنشاء حساب' : 'استعادة كلمة المرور'}</h2>
    {!recovery && <label>البريد الإلكتروني<input type="email" dir="ltr" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" required/></label>}
    {(mode !== 'reset' || recovery) && <label>كلمة المرور<input type="password" dir="ltr" value={pw} onChange={e => setPw(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required/></label>}
    {err && <p className="err" role="alert">{err}</p>}{msg && <p className="ok">{msg}</p>}
    <button className="btn" disabled={busy}>{busy ? '...' : recovery ? 'حفظ كلمة المرور' : mode === 'login' ? 'دخول' : mode === 'signup' ? 'إنشاء الحساب' : 'إرسال الرابط'}</button>
    {!recovery && <div className="links">
      {mode !== 'login' && <a onClick={() => setMode('login')}>لدي حساب</a>}
      {mode !== 'signup' && <a onClick={() => setMode('signup')}>حساب جديد</a>}
      {mode !== 'reset' && <a onClick={() => setMode('reset')}>نسيت كلمة المرور</a>}</div>}
  </form></main>
}
