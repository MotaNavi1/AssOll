import { useEffect, useRef, useState } from 'react'
import { img } from '../data/site'
import { ctl, fabrics } from '../curtainState'

/**
 * Интерактивная сцена по референсу: фото штор разложено на слои (фон/тюль, левая и правая шторы,
 * подхваты), а шейдер оживляет ткань: колыхание, раздвигание при загрузке, реакция на касание
 * и перекраска бархата с сохранением складок.
 */
const VS = `#version 300 es
in vec2 p; out vec2 uv;
void main(){ uv = vec2(p.x * .5 + .5, .5 - p.y * .5); gl_Position = vec4(p, 0., 1.); }`

const FS = `#version 300 es
precision highp float;
in vec2 uv; out vec4 o;
uniform sampler2D tO, tB, tM;
uniform float uT, uK, uG, uRe;
uniform vec2 uP;
uniform vec3 uDeep, uLight;
const float XL = .098, XR = .902;

vec3 recolor(vec3 c) {
  float l = dot(c, vec3(.299, .587, .114));
  float t = pow(smoothstep(.04, .78, l), .8);
  vec3 r = mix(uDeep, uLight, t);
  float sat = (max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b))) / max(max(c.r, max(c.g, c.b)), .001);
  float teal = smoothstep(.0, .12, c.b - c.r) * smoothstep(.2, .34, sat) * uRe;   // золото подхватов не трогаем
  return mix(c, r, teal);
}
void main() {
  float w = texture(tM, uv).b;
  float vy = smoothstep(.06, .92, uv.y);
  float g = 1. + uG * 2.2;
  float sx = (sin(uT * .9 + uv.y * 3.2 + uv.x * 2.) * .0032 + sin(uT * .47 + uv.y * 5.) * .002 + uP.x * .006) * g;
  float sy = sin(uT * .7 + uv.y * 2.4) * .0016;
  vec2 q = uv + vec2(sx, sy) * w * vy;
  vec3 col = texture(tB, q).rgb;
  vec2 d = vec2(-uP.x * .004, 0.);
  vec2 ql = vec2(XL + (q.x - XL) / uK, q.y) + d;
  vec2 qr = vec2(XR + (q.x - XR) / uK, q.y) + d;
  float ml = texture(tM, ql).r, mr = texture(tM, qr).g;
  col = mix(col, recolor(texture(tO, ql).rgb), ml);
  col = mix(col, recolor(texture(tO, qr).rgb), mr);
  o = vec4(col, 1.);
}`

function sh(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!
  gl.shaderSource(s, src); gl.compileShader(s)
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader')
  return s
}
const loadImg = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src })
const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]

export default function CurtainScene({ active }: { active: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null)
  const act = useRef(active)
  const [ready, setReady] = useState(false)
  act.current = active

  useEffect(() => {
    const canvas = cv.current!
    const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
    if (!gl) return
    let raf = 0, dead = false
    try {
      const pr = gl.createProgram()!
      gl.attachShader(pr, sh(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl, gl.FRAGMENT_SHADER, FS))
      gl.linkProgram(pr)
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link')
      gl.useProgram(pr)
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
      const U = (n: string) => gl.getUniformLocation(pr, n)
      const u = { T: U('uT'), K: U('uK'), G: U('uG'), Re: U('uRe'), P: U('uP'), Deep: U('uDeep'), Light: U('uLight') }
      const files = ['scene-orig.webp', 'scene-back.webp', 'scene-mask.png']
      Promise.all(files.map((f) => loadImg(img(f)))).then((imgs) => {
        if (dead) return
        gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
        ;['tO', 'tB', 'tM'].forEach((name, i) => {
          const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t)
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, imgs[i])
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
          gl.uniform1i(U(name), i)
        })

        const st = { px: 0, py: 0, tx: 0, ty: 0, k: 1.26, kt: 1.26, gust: 0, drag: false, sx: 0, sk: 1, t0: -1, re: 0 }
        const deep = [0, 0, 0], light = [0, 0, 0]
        const el = canvas.parentElement!
        const rel = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: ((e.clientY - r.top) / r.height) * 2 - 1 } }
        const onMove = (e: PointerEvent) => {
          const r = rel(e); st.tx = Math.max(-1, Math.min(1, r.x)); st.ty = Math.max(-1, Math.min(1, r.y))
          if (st.drag) st.kt = Math.min(1.22, Math.max(1, st.sk + (Math.abs(st.sx) - Math.abs(r.x)) * 0.5))
        }
        const onDown = (e: PointerEvent) => { st.drag = true; st.sx = rel(e).x; st.sk = st.kt; st.gust = 1 }
        const onUp = () => { st.drag = false; st.kt = 1 }
        const onLeave = () => { st.tx = 0; st.ty = 0 }
        el.addEventListener('pointermove', onMove); el.addEventListener('pointerdown', onDown)
        window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp); el.addEventListener('pointerleave', onLeave)

        const fit = () => {
          const w = Math.min(Math.round(el.clientWidth * Math.min(devicePixelRatio || 1, 2)), 1200)
          const h = Math.round(w * 812 / 970)
          if (canvas.width !== w) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h) }
        }
        const ro = new ResizeObserver(fit); ro.observe(el); fit()

        let last = performance.now(), time = 0
        const frame = (now: number) => {
          raf = requestAnimationFrame(frame)
          if (!act.current) { last = now; return }
          const dt = Math.min(0.05, (now - last) / 1000); last = now; time += dt
          if (st.t0 < 0 && document.documentElement.classList.contains('hero-go')) { st.t0 = time + 0.35 }
          if (st.t0 >= 0 && time >= st.t0 && !st.drag && st.kt > 1.2) st.kt = 1   // раздвигаются
          st.k += (st.kt - st.k) * (1 - Math.exp(-dt * (st.drag ? 9 : 1.7)))
          st.px += (st.tx - st.px) * 0.08; st.py += (st.ty - st.py) * 0.08
          st.gust *= Math.exp(-dt * 1.6)
          const f = fabrics[ctl.fabric]
          const td = hex(f.deep), tl = hex(f.light)
          for (let i = 0; i < 3; i++) { deep[i] += (td[i] - deep[i]) * 0.1; light[i] += (tl[i] - light[i]) * 0.1 }
          st.re += ((ctl.fabric === 0 ? 0 : 1) - st.re) * 0.1
          gl.uniform1f(u.T, time); gl.uniform1f(u.K, st.k); gl.uniform1f(u.G, st.gust); gl.uniform1f(u.Re, st.re)
          gl.uniform2f(u.P, st.px, st.py); gl.uniform3fv(u.Deep, deep); gl.uniform3fv(u.Light, light)
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
        }
        raf = requestAnimationFrame(frame)
        setReady(true)
        ;(canvas as unknown as { _off: () => void })._off = () => {
          el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerdown', onDown)
          window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp); el.removeEventListener('pointerleave', onLeave); ro.disconnect()
        }
      }).catch(() => { /* остаётся статичная картинка */ })
    } catch { /* WebGL недоступен — остаётся статичная картинка */ }
    return () => { dead = true; cancelAnimationFrame(raf); (canvas as unknown as { _off?: () => void })._off?.() }
  }, [])

  return <canvas ref={cv} className={`scene-cv ${ready ? 'ready' : ''}`} aria-label="Интерактивные шторы: проведите по ним, потяните к центру или выберите цвет ткани" role="img" />
}
