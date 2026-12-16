import { useEffect, useState } from 'react'
import { img } from '../data/site'

const KEY = 'asol-splash-seen'
const DAYS = 14
const go = () => document.documentElement.classList.add('hero-go')

function shouldShow() {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    const t = Number(localStorage.getItem(KEY) || 0)
    return !t || Date.now() - t > DAYS * 864e5
  } catch { return true }
}

/**
 * Заставка: логотип «пишется» слева направо, под ним вырастает тонкая линия,
 * затем всё мягко растворяется и на главной по очереди появляются элементы.
 * Показывается раз в 14 дней, пропускается нажатием.
 */
export default function Splash() {
  const [show] = useState(shouldShow)
  const [phase, setPhase] = useState<'in' | 'out' | 'gone'>(show ? 'in' : 'gone')

  useEffect(() => {
    if (!show) { go(); return }
    document.body.style.overflow = 'hidden'
    const t1 = setTimeout(() => { setPhase('out'); go() }, 3000)
    const t2 = setTimeout(() => setPhase('gone'), 3900)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [show])

  useEffect(() => {
    if (phase === 'gone') {
      document.body.style.overflow = ''
      go()
      try { localStorage.setItem(KEY, String(Date.now())) } catch { /* ignore */ }
    }
  }, [phase])

  const skip = () => { if (phase === 'in') { setPhase('out'); go(); setTimeout(() => setPhase('gone'), 800) } }

  if (phase === 'gone') return null
  return (
    <div className={`splash ${phase}`} onClick={skip} role="presentation">
      <div className="splash-glow" />
      <div className="splash-center">
        <img className="splash-logo" src={img('logo.png')} alt="АссОль — студия штор и дизайна" width={1500} height={495} />
        <span className="splash-line" />
      </div>
      <span className="splash-skip">Нажмите, чтобы пропустить</span>
    </div>
  )
}
