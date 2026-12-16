import { useCallback, useEffect, useRef, useState } from 'react'
import { img, works } from '../data/site'

export default function Gallery() {
  const [cur, setCur] = useState<number | null>(null)
  const touch = useRef(0)
  const n = works.length
  const go = useCallback((d: number) => setCur((c) => (c === null ? c : (c + d + n) % n)), [n])

  useEffect(() => {
    if (cur === null) return
    document.body.style.overflow = 'hidden'
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCur(null)
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [cur, go])

  const w = cur === null ? null : works[cur]
  return (
    <section className="section works" id="works">
      <div className="sec-head rv">
        <h2>Наши работы</h2>
        <p>Фотографии выполненных заказов студии. Нажмите на фото, чтобы открыть на весь экран.</p>
      </div>
      <div className="mosaic">
        {works.map((x, i) => (
          <button key={x.file} className={`tile rv ${x.cls || ''}`} onClick={() => setCur(i)} aria-label={`Открыть: ${x.caption}`}>
            <img src={img(x.file)} alt={x.alt} loading="lazy" />
            <span className="tile-cap">{x.caption}</span>
          </button>
        ))}
      </div>

      {w && (
        <div className="lb" role="dialog" aria-modal="true" aria-label="Просмотр фотографии"
          onClick={() => setCur(null)}
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - touch.current; if (Math.abs(d) > 50) go(d < 0 ? 1 : -1) }}>
          <img key={w.file} src={img(w.file)} alt={w.alt} onClick={(e) => e.stopPropagation()} />
          <p className="lb-cap" onClick={(e) => e.stopPropagation()}>{w.caption} <span>{(cur ?? 0) + 1} / {n}</span></p>
          <button className="lb-btn lb-x" aria-label="Закрыть" onClick={() => setCur(null)}>×</button>
          <button className="lb-btn lb-p" aria-label="Предыдущее фото" onClick={(e) => { e.stopPropagation(); go(-1) }}>‹</button>
          <button className="lb-btn lb-n" aria-label="Следующее фото" onClick={(e) => { e.stopPropagation(); go(1) }}>›</button>
        </div>
      )}
    </section>
  )
}
