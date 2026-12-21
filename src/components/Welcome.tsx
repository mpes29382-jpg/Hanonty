import Ambience from './Ambience'
export default function Welcome({ onEnter }: { onEnter: () => void }) {
  return <main className="center welcome">
    <p className="sub">مرحباً بكِ في عالمكِ الخاص</p>
    <h1 className="logo">Hanonty♥️</h1>
    <p className="lead">حنين، هذا المكان صُنع لكِ وحدكِ. كل ركن فيه يحمل شيئاً من قلبي.<br/><span lang="en" dir="ltr">Made with love, just for you.</span></p>
    <button className="btn" onClick={onEnter}>ادخلي ♡</button>
    <Ambience/>
  </main>
}
