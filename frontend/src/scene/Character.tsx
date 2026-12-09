import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import type { Group } from 'three'
import { findPath, type Vec2 } from './pathfinding'

const SKIN = '#ffd9b8'
const HAIR = '#5a3b2e'
const SHIRT = '#6fb3e8'
const PANTS = '#4b5d8a'
const SHOE = '#fbf6f0'

const WALK_SPEED = 2.4 // 单位/秒
const TURN_RATE = 12 // 转向的平滑系数，越大转得越快
const HIP_Y = 0.52 // 腿的转轴（髋）高度

export type WalkCommand = {
  /** 目标物体 id，到达时原样回传 */
  id: string
  /** 站位 [x, z] */
  dest: Vec2
  /** 到达后的面朝角度（绕 y 轴，0 表示面朝 +z） */
  facing: number
  /** 每次点击递增，用来区分"再次点击同一个物体" */
  seq: number
}

type CharacterProps = {
  /** 初始站位 [x, z] */
  start?: Vec2
  startFacing?: number
  command: WalkCommand | null
  /** 走到站位并转好身后触发（之后接 modal） */
  onArrive?: (id: string) => void
}

/** 把角度差折到 [-π, π] */
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

/**
 * 圆润卡通小人：待机呼吸；收到 command 后沿避障路径走到站位，
 * 边走边转向、摆臂迈腿，到达后转身面向物体。
 */
export function Character({ start = [0.6, 1.4], startFacing = 0.6, command, onArrive }: CharacterProps) {
  const root = useRef<Group>(null)
  const body = useRef<Group>(null)
  const armL = useRef<Group>(null)
  const armR = useRef<Group>(null)
  const legL = useRef<Group>(null)
  const legR = useRef<Group>(null)

  const pos = useRef<Vec2>([...start])
  const facing = useRef(startFacing)
  const path = useRef<Vec2[]>([])
  const pending = useRef<{ id: string; facing: number } | null>(null)
  const walkBlend = useRef(0)
  const phase = useRef(0)
  const onArriveRef = useRef(onArrive)
  useEffect(() => {
    onArriveRef.current = onArrive
  }, [onArrive])

  useEffect(() => {
    if (!command) return
    path.current = findPath(pos.current, command.dest)
    pending.current = { id: command.id, facing: command.facing }
  }, [command])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const t = clock.getElapsedTime()

    // 1. 沿路径前进
    const next = path.current[0]
    if (next) {
      const dx = next[0] - pos.current[0]
      const dz = next[1] - pos.current[1]
      const dist = Math.hypot(dx, dz)
      const step = WALK_SPEED * dt
      if (dist <= step) {
        pos.current = [next[0], next[1]]
        path.current.shift()
      } else {
        pos.current = [pos.current[0] + (dx / dist) * step, pos.current[1] + (dz / dist) * step]
        const diff = wrapAngle(Math.atan2(dx, dz) - facing.current)
        facing.current += diff * (1 - Math.exp(-TURN_RATE * dt))
      }
    } else if (pending.current) {
      // 2. 路径走完后转身面向物体，转好才算到达
      const diff = wrapAngle(pending.current.facing - facing.current)
      facing.current += diff * (1 - Math.exp(-TURN_RATE * dt))
      if (Math.abs(diff) < 0.05) {
        const { id } = pending.current
        pending.current = null
        onArriveRef.current?.(id)
      }
    }

    const walking = path.current.length > 0

    // 3. 动画：走路与待机之间平滑过渡
    walkBlend.current += ((walking ? 1 : 0) - walkBlend.current) * (1 - Math.exp(-10 * dt))
    const blend = walkBlend.current
    phase.current += dt * 9 * blend
    const swing = Math.sin(phase.current)

    if (root.current) {
      root.current.position.set(pos.current[0], 0, pos.current[1])
      root.current.rotation.y = facing.current
    }
    if (body.current) {
      const idle = Math.sin(t * 2.2) * 0.025 * (1 - blend)
      const bounce = Math.abs(swing) * 0.06 * blend
      body.current.position.y = idle + bounce
    }
    if (legL.current) legL.current.rotation.x = swing * 0.7 * blend
    if (legR.current) legR.current.rotation.x = -swing * 0.7 * blend
    const breathe = Math.sin(t * 2.2) * 0.04 * (1 - blend)
    if (armL.current) {
      armL.current.rotation.x = -swing * 0.6 * blend
      armL.current.rotation.z = 0.12 + breathe
    }
    if (armR.current) {
      armR.current.rotation.x = swing * 0.6 * blend
      armR.current.rotation.z = -0.12 - breathe
    }
  })

  return (
    <group ref={root}>
      <group ref={body}>
        {/* 腿 + 鞋：以髋为轴摆动 */}
        {(
          [
            [-0.14, legL],
            [0.14, legR],
          ] as const
        ).map(([x, ref]) => (
          <group key={x} ref={ref} position={[x, HIP_Y, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.1, 0.28, 8, 16]} />
              <meshStandardMaterial color={PANTS} roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.08 - HIP_Y, 0.05]} scale={[1, 0.65, 1.4]} castShadow>
              <sphereGeometry args={[0.13, 20, 20]} />
              <meshStandardMaterial color={SHOE} roughness={0.7} />
            </mesh>
          </group>
        ))}

        {/* 身体 */}
        <mesh position={[0, 0.78, 0]} castShadow>
          <capsuleGeometry args={[0.24, 0.3, 8, 20]} />
          <meshStandardMaterial color={SHIRT} roughness={0.8} />
        </mesh>

        {/* 手臂：以肩膀为轴摆动 */}
        {(
          [
            [-0.3, armL],
            [0.3, armR],
          ] as const
        ).map(([x, ref]) => (
          <group key={x} ref={ref} position={[x, 0.98, 0]}>
            <mesh position={[0, -0.2, 0]} castShadow>
              <capsuleGeometry args={[0.075, 0.26, 8, 14]} />
              <meshStandardMaterial color={SHIRT} roughness={0.8} />
            </mesh>
            <mesh position={[0, -0.42, 0]} castShadow>
              <sphereGeometry args={[0.08, 16, 16]} />
              <meshStandardMaterial color={SKIN} roughness={0.8} />
            </mesh>
          </group>
        ))}

        {/* 头 */}
        <group position={[0, 1.38, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.36, 32, 32]} />
            <meshStandardMaterial color={SKIN} roughness={0.75} />
          </mesh>
          {/* 头发：上半球罩在头顶并略向后 */}
          <mesh position={[0, 0.03, -0.03]} rotation={[-0.25, 0, 0]} castShadow>
            <sphereGeometry args={[0.385, 32, 32, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={HAIR} roughness={0.9} />
          </mesh>
          {/* 眼睛 */}
          {[-0.13, 0.13].map((x) => (
            <mesh key={x} position={[x, 0.02, 0.33]} scale={[1, 1.25, 0.6]}>
              <sphereGeometry args={[0.045, 16, 16]} />
              <meshStandardMaterial color="#2b2b3a" roughness={0.4} />
            </mesh>
          ))}
          {/* 腮红 */}
          {[-0.21, 0.21].map((x) => (
            <mesh key={x} position={[x, -0.08, 0.3]} scale={[1.3, 0.8, 0.4]}>
              <sphereGeometry args={[0.05, 16, 16]} />
              <meshStandardMaterial color="#ff9a9a" roughness={0.9} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  )
}
