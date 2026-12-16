import { useEffect, useState } from 'react'

/** Облегчённый режим: слабое устройство, экономия трафика, «уменьшить движение» или нет WebGL. */
export function detectLite(): boolean {
  try {
    const n = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true
    if (n.connection?.saveData) return true
    if ((n.hardwareConcurrency || 4) <= 2 || (n.deviceMemory ?? 4) <= 2) return true
    const c = document.createElement('canvas')
    return !(c.getContext('webgl2') || c.getContext('webgl'))
  } catch {
    return true
  }
}

/** Плавное появление блоков при прокрутке. */
export function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('.rv')
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return }
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }),
      { threshold: 0.12, rootMargin: '0px 0px -6% 0px' },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [])
}

/** Лёгкий параллакс: элементам с data-par="0.1" сдвигаем фон при прокрутке. */
export function useParallax() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-par]'))
    let raf = 0
    const tick = () => {
      raf = 0
      const vh = window.innerHeight
      els.forEach((el) => {
        const r = el.getBoundingClientRect()
        if (r.bottom < 0 || r.top > vh) return
        const k = parseFloat(el.dataset.par || '0.08')
        el.style.setProperty('--py', `${((r.top + r.height / 2 - vh / 2) * -k).toFixed(1)}px`)
      })
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(tick) }
    tick()
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf) }
  }, [])
}

export function useNarrow(max = 700) {
  const [n, setN] = useState(() => window.innerWidth <= max)
  useEffect(() => {
    const f = () => setN(window.innerWidth <= max)
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [max])
  return n
}

export type Theme = 'light' | 'dark' | 'teal'
const THEME_KEY = 'asol-theme'
const themeColors: Record<Theme, string> = { light: '#ffffff', dark: '#0a1322', teal: '#f4fcfc' }
const subs = new Set<() => void>()
let current: Theme = (document.documentElement.dataset.theme as Theme) || 'light'

export function setTheme(t: Theme) {
  current = t
  document.documentElement.dataset.theme = t
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColors[t])
  try { localStorage.setItem(THEME_KEY, t) } catch { /* ignore */ }
  subs.forEach((f) => f())
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const [t, setT] = useState<Theme>(current)
  useEffect(() => {
    const f = () => setT(current)
    subs.add(f)
    return () => { subs.delete(f) }
  }, [])
  return [t, setTheme]
}
