import { useEffect, useState } from 'react'
import { img } from '../data/site'

const KEY = 'asol-splash-seen'
const DAYS = 14

function shouldShow() {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    const t = Number(localStorage.getItem(KEY) || 0)
    return !t || Date.now() - t > DAYS * 864e5
  } catch { return true }
}

/** Заставка при первом заходе: проявляется логотип, затем «шторы» раздвигаются. Повторно — раз в 14 дней. */
export default function Splash() {
  const [show] = useState(shouldShow)
  const [phase, setPhase] = useState<'in' | 'open' | 'gone'>(show ? 'in' : 'gone')

  useEffect(() => {
    if (!show) return
    document.body.style.overflow = 'hidden'
    const t1 = setTimeout(() => setPhase('open'), 2600)
    const t2 = setTimeout(() => setPhase('gone'), 3700)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [show])

  useEffect(() => {
    if (phase === 'gone') {
      document.body.style.overflow = ''
      try { localStorage.setItem(KEY, String(Date.now())) } catch { /* ignore */ }
    }
  }, [phase])

  if (phase === 'gone') return null
  return (
    <div className={`splash ${phase}`} onClick={() => setPhase('gone')} role="presentation">
      <div className="splash-panel l" /><div className="splash-panel r" />
      <div className="splash-center">
        <img src={img('logo.png')} alt="АссОль — студия штор и дизайна" width={730} height={370} />
        <p>Студия штор и дизайна</p>
      </div>
      <span className="splash-skip">Нажмите, чтобы пропустить</span>
    </div>
  )
}
