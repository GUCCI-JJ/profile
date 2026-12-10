import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import type { Group } from 'three'
import { GuitarModel } from './GuitarModel'
import { findPath, type Vec2 } from './pathfinding'

const SKIN = '#ffd9b8'
const HAIR = '#5a3b2e'
const SHIRT = '#6fb3e8'
const PANTS = '#4b5d8a'
const SHOE = '#fbf6f0'

const WALK_SPEED = 2.4 // 单位/秒
const TURN_RATE = 12 // 转向的平滑系数，越大转得越快
const HIP_Y = 0.52 // 腿的转轴（髋）高度

// 坐姿参数
const SIT_RATE = 5 // 坐下/起身的平滑系数
const SIT_DROP = 0.36 // 坐下时整个身体下沉的高度
const SIT_FACING = Math.PI / 4 // 坐下后面朝镜头的方向
const SIT_LEG_PITCH = -1.3 // 腿向前平伸（绕 x 轴）
const SIT_LEG_SPLAY = 0.4 // 两腿向外分开
const GUITAR_SCALE = 0.55 // 手持吉他相对琴架上的缩放

export type WalkCommand = {
  /** 目标物体 id，到达时原样回传 */
  id: string
  /** 站位 [x, z] */
  dest: Vec2
  /** 到达后的面朝角度（绕 y 轴，0 表示面朝 +z） */
  facing: number
  /** 到达后的姿势；'sit' 表示取下吉他坐下弹奏 */
  pose?: 'sit'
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
  /** 吉他是否在小人手里；用来让琴架上的吉他消失/回来 */
  onHoldingGuitarChange?: (holding: boolean) => void
}

/** 把角度差折到 [-π, π] */
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

/**
 * 圆润卡通小人：待机呼吸；收到 command 后沿避障路径走到站位，
 * 边走边转向、摆臂迈腿，到达后转身面向物体。
 * pose 为 'sit' 时取下吉他、坐到地上面朝镜头弹奏；再收到新指令会先起身（吉他放回琴架）再走。
 */
