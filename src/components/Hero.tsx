import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { contacts, img } from '../data/site'
import { ctl, fabrics } from '../curtainState'
import { detectLite, useNarrow, useTheme } from '../hooks'

const Curtain3D = lazy(() => import('./Curtain3D'))

export default function Hero() {
  const [lite] = useState(detectLite)
  const narrow = useNarrow()
  const [theme] = useTheme()
  const box = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [fabric, setFabric] = useState(ctl.fabric)
  const [opened, setOpened] = useState(ctl.target > 0.5)

  useEffect(() => {
    const f = () => setOpened(ctl.target > 0.5)
    ctl.listeners.add(f)
    return () => { ctl.listeners.delete(f) }
  }, [])

  useEffect(() => {
    if (lite || !box.current) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 })
    io.observe(box.current)
    return () => io.disconnect()
  }, [lite])

  return (
    <section className="hero" id="top">
      <div className="hero-copy">
        <img className="hero-logo" src={img('logo.png')} alt="АссОль — студия штор и дизайна" width={1500} height={495} />
        <h1>Шторы, которые делают дом уютным</h1>
        <p>Замеры, дизайн, пошив и установка. Рулонные и римские шторы, жалюзи, карнизы и ткани — в Вологде, на Ленинградской, 136.</p>
        <div className="hero-actions">
          <a className="btn" href="#works">Смотреть работы</a>
          <a className="btn btn-ghost" href="#contacts">Связаться со студией</a>
        </div>
      </div>

      <div className="hero-stage" ref={box} data-par="0.05">
        <div className="stage-canvas-box">
          <div className="stage-glow" />
          {lite ? (
            <div className="stage-static">
              <img src={img('sloped-window.webp')} alt="Шторы с подхватами, пошитые в студии «АссОль»" />
            </div>
          ) : (
            <div className="stage-canvas">
              <Suspense fallback={null}>
                <Curtain3D active={visible} detail={narrow ? 'lo' : 'hi'} tone={theme === 'dark' ? 'dark' : 'light'} />
              </Suspense>
            </div>
          )}
          <a className="stage-card glass" href="#works" aria-label="Перейти к галерее работ">
            <img src={img('velvet-eyelets.webp')} alt="" loading="lazy" />
            <span>Наши работы <b aria-hidden="true">→</b></span>
          </a>
        </div>
        {!lite && (
          <div className="stage-controls">
            <div className="swatches glass" role="group" aria-label={`Цвет ткани: ${fabrics[fabric].name}`}>
              {fabrics.map((f, i) => (
                <button key={f.name} className="sw" style={{ background: f.chip }} aria-label={f.name} title={f.name} aria-pressed={fabric === i}
                  onClick={() => { ctl.fabric = i; setFabric(i) }} />
              ))}
            </div>
            <button className="toggle-btn glass" onClick={() => ctl.setTarget(ctl.target > 0.5 ? 0 : 1)}>
              {opened ? 'Сдвинуть шторы' : 'Раздвинуть шторы'}
            </button>
          </div>
        )}
        {!lite && <p className="stage-label">Потяните шторы в стороны или выберите цвет ткани</p>}
      </div>
      <a className="phone-chip glass" href={contacts.phoneHref}>{contacts.phone}</a>
    </section>
  )
}
