import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { ctl, fabrics } from '../curtainState'

const H = 3.4
const EDGE = 1.95
const WF = 2.5 // ширина ткани в «плоском» виде — от неё зависит глубина складок

/* Геометрия складок считается на видеокарте; нормали — по конечным разностям. */
const panelVert = /* glsl */ `
uniform float uTime; uniform float uSide; uniform float uOpen; uniform vec2 uPtr;
varying vec3 vN; varying vec3 vView; varying float vFold; varying float vV;
const float H = ${H.toFixed(2)}; const float EDGE = ${EDGE.toFixed(2)}; const float WF = ${WF.toFixed(2)};

float spanAt(float v) {
  float tb = exp(-pow((v - 0.63) / 0.09, 2.0));
  float open = 1.7 * (1.0 - 0.66 * tb) * (1.0 + 0.12 * smoothstep(0.72, 1.0, v));
  return mix(EDGE + 0.02, open, uOpen);
}
vec3 disp(vec2 uv, out float fold) {
  float a = uSide < 0.0 ? uv.x : 1.0 - uv.x;
  float v = 1.0 - uv.y;
  float span = spanAt(v) * (1.0 + 0.025 * sin(uTime * 0.5) - uPtr.x * 0.025 * uSide);
  float x = uSide * (EDGE - a * span);
  float g = WF / span;
  float warp = sin(v * 3.1 + a * 4.0) * 0.8 + sin(v * 7.0 - a * 2.0 + uTime * 0.2) * 0.22;
  float fr = mix(46.0, 27.0, smoothstep(0.0, 0.45, v));
  float ph = a * fr + warp;
  float s = (sin(ph) + 0.28 * sin(2.0 * ph + 0.8)) / 1.28;
  fold = s;
  float amp = mix(0.04, 0.125, smoothstep(0.0, 0.5, v)) * clamp(0.45 + 0.3 * g, 0.7, 1.85);
  float z = s * amp;
  z += 0.17 * exp(-pow((v - 0.45) / 0.22, 2.0)) * smoothstep(0.0, 0.6, a) * uOpen;
  z += sin(uTime * 0.9 + v * 2.2 + a * 3.5) * 0.04 * v * v;
  z += uPtr.y * 0.03 * v;
  x += uPtr.x * 0.08 * v * v;
  return vec3(x, (uv.y - 0.5) * H, z);
}
void main() {
  float f0, f1, f2;
  vec3 p = disp(uv, f0);
  vec3 pu = disp(uv + vec2(0.003, 0.0), f1);
  vec3 pv = disp(uv + vec2(0.0, 0.003), f2);
  vec3 n = normalize(cross(pu - p, pv - p));
  vN = normalize(normalMatrix * n);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vView = -mv.xyz; vFold = f0; vV = 1.0 - uv.y;
  gl_Position = projectionMatrix * mv;
}`

/* Бархат: тёмные впадины, яркий скользящий «ворс» по краям складок, тонкое зерно. */
const panelFrag = /* glsl */ `
uniform vec3 uDeep; uniform vec3 uLight;
varying vec3 vN; varying vec3 vView; varying float vFold; varying float vV;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(vView);
  vec3 L = normalize(vec3(-0.45, 0.6, 0.75));
  float ndv = max(dot(N, V), 0.0);
  float wrap = clamp((dot(N, L) + 0.55) / 1.55, 0.0, 1.0);
  float ao = mix(0.5, 1.0, smoothstep(-1.0, 0.7, vFold));
  vec3 col = mix(uDeep, uLight, pow(wrap, 1.5)) * ao;
  col += uLight * pow(1.0 - ndv, 2.3) * 0.5;
  col += vec3(1.0) * pow(max(dot(reflect(-L, N), V), 0.0), 28.0) * 0.07;
  col *= mix(0.8, 1.0, smoothstep(0.0, 0.1, vV));
  col += (hash(gl_FragCoord.xy) - 0.5) * 0.035;
  gl_FragColor = vec4(col, 1.0);
}`

