import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const W = 1.55
const H = 3.3

/** Одна створка шторы: складки, подхват и колыхание от «ветра» и курсора. */
function Panel({ side, detail }: { side: 1 | -1; detail: 'hi' | 'lo' }) {
  const geo = useMemo(
    () => new THREE.PlaneGeometry(W, H, detail === 'hi' ? 70 : 34, detail === 'hi' ? 100 : 50),
    [detail],
  )
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo])

  useFrame(({ clock, pointer }) => {
    const t = clock.elapsedTime
    const pos = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const u = (base[i * 3] + W / 2) / W // 0..1 слева направо
      const v = (H / 2 - base[i * 3 + 1]) / H // 0 — карниз, 1 — пол
      const a = side < 0 ? u : 1 - u // 0 — у стены, 1 — к центру окна
      const pinch = 1 - 0.58 * Math.exp(-(((v - 0.64) / 0.1) ** 2)) // подхват
      const open = 0.92 + 0.06 * Math.sin(t * 0.5) + pointer.x * 0.04 * -side
      const x = side * (1.95 - a * W * pinch * open)
      const fold = Math.sin(a * Math.PI * 2 * 7 + Math.sin(v * 2.4) * 0.6)
      const amp = (0.035 + 0.075 * v) * (0.5 + 0.5 * pinch) + 0.05 * Math.exp(-(((v - 0.64) / 0.12) ** 2))
      const wind = Math.sin(t * 0.9 + v * 2.6 + a * 3) * 0.04 * v * v + pointer.y * 0.015 * v
      const sway = pointer.x * 0.07 * v * v
      pos.setXYZ(i, x + sway, base[i * 3 + 1], fold * amp + wind + 0.0)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  })

  return (
    <mesh geometry={geo} position={[0, 0, 0.12]}>
      <meshPhysicalMaterial color="#2f5c9e" roughness={0.82} sheen={1} sheenColor={new THREE.Color('#bcd6f5')} sheenRoughness={0.5} side={THREE.DoubleSide} />
    </mesh>
  )
}

/** Лёгкий тюль за шторами. */
function Tulle({ detail }: { detail: 'hi' | 'lo' }) {
  const geo = useMemo(() => new THREE.PlaneGeometry(3.3, H, detail === 'hi' ? 60 : 28, 40), [detail])
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo])
  useFrame(({ clock, pointer }) => {
    const t = clock.elapsedTime
    const pos = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3], y = base[i * 3 + 1]
      const v = (H / 2 - y) / H
      const z = Math.sin(x * 5.5 + t * 0.7) * 0.05 * (0.3 + v) + Math.sin(x * 2 + y * 1.5 + t * 0.5) * 0.04 + pointer.x * 0.03 * v
      pos.setZ(i, z)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  })
  return (
    <mesh geometry={geo} position={[0, 0, -0.25]}>
      <meshStandardMaterial color="#f4f9ff" transparent opacity={0.42} roughness={1} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  )
}

function Window() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256
    const g = c.getContext('2d')!; const gr = g.createLinearGradient(0, 0, 0, 256)
    gr.addColorStop(0, '#cfe3f7'); gr.addColorStop(0.6, '#f2f8ff'); gr.addColorStop(1, '#ffffff')
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256)
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
  }, [])
  const frame = '#f3f6fa'
  return (
    <group position={[0, -0.05, -0.7]}>
      <mesh><planeGeometry args={[3.0, 3.0]} /><meshBasicMaterial map={tex} /></mesh>
      {/* рама */}
      <mesh position={[0, 1.5, 0.02]}><boxGeometry args={[3.2, 0.1, 0.1]} /><meshStandardMaterial color={frame} /></mesh>
      <mesh position={[0, -1.5, 0.02]}><boxGeometry args={[3.2, 0.1, 0.1]} /><meshStandardMaterial color={frame} /></mesh>
      <mesh position={[-1.55, 0, 0.02]}><boxGeometry args={[0.1, 3.1, 0.1]} /><meshStandardMaterial color={frame} /></mesh>
      <mesh position={[1.55, 0, 0.02]}><boxGeometry args={[0.1, 3.1, 0.1]} /><meshStandardMaterial color={frame} /></mesh>
      <mesh position={[0, 0, 0.02]}><boxGeometry args={[0.07, 3.0, 0.08]} /><meshStandardMaterial color={frame} /></mesh>
      <mesh position={[0, -1.62, 0.2]}><boxGeometry args={[3.6, 0.07, 0.4]} /><meshStandardMaterial color="#e6ecf4" /></mesh>
    </group>
  )
}

function Rod() {
  const metal = { color: '#c9d1dc', metalness: 0.95, roughness: 0.22 }
  return (
    <group position={[0, 1.72, 0.22]}>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 4.0, 24]} /><meshStandardMaterial {...metal} /></mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 2.05, 0, 0]}><sphereGeometry args={[0.1, 24, 24]} /><meshStandardMaterial {...metal} /></mesh>
      ))}
    </group>
  )
}

function Scene({ detail }: { detail: 'hi' | 'lo' }) {
  const group = useRef<THREE.Group>(null)
  useFrame(({ pointer }) => {
    if (!group.current) return
    group.current.rotation.y += (pointer.x * 0.22 - group.current.rotation.y) * 0.05
    group.current.rotation.x += (-pointer.y * 0.08 - group.current.rotation.x) * 0.05
  })
  return (
    <group ref={group} position={[0, -0.1, 0]}>
      <Window /><Tulle detail={detail} />
      <Panel side={-1} detail={detail} /><Panel side={1} detail={detail} />
      <Rod />
    </group>
  )
}

export default function Curtain3D({ active, detail }: { active: boolean; detail: 'hi' | 'lo' }) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={[1, detail === 'hi' ? 1.75 : 1.25]}
      camera={{ position: [0, 0.1, 6.4], fov: 34 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      aria-label="3D-модель окна с развевающимися шторами"
    >
      <ambientLight intensity={0.75} />
      <hemisphereLight args={['#eaf4ff', '#9fb4cf', 0.6]} />
      <directionalLight position={[3, 4, 5]} intensity={2.1} />
      <pointLight position={[0, 0.5, -1.5]} intensity={6} color="#dcecff" distance={7} />
      <Scene detail={detail} />
    </Canvas>
  )
}
