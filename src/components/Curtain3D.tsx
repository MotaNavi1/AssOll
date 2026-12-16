import { useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

const H = 3.4
const PW = 1.7
const EDGE = 1.95

/* Складки считаются на видеокарте: форма, нормали (по конечным разностям), мягкий шёлковый блик. */
const panelVert = /* glsl */ `
uniform float uTime; uniform float uSide; uniform vec2 uPtr;
varying vec3 vN; varying vec3 vView; varying float vFold; varying float vV;
const float PW = ${PW.toFixed(2)}; const float H = ${H.toFixed(2)}; const float EDGE = ${EDGE.toFixed(2)};

vec3 disp(vec2 uv, out float fold) {
  float a = uSide < 0.0 ? uv.x : 1.0 - uv.x;   // 0 у стены, 1 к центру окна
  float v = 1.0 - uv.y;                         // 0 карниз, 1 пол
  float pinch = 1.0 - 0.6 * exp(-pow((v - 0.63) / 0.085, 2.0));      // подхват
  float flare = 1.0 + 0.1 * smoothstep(0.7, 1.0, v);
  float breathe = 1.0 + 0.03 * sin(uTime * 0.5) - uPtr.x * 0.03 * uSide;
  float w = PW * pinch * flare * breathe;
  float x = uSide * (EDGE - a * w);
  float warp = sin(v * 3.1 + a * 4.0) * 0.9 + sin(v * 7.0 - a * 2.0 + uTime * 0.2) * 0.25;
  float s = sin(a * 20.0 + warp);
  fold = s;
  float amp = mix(0.035, 0.12, smoothstep(0.0, 0.55, v)) * mix(0.55, 1.0, pinch);
  float z = s * amp;
  z += 0.16 * exp(-pow((v - 0.45) / 0.22, 2.0)) * smoothstep(0.0, 0.6, a);
  z += sin(uTime * 0.9 + v * 2.2 + a * 3.5) * 0.045 * v * v;
  z += uPtr.y * 0.03 * v;
  x += uPtr.x * 0.09 * v * v;
  return vec3(x, (uv.y - 0.5) * H, z);
}
void main() {
  float f0, f1, f2;
  vec3 p = disp(uv, f0);
  vec3 pu = disp(uv + vec2(0.004, 0.0), f1);
  vec3 pv = disp(uv + vec2(0.0, 0.004), f2);
  vec3 n = normalize(cross(pu - p, pv - p));
  vN = normalize(normalMatrix * n);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vView = -mv.xyz; vFold = f0; vV = 1.0 - uv.y;
  gl_Position = projectionMatrix * mv;
}`

const panelFrag = /* glsl */ `
uniform vec3 uDeep; uniform vec3 uLight;
varying vec3 vN; varying vec3 vView; varying float vFold; varying float vV;
void main() {
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(vView);
  vec3 L = normalize(vec3(-0.45, 0.55, 0.8));
  float wrap = clamp((dot(N, L) + 0.5) / 1.5, 0.0, 1.0);
  float ao = mix(0.6, 1.0, smoothstep(-1.0, 0.8, vFold));
  vec3 col = mix(uDeep, uLight, wrap * wrap) * ao;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  col += vec3(0.5, 0.68, 0.95) * fres * 0.35;
  float spec = pow(max(dot(reflect(-L, N), V), 0.0), 22.0);
  col += vec3(0.78, 0.88, 1.0) * spec * 0.4;
  col *= mix(0.82, 1.0, smoothstep(0.0, 0.12, vV));   // лёгкая тень под карнизом
  gl_FragColor = vec4(col, 1.0);
}`

function Panel({ side, seg }: { side: 1 | -1; seg: [number, number] }) {
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 }, uSide: { value: side }, uPtr: { value: new THREE.Vector2() },
      uDeep: { value: new THREE.Color('#142b5c') }, uLight: { value: new THREE.Color('#5f88c8') },
    }),
    [side],
  )
  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime
    uniforms.uPtr.value.copy(ptr.current)
  })
  return (
    <mesh frustumCulled={false}>
      <planeGeometry args={[1, 1, seg[0], seg[1]]} />
      <shaderMaterial uniforms={uniforms} vertexShader={panelVert} fragmentShader={panelFrag} side={THREE.DoubleSide} />
    </mesh>
  )
}

const ptr = { current: new THREE.Vector2() }

const tulleVert = /* glsl */ `
uniform float uTime; uniform vec2 uPtr; varying vec3 vView; varying float vV;
void main() {
  vec3 p = position;
  float v = 0.5 - uv.y;
  p.z += (sin(p.x * 6.5 + uTime * 0.7) * 0.05 + sin(p.x * 2.3 + p.y * 1.3 + uTime * 0.5) * 0.05) * (0.25 + (v + 0.5)) + uPtr.x * 0.04 * (v + 0.5);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vView = -mv.xyz; vV = 1.0 - uv.y;
  gl_Position = projectionMatrix * mv;
}`
const tulleFrag = /* glsl */ `
varying vec3 vView; varying float vV;
void main() {
  vec3 N = normalize(cross(dFdx(vView), dFdy(vView)));
  float fres = pow(1.0 - abs(dot(N, normalize(vView))), 2.0);
  float a = 0.2 + 0.35 * fres;
  gl_FragColor = vec4(vec3(0.96, 0.98, 1.0), a);
}`