function Panel({ side, seg, uOpen }: { side: 1 | -1; seg: [number, number]; uOpen: THREE.IUniform<number> }) {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 }, uSide: { value: side }, uOpen, uPtr: { value: new THREE.Vector2() },
      uDeep: { value: new THREE.Color(fabrics[0].deep) }, uLight: { value: new THREE.Color(fabrics[0].light) },
    }),
    [side, uOpen],
  )
  const tD = useMemo(() => new THREE.Color(), [])
  const tL = useMemo(() => new THREE.Color(), [])
  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime
    uniforms.uPtr.value.copy(ptr)
    const f = fabrics[ctl.fabric]
    uniforms.uDeep.value.lerp(tD.set(f.deep), 0.08)
    uniforms.uLight.value.lerp(tL.set(f.light), 0.08)
  })
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[1, 1, seg[0], seg[1]]} />
      <shaderMaterial uniforms={uniforms} vertexShader={panelVert} fragmentShader={panelFrag} side={THREE.DoubleSide} />
    </mesh>
  )
}

const ptr = new THREE.Vector2()

/* Белый тюль: тонкие складки, плотнее на изгибах, мягкие тени от оконного переплёта. */
const tulleVert = /* glsl */ `
uniform float uTime; uniform vec2 uPtr; varying vec3 vView; varying vec2 vP;
void main() {
  vec3 p = position;
  float low = 0.3 + (0.5 - uv.y);
  p.z += (sin(p.x * 15.0 + sin(p.y * 1.6) * 1.2 + uTime * 0.6) * 0.075 + sin(p.x * 5.0 + uTime * 0.45) * 0.05) * low + uPtr.x * 0.04 * low;
  vP = p.xy;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vView = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}`
const tulleFrag = /* glsl */ `
uniform float uDark; varying vec3 vView; varying vec2 vP;
void main() {
  vec3 N = normalize(cross(dFdx(vView), dFdy(vView)));
  float nz = abs(N.z);
  vec3 col = mix(vec3(0.66, 0.77, 0.84), vec3(1.0), smoothstep(0.72, 1.0, nz));
  float u1 = abs(fract((vP.x * 0.9 + vP.y * 0.32) * 0.85) - 0.5) * 2.0;
  float u2 = abs(fract((vP.x * -0.2 + vP.y * 0.95) * 0.7 + 0.3) - 0.5) * 2.0;
  float bars = max(smoothstep(0.9, 0.99, u1), smoothstep(0.92, 0.99, u2));
  col *= 1.0 - 0.07 * bars;
  col *= mix(1.0, 0.78, uDark);
  float alpha = 0.55 + 0.4 * (1.0 - smoothstep(0.7, 1.0, nz));
  gl_FragColor = vec4(col, alpha);
}`

function Tulle({ dark }: { dark: number }) {
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uPtr: { value: new THREE.Vector2() }, uDark: { value: dark } }), [dark])
  useFrame(({ clock }) => { uniforms.uTime.value = clock.elapsedTime; uniforms.uPtr.value.copy(ptr) })
  return (
    <mesh position={[0, -0.02, -0.3]}>
      <planeGeometry args={[3.7, H, 150, 40]} />
      <shaderMaterial uniforms={uniforms} vertexShader={tulleVert} fragmentShader={tulleFrag} transparent depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

function WindowLight({ dark }: { dark: boolean }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256
    const g = c.getContext('2d')!
    const r = g.createRadialGradient(128, 118, 8, 128, 128, 128)
    if (dark) { r.addColorStop(0, 'rgba(190,212,245,1)'); r.addColorStop(0.55, 'rgba(95,130,190,.65)'); r.addColorStop(1, 'rgba(60,90,150,0)') }
    else { r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.55, 'rgba(226,240,255,.9)'); r.addColorStop(1, 'rgba(210,228,250,0)') }
    g.fillStyle = r; g.fillRect(0, 0, 256, 256)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
  }, [dark])
  const frame = dark ? '#8aa5cf' : '#e6edf6'
  return (
    <group position={[0, -0.05, -0.9]}>
      <mesh><planeGeometry args={[5.4, 4.8]} /><meshBasicMaterial map={tex} transparent depthWrite={false} /></mesh>
      <mesh position={[0, 0, 0.03]}><planeGeometry args={[3.1, 3.4]} /><meshBasicMaterial color={dark ? '#b9cdee' : '#e9f3fc'} /></mesh>
      {[[0, 1.7, 3.3, 0.09], [0, -1.7, 3.3, 0.09], [-1.6, 0, 0.09, 3.5], [1.6, 0, 0.09, 3.5], [0, 0, 0.06, 3.4], [0, 0.55, 3.1, 0.05]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.06]}><planeGeometry args={[w, h]} /><meshBasicMaterial color={frame} /></mesh>
      ))}
    </group>
  )
}

