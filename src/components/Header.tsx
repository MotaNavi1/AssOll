import { useEffect, useState } from 'react'
import { contacts, img } from '../data/site'
import ThemeSwitch from './ThemeSwitch'

const links = [['about', 'О студии'], ['services', 'Услуги'], ['works', 'Работы'], ['contacts', 'Контакты']]

export default function Header() {
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const f = () => setSolid(window.scrollY > 30)
    f(); window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open])

  return (
    <header className={`hdr ${solid ? 'solid' : ''} ${open ? 'open' : ''}`}>
      <a className="brand" href="#top" onClick={() => setOpen(false)} aria-label="АссОль — на главную">
        <img src={img('logo.png')} alt="АссОль — студия штор и дизайна" width={1500} height={495} />
      </a>
      <nav className="nav" id="menu" aria-label="Основное меню">
        {links.map(([id, t], i) => (
          <a key={id} href={`#${id}`} style={{ ['--i' as string]: i }} onClick={() => setOpen(false)}>{t}</a>
        ))}
        <a className="btn btn-sm nav-call" href={contacts.phoneHref} style={{ ['--i' as string]: 4 }}>{contacts.phone}</a>
      </nav>
      <div className="hdr-right"><ThemeSwitch />
      <button className="burger" aria-expanded={open} aria-controls="menu" aria-label={open ? 'Закрыть меню' : 'Открыть меню'} onClick={() => setOpen(!open)}>
        <span /><span />
      </button></div>
    </header>
  )
}