export function Character({
  start = [0.6, 1.4],
  startFacing = 0.6,
  command,
  onArrive,
  onHoldingGuitarChange,
}: CharacterProps) {
  const root = useRef<Group>(null)
  const body = useRef<Group>(null)
  const armL = useRef<Group>(null)
  const armR = useRef<Group>(null)
  const legL = useRef<Group>(null)
  const legR = useRef<Group>(null)
  const held = useRef<Group>(null)

  const pos = useRef<Vec2>([...start])
  const facing = useRef(startFacing)
  const path = useRef<Vec2[]>([])
  const pending = useRef<{ id: string; facing: number; pose?: 'sit' } | null>(null)
  const walkBlend = useRef(0)
  const phase = useRef(0)
  const sitTarget = useRef<0 | 1>(0)
  const sitBlend = useRef(0)
  const holding = useRef(false)
  const [playing, setPlaying] = useState(false)
  const playingRef = useRef(false)

  const onArriveRef = useRef(onArrive)
  const onHoldingRef = useRef(onHoldingGuitarChange)
  useEffect(() => {
    onArriveRef.current = onArrive
    onHoldingRef.current = onHoldingGuitarChange
  }, [onArrive, onHoldingGuitarChange])

  // 腿先前摆再向外转：欧拉角顺序换成 YXZ，向外分腿才不会被前摆"吃掉"
  useEffect(() => {
    if (legL.current) legL.current.rotation.order = 'YXZ'
    if (legR.current) legR.current.rotation.order = 'YXZ'
  }, [])

  useEffect(() => {
    if (!command) return
    const near =
      Math.hypot(pos.current[0] - command.dest[0], pos.current[1] - command.dest[1]) < 0.05
    // 已经坐在吉他前又点了吉他：不动，直接算到达
    if (command.pose === 'sit' && sitTarget.current === 1 && near) {
      onArriveRef.current?.(command.id)
      return
    }
    sitTarget.current = 0 // 先起身，起好了才会开始走
    path.current = findPath(pos.current, command.dest)
    pending.current = { id: command.id, facing: command.facing, pose: command.pose }
  }, [command])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const t = clock.getElapsedTime()

    sitBlend.current += (sitTarget.current - sitBlend.current) * (1 - Math.exp(-SIT_RATE * dt))
    const s = sitBlend.current
    const w = 1 - s
    const standing = sitTarget.current === 0 && s < 0.03

    if (standing) {
      const next = path.current[0]
      if (next) {
        // 1. 沿路径前进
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
          const { id, pose } = pending.current
          pending.current = null
          if (pose === 'sit') sitTarget.current = 1
          onArriveRef.current?.(id)
        }
      }
    } else if (sitTarget.current === 1) {
      // 3. 坐下的同时转向镜头
      const diff = wrapAngle(SIT_FACING - facing.current)
      facing.current += diff * (1 - Math.exp(-TURN_RATE * 0.6 * dt))
    }

    const walking = standing && path.current.length > 0

    // 走路与待机之间平滑过渡
    walkBlend.current += ((walking ? 1 : 0) - walkBlend.current) * (1 - Math.exp(-10 * dt))
    const blend = walkBlend.current
    phase.current += dt * 9 * blend
    const swing = Math.sin(phase.current)

    // 吉他：坐到一半时从琴架"转移"到手里，起身到一半时放回琴架
    const isHolding = s > 0.3
    if (isHolding !== holding.current) {
      holding.current = isHolding
      onHoldingRef.current?.(isHolding)
    }
    const grow = clamp01((s - 0.2) / 0.3)
    const eased = grow * grow * (3 - 2 * grow)
    if (held.current) {
      held.current.visible = eased > 0.01
      held.current.scale.setScalar(Math.max(1e-4, eased * GUITAR_SCALE))
    }

    // 完全坐稳后才开始扫弦、冒音符
    const play = clamp01((s - 0.85) / 0.15)
    const isPlaying = play > 0.5 && sitTarget.current === 1
    if (isPlaying !== playingRef.current) {
      playingRef.current = isPlaying
      setPlaying(isPlaying)
    }

    if (root.current) {
      root.current.position.set(pos.current[0], 0, pos.current[1])
      root.current.rotation.y = facing.current
    }
    if (body.current) {
      const idle = Math.sin(t * 2.2) * 0.025 * (1 - blend)
      const bounce = Math.abs(swing) * 0.06 * blend
      body.current.position.y = (idle + bounce) * w - SIT_DROP * s
      body.current.rotation.z = Math.sin(t * 3) * 0.03 * play // 跟着节奏轻轻摇摆
    }

    const legSwing = swing * 0.7 * blend
    if (legL.current) {
      legL.current.rotation.x = legSwing * w + SIT_LEG_PITCH * s
      legL.current.rotation.y = -SIT_LEG_SPLAY * s
    }
    if (legR.current) {
      legR.current.rotation.x = -legSwing * w + SIT_LEG_PITCH * s
      legR.current.rotation.y = SIT_LEG_SPLAY * s
    }

    // armL 在角色右侧（x<0）负责扫弦；armR 在角色左侧（x>0）按琴颈
    const breathe = Math.sin(t * 2.2) * 0.04 * (1 - blend)
    const strum = Math.sin(t * 9) * play
    if (armL.current) {
      armL.current.rotation.x = -swing * 0.6 * blend * w + (-0.785 + strum * 0.22) * s
      armL.current.rotation.z = (0.12 + breathe) * w + (0.615 + strum * 0.05) * s
    }
    if (armR.current) {
      armR.current.rotation.x = swing * 0.6 * blend * w + (-1.29 + Math.sin(t * 1.6) * 0.06 * play) * s
      armR.current.rotation.z = (-0.12 - breathe) * w + 0.39 * s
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

        {/* 手持的吉他：横抱在身前，琴颈朝角色左侧斜上方 */}
        <group ref={held} position={[0, 0.62, 0.3]} rotation={[0, 0, -1.15]} visible={false}>
          <GuitarModel />
        </group>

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

      {/* 弹奏时飘出的音符 */}
      {playing && (
        <Html position={[0.35, 1.7, 0.5]} center zIndexRange={[10, 0]}>
          <div className="notes">
            <span>♪</span>
            <span>♫</span>
            <span>♪</span>
          </div>
        </Html>
      )}
    </group>
  )
}
