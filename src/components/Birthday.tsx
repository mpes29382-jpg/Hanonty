import { useState } from 'react'
export default function Birthday() {
  const [lit, setLit] = useState(true); const [gift, setGift] = useState(false)
  return <section className="card birthday">
    <h2>احتفالكِ ♡</h2>
    <svg viewBox="0 0 200 170" width="220" role="img" aria-label="كعكة عيد ميلاد">
      {[70, 100, 130].map(x => <g key={x}><rect x={x - 3} y="40" width="6" height="30" rx="2" fill="#f3d9a4"/>{lit && <ellipse className="flame" cx={x} cy="33" rx="5" ry="9" fill="#ffb347"/>}</g>)}
      <rect x="40" y="70" width="120" height="40" rx="8" fill="#f7b6c8"/><rect x="25" y="110" width="150" height="45" rx="10" fill="#e58fa8"/>
      <path d="M40 78q15 14 30 0t30 0 30 0 30 0" stroke="#fff" strokeWidth="6" fill="none"/></svg>
    {lit ? <button className="btn" onClick={() => setLit(false)}>أطفئي الشموع 🕯️</button>
      : <><p className="today">كل عام وأنتِ أجمل ما في حياتي، حنين 🎉</p>
        <div className="confetti" aria-hidden>{Array.from({ length: 40 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, background: ['#e58fa8', '#d4af6a', '#fff', '#f7b6c8'][i % 4], animationDelay: `${(i % 8) * .15}s` }}/>)}</div>
        <button className="btn ghost" onClick={() => setLit(true)}>أشعلي الشموع مجدداً</button></>}
    <button className={`gift ${gift ? 'open' : ''}`} onClick={() => setGift(true)} aria-label="افتحي الهدية">🎁</button>
    {gift && <p className="secret">أمنيتي الوحيدة أن أبقى بجانبكِ كل عام، وأن أرى ضحكتكِ تكبر معكِ. أحبكِ يا حنين ♥️</p>}
  </section>
}