const gold = { color: '#d9ab52', metalness: 1, roughness: 0.24 } as const

/** Кисть: головка, перехват и «пряди». */
function Tassel() {
  const strands = useMemo(() => Array.from({ length: 26 }, (_, i) => (i / 26) * Math.PI * 2), [])
  return (
    <group>
      <mesh position={[0, 0, 0]}><sphereGeometry args={[0.045, 20, 20]} /><meshStandardMaterial {...gold} /></mesh>
      <mesh position={[0, -0.09, 0]} scale={[1, 1.15, 1]}><sphereGeometry args={[0.052, 20, 20]} /><meshStandardMaterial {...gold} /></mesh>
      <mesh position={[0, -0.16, 0]}><cylinderGeometry args={[0.07, 0.05, 0.035, 20]} /><meshStandardMaterial {...gold} roughness={0.35} /></mesh>
      {strands.map((a, i) => (
        <mesh key={i} position={[Math.cos(a) * 0.05, -0.27, Math.sin(a) * 0.05]} rotation={[Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2]}>
          <cylinderGeometry args={[0.014, 0.008, 0.21, 6]} /><meshStandardMaterial {...gold} roughness={0.38} />
        </mesh>
      ))}
    </group>
  )
}

function Hardware({ uOpen }: { uOpen: THREE.IUniform<number> }) {
  const rings = useRef<(THREE.Mesh | null)[]>([])
  const ties = useRef<(THREE.Group | null)[]>([])
  const loops = useRef<(THREE.Mesh | null)[]>([])
  const idx = Array.from({ length: 9 }, (_, i) => i / 8)

  useFrame(() => {
    const o = uOpen.value
    const spanTop = THREE.MathUtils.lerp(EDGE + 0.02, 1.7, o)
    const spanTie = THREE.MathUtils.lerp(EDGE + 0.02, 1.7 * 0.34, o)
    ;[-1, 1].forEach((s, si) => {
      idx.forEach((a, i) => {
        const m = rings.current[si * 9 + i]
        if (m) m.position.x = s * (EDGE - a * spanTop)
      })
      const g = ties.current[si], l = loops.current[si]
      if (g && l) {
        const k = THREE.MathUtils.smoothstep(o, 0.25, 0.6)
        g.visible = k > 0.01
        g.position.set(s * (EDGE - spanTie / 2) + ptr.x * 0.05, -0.442, 0.1 + 0.05 * o)
        l.scale.set(Math.max(0.05, spanTie / 2 + 0.03) * k, 0.2 * k, 1)
        g.children[1].position.set(s * -(spanTie / 2 + 0.015) * k, -0.07, 0.1)
      }
    })
  })

  return (
    <group>
      <group position={[0, H / 2 + 0.03, 0.02]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.032, 0.032, 4.3, 28]} /><meshStandardMaterial {...gold} /></mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 2.2, 0, 0]}><sphereGeometry args={[0.115, 32, 32]} /><meshStandardMaterial {...gold} /></mesh>
            <mesh position={[s * 2.08, 0, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.05, 0.05, 0.05, 20]} /><meshStandardMaterial {...gold} /></mesh>
            {idx.map((_, i) => (
              <mesh key={i} ref={(m) => { rings.current[(s < 0 ? 0 : 9) + i] = m }} rotation={[0, Math.PI / 2, 0]}>
                <torusGeometry args={[0.058, 0.012, 8, 22]} /><meshStandardMaterial {...gold} />
              </mesh>
            ))}
          </group>
        ))}
      </group>
      {[-1, 1].map((s, si) => (
        <group key={s} ref={(g) => { ties.current[si] = g }}>
          <mesh ref={(m) => { loops.current[si] = m }} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[1, 0.03, 10, 48]} /><meshStandardMaterial {...gold} roughness={0.4} />
          </mesh>
          <group>
            <Tassel />
          </group>
        </group>
      ))}
    </group>
  )
}

