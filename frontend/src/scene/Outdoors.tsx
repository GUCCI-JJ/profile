import { useLayoutEffect, useMemo, useRef } from 'react'
import { Color, Object3D, type InstancedMesh } from 'three'
import { Mat } from './materials'

const GRASS = '#a7dc8b'
const SOIL = '#b98a5e'

/** 固定种子的伪随机，保证每次刷新草丛、花的位置都一样 */
function rng(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 房间占地（含墙）；室外的东西不能种进这个范围 */
const inRoom = (x: number, z: number, pad = 0) => Math.abs(x) < 4.4 + pad && Math.abs(z) < 4.4 + pad

/** 浮在空中的草地小岛：上面一层草，下面渐渐收窄的泥土 */
function Island() {
  return (
    <group>
      <mesh position={[0, -0.455, 0]} receiveShadow>
        <cylinderGeometry args={[12, 12, 0.35, 64]} />
        <Mat kind="paint" color={GRASS} />
      </mesh>
      <mesh position={[0, -2.2, 0]} receiveShadow>
        <cylinderGeometry args={[12, 6.5, 3.4, 64]} />
        <Mat kind="paint" color={SOIL} />
      </mesh>
      <mesh position={[0, -4.6, 0]}>
        <coneGeometry args={[6.5, 1.8, 48]} />
        <Mat kind="paint" color="#a07650" />
      </mesh>
    </group>
  )
}

type TreeProps = { position: [number, number, number]; scale?: number; tone?: number }

/** 圆润的阔叶树：树干 + 三团叶子 */
function RoundTree({ position, scale = 1, tone = 0 }: TreeProps) {
  const greens = [
    ['#7fcf8d', '#6bc27c', '#8ad79a'],
    ['#8ed57f', '#79c870', '#9adf8c'],
    ['#6fbf8a', '#5fb27d', '#7fcb98'],
  ][tone % 3] as string[]
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.3, 2.2, 14]} />
        <Mat kind="wood" color="#a8703f" />
      </mesh>
      {(
        [
          [0, 3.1, 0, 1.55, 0],
          [0.95, 2.6, 0.25, 1.0, 1],
          [-0.9, 2.7, -0.3, 1.1, 2],
        ] as const
      ).map(([x, y, z, r, c]) => (
        <mesh key={`${x}${y}`} position={[x, y, z]} castShadow receiveShadow>
          <sphereGeometry args={[r, 24, 24]} />
          <Mat kind="leaf" color={greens[c]} />
        </mesh>
      ))}
    </group>
  )
}

/** 松树：三层圆锥 */
function PineTree({ position, scale = 1 }: Omit<TreeProps, 'tone'>) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.7, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.26, 1.4, 12]} />
        <Mat kind="wood" color="#9a6638" />
      </mesh>
      {(
        [
          [1.7, 1.45, 1.8],
          [2.7, 1.15, 1.6],
          [3.6, 0.8, 1.4],
        ] as const
      ).map(([y, r, h], i) => (
        <mesh key={y} position={[0, y, 0]} castShadow receiveShadow>
          <coneGeometry args={[r, h, 24]} />
          <Mat kind="leaf" color={['#5fae83', '#6bbb8d', '#79c89a'][i]} />
        </mesh>
      ))}
    </group>
  )
}

/** 灌木：几团压扁的球 */
function Bush({ position, scale = 1 }: Omit<TreeProps, 'tone'>) {
  return (
    <group position={position} scale={scale}>
      {(
        [
          [0, 0.45, 0, 0.62, '#78c985'],
          [0.55, 0.38, 0.2, 0.46, '#8ad496'],
          [-0.5, 0.36, -0.1, 0.44, '#6dbd7d'],
        ] as const
      ).map(([x, y, z, r, c]) => (
        <mesh key={`${x}${z}`} position={[x, y, z]} scale={[1, 0.82, 1]} castShadow receiveShadow>
          <sphereGeometry args={[r, 20, 20]} />
          <Mat kind="leaf" color={c} />
        </mesh>
      ))}
    </group>
  )
}