function Tulle() {
  const uniforms = useMemo(() => ({ uTime: { value: 0 }, uPtr: { value: new THREE.Vector2() } }), [])
  useFrame(({ clock }) => { uniforms.uTime.value = clock.elapsedTime; uniforms.uPtr.value.copy(ptr.current) })
  return (
    <mesh position={[0, -0.02, -0.35]}>
      <planeGeometry args={[3.6, H, 60, 40]} />
      <shaderMaterial uniforms={uniforms} vertexShader={tulleVert} fragmentShader={tulleFrag} transparent depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  )
}

function WindowLight() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 256
    const g = c.getContext('2d')!
    const r = g.createRadialGradient(128, 118, 8, 128, 128, 128)
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.55, 'rgba(226,240,255,.9)'); r.addColorStop(1, 'rgba(210,228,250,0)')
    g.fillStyle = r; g.fillRect(0, 0, 256, 256)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
  }, [])
  const frame = '#e9eff7'
  return (
    <group position={[0, -0.05, -0.9]}>
      <mesh><planeGeometry args={[5.2, 4.6]} /><meshBasicMaterial map={tex} transparent depthWrite={false} /></mesh>
      <mesh position={[0, 0, 0.03]}><planeGeometry args={[3.0, 3.3]} /><meshBasicMaterial color="#f7fbff" /></mesh>
      {[[0, 1.67, 3.2, 0.09], [0, -1.67, 3.2, 0.09], [-1.55, 0, 0.09, 3.4], [1.55, 0, 0.09, 3.4], [0, 0, 0.06, 3.3], [0, 0.55, 3.0, 0.05]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.06]}><planeGeometry args={[w, h]} /><meshBasicMaterial color={frame} /></mesh>
      ))}
    </group>
  )
}

const metal = { color: '#d3dbe7', metalness: 0.35, roughness: 0.28 } as const

function Hardware() {
  const rings = Array.from({ length: 9 }, (_, i) => i / 8)
  return (
    <group>
      <group position={[0, H / 2 + 0.03, 0.02]}>
        <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 4.3, 24]} /><meshStandardMaterial {...metal} /></mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[s * 2.2, 0, 0]}><sphereGeometry args={[0.1, 24, 24]} /><meshStandardMaterial {...metal} /></mesh>
            {rings.map((a) => (
              <mesh key={a} position={[s * (EDGE - a * PW), 0, 0]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[0.06, 0.013, 8, 20]} /><meshStandardMaterial {...metal} /></mesh>
            ))}
          </group>
        ))}
      </group>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * (EDGE - 0.34), -0.44, 0.1]}>
          <mesh scale={[1, 1, 0.38]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.34, 0.022, 10, 40]} /><meshStandardMaterial {...metal} /></mesh>
          <mesh position={[s * -0.3, -0.16, 0.12]}><sphereGeometry args={[0.05, 16, 16]} /><meshStandardMaterial {...metal} /></mesh>
          <mesh position={[s * -0.3, -0.32, 0.12]}><coneGeometry args={[0.07, 0.26, 20]} /><meshStandardMaterial color="#9fb6d6" roughness={0.6} /></mesh>
        </group>
      ))}
    </group>
  )
}

function Rig({ children }: { children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null)
  const { camera, size } = useThree()
  useFrame(({ pointer }) => {
    ptr.current.x += (pointer.x - ptr.current.x) * 0.06
    ptr.current.y += (pointer.y - ptr.current.y) * 0.06
    const z = Math.max(7.4, 5.1 / (2 * Math.tan(THREE.MathUtils.degToRad(16)) * (size.width / size.height)))
    camera.position.z += (z - camera.position.z) * 0.2
    if (g.current) {
      g.current.rotation.y = ptr.current.x * 0.2
      g.current.rotation.x = -ptr.current.y * 0.07
    }
  })
  return <group ref={g}>{children}</group>
}

export default function Curtain3D({ active, detail }: { active: boolean; detail: 'hi' | 'lo' }) {
  const seg: [number, number] = detail === 'hi' ? [150, 110] : [90, 70]
  return (
    <Canvas
      flat
      frameloop={active ? 'always' : 'never'}
      dpr={[1, detail === 'hi' ? 1.75 : 1.5]}
      camera={{ position: [0, 0.1, 9], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-label="3D-модель: шторы с подхватами на карнизе"
    >
      <ambientLight intensity={1.1} />
      <hemisphereLight args={['#f2f8ff', '#9fb4cf', 0.9]} />
      <directionalLight position={[-3, 4, 6]} intensity={2.4} />
      <Rig>
        <WindowLight />
        <Tulle />
        <Panel side={-1} seg={seg} />
        <Panel side={1} seg={seg} />
        <Hardware />
      </Rig>
    </Canvas>
  )
}
