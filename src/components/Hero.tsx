import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { contacts, img } from '../data/site'
import { ctl, fabrics } from '../curtainState'
import { detectLite } from '../hooks'
import Logo from './Logo'

const CurtainScene = lazy(() => import('./CurtainScene'))

export default function Hero() {
  const [lite] = useState(detectLite)
  const box = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [fabric, setFabric] = useState(ctl.fabric)

  useEffect(() => {
    if (lite || !box.current) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.05 })
    io.observe(box.current)
    return () => io.disconnect()
  }, [lite])

  return (
    <section className="hero" id="top">
      <div className="hero-copy">
        <Logo className="hero-logo" />
        <h1>Шторы, которые делают дом уютным</h1>
        <p>Замеры, дизайн, пошив и установка. Рулонные и римские шторы, жалюзи, карнизы и ткани — в Вологде, на Ленинградской, 136.</p>
        <div className="hero-actions">
          <a className="btn" href="#works">Смотреть работы</a>
          <a className="btn btn-ghost" href="#contacts">Связаться со студией</a>
        </div>
      </div>

      <div className="hero-stage" ref={box} data-par="0.05">
        <div className="scene-wrap">
          <div className="scene-box">
            <img className="scene-img" src={img('scene-orig.webp')} width={970} height={812} alt="Бирюзовые бархатные шторы с золотыми подхватами и белый тюль на светлом окне" />
            {!lite && <Suspense fallback={null}><CurtainScene active={visible} /></Suspense>}
          </div>
          <a className="stage-card glass" href="#works" aria-label="Перейти к галерее работ">
            <img src={img('velvet-eyelets.webp')} alt="" loading="lazy" />
            <span>Наши работы <b aria-hidden="true">→</b></span>
          </a>
        </div>
        {!lite && (
          <>
            <div className="stage-controls">
              <div className="swatches glass" role="group" aria-label={`Цвет ткани: ${fabrics[fabric].name}`}>
                {fabrics.map((f, i) => (
                  <button key={f.name} className="sw" style={{ background: f.chip }} aria-label={f.name} title={f.name} aria-pressed={fabric === i}
                    onClick={() => { ctl.fabric = i; setFabric(i) }} />
                ))}
              </div>
            </div>
            <p className="stage-label">Выберите цвет ткани, проведите по шторам или потяните их к центру</p>
          </>
        )}
      </div>
      <a className="phone-chip glass" href={contacts.phoneHref}>{contacts.phone}</a>
    </section>
  )
}