/** 一簇小花：细茎 + 彩色花头 */
function Flowers({ center, count, seed }: { center: [number, number]; count: number; seed: number }) {
  const items = useMemo(() => {
    const r = rng(seed)
    const colors = ['#ff9db1', '#ffd36b', '#ffffff', '#c9a6ff', '#ffb08a']
    return Array.from({ length: count }, () => ({
      x: center[0] + (r() - 0.5) * 2.4,
      z: center[1] + (r() - 0.5) * 2.4,
      h: 0.28 + r() * 0.2,
      c: colors[Math.floor(r() * colors.length)] as string,
    }))
  }, [center, count, seed])
  return (
    <group>
      {items.map((f, i) => (
        <group key={i} position={[f.x, -0.28, f.z]}>
          <mesh position={[0, f.h / 2, 0]}>
            <cylinderGeometry args={[0.015, 0.015, f.h, 6]} />
            <Mat kind="paint" color="#6bb877" />
          </mesh>
          <mesh position={[0, f.h + 0.02, 0]} castShadow>
            <sphereGeometry args={[0.07, 12, 12]} />
            <Mat kind="paint" color={f.c} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/** 草丛：一大批小圆锥，用实例化一次画完 */
function GrassTufts({ count = 260 }: { count?: number }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const r = rng(7)
    const dummy = new Object3D()
    const color = new Color()
    const palette = ['#8fd37b', '#9ddb86', '#7cc96f', '#a8e08f']
    let i = 0
    while (i < count) {
      const ang = r() * Math.PI * 2
      const rad = 4.6 + Math.sqrt(r()) * 7
      const x = Math.cos(ang) * rad
      const z = Math.sin(ang) * rad
      if (inRoom(x, z, 0.3) || rad > 11.4) continue
      const s = 0.6 + r() * 0.8
      dummy.position.set(x, -0.28 + 0.14 * s, z)
      dummy.rotation.set((r() - 0.5) * 0.3, r() * Math.PI, (r() - 0.5) * 0.3)
      dummy.scale.set(s, s * (1 + r() * 0.6), s)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, color.set(palette[Math.floor(r() * palette.length)] as string))
      i++
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [count])
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow receiveShadow>
      <coneGeometry args={[0.09, 0.42, 5]} />
      <Mat kind="paint" color="#ffffff" />
    </instancedMesh>
  )
}

/** 软软的云：几个压扁的白球叠在一起 */
function Cloud({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      {(
        [
          [0, 0, 0, 1.5],
          [1.4, -0.15, 0.2, 1.1],
          [-1.4, -0.2, -0.1, 1.15],
          [0.5, 0.45, -0.2, 1.0],
          [2.5, -0.35, 0, 0.7],
        ] as const
      ).map(([x, y, z, r]) => (
        <mesh key={`${x}${y}`} position={[x, y, z]} scale={[1, 0.7, 1]}>
          <sphereGeometry args={[r, 20, 20]} />
          <meshStandardMaterial color="#ffffff" roughness={1} emissive="#dce9ff" emissiveIntensity={0.35} />
        </mesh>
      ))}
    </group>
  )
}

/**
 * 房间外的环境：草地小岛、树、灌木、花、草丛，岛周围飘着云。
 * 高大的树都种在房间的后方和左侧（镜头看不到的那一面），免得挡住房间；
 * 右前方只放低矮的灌木和花。
 */
export function Outdoors() {
  return (
    <group>
      <Island />
      <GrassTufts />

      {/* 后方、左侧：树 */}
      <RoundTree position={[-7.5, -0.28, -7]} scale={1.25} tone={0} />
      <RoundTree position={[6.8, -0.28, -8.2]} scale={1.35} tone={1} />
      <RoundTree position={[-3.5, -0.28, -9.6]} scale={1.05} tone={2} />
      <RoundTree position={[1.2, -0.28, -8.6]} scale={0.8} tone={1} />
      <PineTree position={[-9.6, -0.28, -0.5]} scale={1.2} />
      <PineTree position={[9.8, -0.28, -4]} scale={1.1} />
      <PineTree position={[-8.6, -0.28, 5.5]} scale={0.95} />

      {/* 灌木 */}
      <Bush position={[-0.6, -0.28, -6.4]} scale={1.2} />
      <Bush position={[3.2, -0.28, -6.2]} scale={1} />
      <Bush position={[-5.2, -0.28, -6]} scale={1.1} />
      <Bush position={[8.4, -0.28, 0.6]} scale={1.1} />
      <Bush position={[7, -0.28, 6]} scale={0.9} />
      <Bush position={[-6.5, -0.28, 8]} scale={1} />
      <Bush position={[-6.3, -0.28, 1.8]} scale={0.85} />
      <Bush position={[2.5, -0.28, 8.2]} scale={0.95} />

      {/* 花丛 */}
      <Flowers center={[5.8, 5.2]} count={16} seed={11} />
      <Flowers center={[-5.6, 6.2]} count={14} seed={23} />
      <Flowers center={[6.4, -2.4]} count={12} seed={37} />
      <Flowers center={[-6.4, -3.2]} count={12} seed={41} />
      <Flowers center={[1.5, -6]} count={10} seed={53} />

      {/* 云：浮在岛的四周和下方（镜头从上往下看，天空在画面之外） */}
      <Cloud position={[-15, -2.6, -6]} scale={1.5} />
      <Cloud position={[16, -3.4, -9]} scale={1.7} />
      <Cloud position={[-13, -5.4, 9]} scale={1.3} />
      <Cloud position={[14, -5.8, 8]} scale={1.5} />
      <Cloud position={[2, -7, -15]} scale={1.8} />
    </group>
  )
}
