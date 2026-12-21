const items = ['♥','🌸','🦋','✦','♥','🌹','✦','♥','🌸','🦋']
export default function Floaters() {
  return <div className="floaters" aria-hidden>{items.map((c, i) =>
    <span key={i} style={{ left: `${(i * 10 + 4) % 96}%`, animationDelay: `${i * 1.3}s`, animationDuration: `${12 + (i % 4) * 3}s`, fontSize: `${16 + (i % 3) * 8}px` }}>{c}</span>)}</div>
}