function Env() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl)
    const env = pm.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = env.texture
    scene.environmentIntensity = 0.85
    return () => { scene.environment = null; env.dispose(); pm.dispose() }
  }, [gl, scene])
  return null
}

function Rig({ children, uOpen }: { children: React.ReactNode; uOpen: THREE.IUniform<number> }) {
  const g = useRef<THREE.Group>(null)
  const { camera, size, gl } = useThree()

  // перетаскивание: от центра — раздвигает шторы, к центру — сдвигает
  useEffect(() => {
    const el = gl.domElement
    let drag = false, sx = 0, st = 0
    const rel = (x: number) => Math.abs(x - el.getBoundingClientRect().left - el.clientWidth / 2)
    const down = (e: PointerEvent) => { drag = true; sx = e.clientX; st = ctl.target }
    const move = (e: PointerEvent) => { if (drag) ctl.setTarget(st + (rel(e.clientX) - rel(sx)) / (el.clientWidth * 0.3)) }
    const up = () => { drag = false }
    el.addEventListener('pointerdown', down); window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up)
    return () => { el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up) }
  }, [gl])

  useFrame(({ pointer, clock }, dt) => {
    // шторы раздвигаются сами, когда закончилась заставка
    if (!ctl.started && document.documentElement.classList.contains('hero-go')) { ctl.started = true; ctl.startAt = clock.elapsedTime + 0.6 }
    if (ctl.started && ctl.startAt && clock.elapsedTime >= ctl.startAt) { ctl.startAt = 0; ctl.setTarget(1) }
    ctl.cur += (ctl.target - ctl.cur) * (1 - Math.exp(-dt * 2.1))
    uOpen.value = ctl.cur

    ptr.x += (pointer.x - ptr.x) * 0.06
    ptr.y += (pointer.y - ptr.y) * 0.06
    const z = Math.max(7.4, 5.2 / (2 * Math.tan(THREE.MathUtils.degToRad(16)) * (size.width / size.height)))
    camera.position.z += (z - camera.position.z) * 0.2
    if (g.current) { g.current.rotation.y = ptr.x * 0.2; g.current.rotation.x = -ptr.y * 0.07 }
  })
  return <group ref={g}>{children}</group>
}

export default function Curtain3D({ active, detail, tone }: { active: boolean; detail: 'hi' | 'lo'; tone: 'light' | 'dark' }) {
  const seg: [number, number] = detail === 'hi' ? [170, 110] : [100, 70]
  const uOpen = useMemo<THREE.IUniform<number>>(() => ({ value: ctl.cur }), [])
  const dark = tone === 'dark'
  return (
    <Canvas
      flat
      frameloop={active ? 'always' : 'never'}
      dpr={[1, detail === 'hi' ? 1.75 : 1.5]}
      camera={{ position: [0, 0.1, 9], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-label="Интерактивная 3D-модель окна со шторами: потяните в стороны, чтобы раздвинуть или сдвинуть"
    >
      <Env />
      <ambientLight intensity={dark ? 0.5 : 0.9} />
      <directionalLight position={[-3, 4, 6]} intensity={dark ? 1.4 : 2.0} />
      <Rig uOpen={uOpen}>
        <WindowLight dark={dark} />
        <Tulle dark={dark ? 1 : 0} />
        <Panel side={-1} seg={seg} uOpen={uOpen} />
        <Panel side={1} seg={seg} uOpen={uOpen} />
        <Hardware uOpen={uOpen} />
      </Rig>
    </Canvas>
  )
}
