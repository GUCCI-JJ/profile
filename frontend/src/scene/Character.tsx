import { Html } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import type { Group } from 'three'
import { BookModel } from './BookModel'
import { GuitarModel } from './GuitarModel'
import type { PoseName } from './interactables'
import { findPath, type Vec2 } from './pathfinding'

const SKIN = '#ffd9b8'
const HAIR = '#5a3b2e'
const SHIRT = '#6fb3e8'
const PANTS = '#4b5d8a'
const SHOE = '#fbf6f0'

const WALK_SPEED = 2.4 // 单位/秒
const TURN_RATE = 12 // 转向的平滑系数，越大转得越快
const HIP_Y = 0.52 // 腿的转轴（髋）高度；上半身前倾也绕这个高度转
const POSE_RATE = 5 // 进入/退出姿势的平滑系数
const GUITAR_SCALE = 0.55 // 手持吉他相对琴架上的缩放

type PoseConfig = {
  /** 姿势就位后的朝向；不填则保持到达时面向物体的朝向 */
  facing?: number
  /** 就位时相对站位的位移（世界坐标），比如从椅子旁边滑进椅子里 */
  offset: Vec2
  /** 身体整体高度变化：坐地为负，坐椅子为正 */
  drop: number
}

const POSES: Record<PoseName, PoseConfig> = {
  guitar: { facing: Math.PI / 4, offset: [0, 0], drop: -0.36 }, // 坐在地上，面朝镜头
  desk: { facing: Math.PI, offset: [-0.85, -0.1], drop: 0.38 }, // 坐进椅子，面朝书桌（-z）
  book: { offset: [0, 0], drop: 0 },
  bend: { offset: [0, 0], drop: 0 },
}
const POSE_NAMES = Object.keys(POSES) as PoseName[]

export type WalkCommand = {
  /** 目标物体 id，到达时原样回传 */
  id: string
  /** 站位 [x, z] */
  dest: Vec2
  /** 到达后的面朝角度（绕 y 轴，0 表示面朝 +z） */
  facing: number
  /** 到达后的姿势；不填表示站着 */
  pose?: PoseName
  /** 每次点击递增，用来区分"再次点击同一个物体" */
  seq: number
}

type CharacterProps = {
  /** 初始站位 [x, z] */
  start?: Vec2
  startFacing?: number
  command: WalkCommand | null
  /** 走到站位、转好身并进入姿势后触发（之后接 modal） */
  onArrive?: (id: string) => void
  /** 吉他是否在小人手里；用来让琴架上的吉他消失/回来 */
  onHoldingGuitarChange?: (holding: boolean) => void
}

type Effect = 'guitar' | 'bend' | null
const EFFECT_GLYPHS: Record<Exclude<Effect, null>, string[]> = {
  guitar: ['♪', '♫', '♪'],
  bend: ['✿', '❀', '✿'],
}

/** 把角度差折到 [-π, π] */
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (v: number) => {
  const c = clamp01(v)
  return c * c * (3 - 2 * c)
}

/**
 * 圆润卡通小人：待机呼吸；收到 command 后沿避障路径走到站位，到达后转身面向物体，
 * 并按物体的 pose 进入专属姿势（弹吉他 / 坐着用电脑 / 取书翻看 / 俯身查看）。
 * 再收到新指令时会先退出当前姿势（吉他放回琴架、起身）再走。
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
  const upper = useRef<Group>(null)
  const head = useRef<Group>(null)
  const armL = useRef<Group>(null)
  const armR = useRef<Group>(null)
  const legL = useRef<Group>(null)
  const legR = useRef<Group>(null)
  const heldGuitar = useRef<Group>(null)
  const heldBook = useRef<Group>(null)
  const bookPage = useRef<Group>(null)

  const pos = useRef<Vec2>([...start])
  const facing = useRef(startFacing)
  const path = useRef<Vec2[]>([])
  const pending = useRef<{ id: string; facing: number; pose?: PoseName } | null>(null)
  const walkBlend = useRef(0)
  const phase = useRef(0)

  const poseTarget = useRef<PoseName | null>(null)
  const poseTime = useRef(0) // 进入当前姿势后经过的秒数，用来编排"取书"这类有先后的动作
  const blends = useRef<Record<PoseName, number>>({ guitar: 0, desk: 0, book: 0, bend: 0 })
  const holdingGuitar = useRef(false)
  const effectRef = useRef<Effect>(null)
  const [effect, setEffect] = useState<Effect>(null)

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
    // 已经在这个物体前保持着同一个姿势：不动，直接算到达
    if (command.pose && poseTarget.current === command.pose && near) {
      onArriveRef.current?.(command.id)
      return
    }
    poseTarget.current = null // 先退出当前姿势，退干净了才会开始走
    path.current = findPath(pos.current, command.dest)
    pending.current = { id: command.id, facing: command.facing, pose: command.pose }
  }, [command])

  useFrame(({ clock }, rawDt) => {
    const dt = Math.min(rawDt, 0.05)
    const t = clock.getElapsedTime()
    const target = poseTarget.current
    const B = blends.current

    // 各姿势的混合权重：目标姿势趋近 1，其余趋近 0
    let total = 0
    for (const k of POSE_NAMES) {
      B[k] += ((target === k ? 1 : 0) - B[k]) * (1 - Math.exp(-POSE_RATE * dt))
      total += B[k]
    }
    const w = Math.max(0, 1 - total) // 站立姿态的权重
    const standing = target === null && total < 0.02
    if (target) poseTime.current += dt
    const poseT = poseTime.current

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
        // 2. 路径走完后转身面向物体，转好才算到达，随后进入姿势
        const diff = wrapAngle(pending.current.facing - facing.current)
        facing.current += diff * (1 - Math.exp(-TURN_RATE * dt))
        if (Math.abs(diff) < 0.05) {
          const { id, pose } = pending.current
          pending.current = null
          if (pose) {
            poseTarget.current = pose
            poseTime.current = 0
          }
          onArriveRef.current?.(id)
        }
      }
    } else if (target) {
      // 3. 姿势有固定朝向的（坐地面朝镜头、坐椅子面朝书桌），边就位边转过去
      const f = POSES[target].facing
      if (f !== undefined) {
        const diff = wrapAngle(f - facing.current)
        facing.current += diff * (1 - Math.exp(-TURN_RATE * 0.6 * dt))
      }
    }

    const walking = standing && path.current.length > 0

    // 走路与待机之间平滑过渡
    walkBlend.current += ((walking ? 1 : 0) - walkBlend.current) * (1 - Math.exp(-10 * dt))
    const blend = walkBlend.current
    phase.current += dt * 9 * blend
    const swing = Math.sin(phase.current)

    // 站立值 + 各姿势值按权重混合
    const mix = (stand: number, g: number, d: number, b: number, n: number) =>
      stand * w + g * B.guitar + d * B.desk + b * B.book + n * B.bend

    // —— 吉他：坐到一半时从琴架"转移"到手里，起身到一半时放回琴架 ——
    const isHolding = B.guitar > 0.3
    if (isHolding !== holdingGuitar.current) {
      holdingGuitar.current = isHolding
      onHoldingRef.current?.(isHolding)
    }
    const gGrow = smooth((B.guitar - 0.2) / 0.3)
    if (heldGuitar.current) {
      heldGuitar.current.visible = gGrow > 0.01
      heldGuitar.current.scale.setScalar(Math.max(1e-4, gGrow * GUITAR_SCALE))
    }
    const playG = target === 'guitar' ? clamp01((B.guitar - 0.85) / 0.15) : 0
    const strum = Math.sin(t * 9) * playG

    // —— 书桌：双手交替敲键盘 ——
    const typeK = target === 'desk' ? clamp01((B.desk - 0.8) / 0.2) : 0
    const tapL = Math.sin(t * 13) * 0.05 * typeK
    const tapR = Math.sin(t * 13 + 2.3) * 0.05 * typeK

    // —— 书架：抬手取书(0~0.6s) → 停顿 → 把书拉回胸前(0.75~1.5s) → 低头翻页 ——
    // r 表示手伸向书架的程度：0 在胸前，1 伸到书架
    const r =
      poseT < 0.6 ? smooth(poseT / 0.6) : poseT < 0.75 ? 1 : 1 - smooth((poseT - 0.75) / 0.75)
    const bookEnter = target === 'book' ? clamp01((poseT - 0.7) / 0.1) : 1
    const bookShow = clamp01((B.book - 0.2) / 0.3) * bookEnter
    if (heldBook.current) {
      heldBook.current.visible = bookShow > 0.01
      heldBook.current.scale.setScalar(Math.max(1e-4, bookShow))
      // 书从"手伸出去的位置"被带回胸前
      heldBook.current.position.set(-0.2 * r, 0.34 + 0.28 * r, 0.42 + 0.08 * r)
    }
    if (bookPage.current) {
      const u = (poseT - 1.6) % 3.2
      const flip = target === 'book' && poseT > 1.6 && u < 0.6 ? smooth(u / 0.6) : 0
      bookPage.current.rotation.y = -0.15 - flip * (Math.PI - 0.3)
    }

    // —— 特效：弹奏时飘音符、凑近看盆景时飘小花 ——
    const eff: Effect =
      target === 'guitar' && playG > 0.5 ? 'guitar' : target === 'bend' && B.bend > 0.85 ? 'bend' : null
    if (eff !== effectRef.current) {
      effectRef.current = eff
      setEffect(eff)
    }

    // —— 应用到模型 ——
    let ox = 0
    let oz = 0
    let drop = 0
    for (const k of POSE_NAMES) {
      ox += B[k] * POSES[k].offset[0]
      oz += B[k] * POSES[k].offset[1]
      drop += B[k] * POSES[k].drop
    }
    if (root.current) {
      root.current.position.set(pos.current[0] + ox, 0, pos.current[1] + oz)
      root.current.rotation.y = facing.current
    }
    if (body.current) {
      const idle = Math.sin(t * 2.2) * 0.025 * (1 - blend)
      const bounce = Math.abs(swing) * 0.06 * blend
      body.current.position.y = (idle + bounce) * w + drop
      body.current.rotation.z = Math.sin(t * 3) * 0.03 * playG // 弹琴时跟着节奏轻轻摇摆
    }
    if (upper.current) {
      upper.current.rotation.x = mix(0, 0, 0.28, 0.1, 0.62) // 上半身绕髋前倾
    }
    if (head.current) {
      const bob = Math.sin(t * 2.5) * 0.08 * clamp01((B.bend - 0.8) / 0.2)
      head.current.rotation.x = mix(0, 0, -0.12, 0.35, -0.15) + bob
    }

    const legSwing = swing * 0.7 * blend
    if (legL.current) {
      legL.current.rotation.x = mix(legSwing, -1.3, -1.35, 0, 0)
      legL.current.rotation.y = mix(0, -0.4, -0.12, 0, 0)
    }
    if (legR.current) {
      legR.current.rotation.x = mix(-legSwing, -1.3, -1.35, 0, 0)
      legR.current.rotation.y = mix(0, 0.4, 0.12, 0, 0)
    }

    // armL 在角色右侧（x<0），armR 在角色左侧（x>0）；rotation.x 为负是向前抬
    const breathe = Math.sin(t * 2.2) * 0.04 * (1 - blend)
    if (armL.current) {
      armL.current.rotation.x = mix(
        -swing * 0.6 * blend,
        -0.785 + strum * 0.22,
        -1.63 + tapL,
        -1.2 * (1 - r) - 1.9 * r,
        -0.9,
      )
      armL.current.rotation.z = mix(0.12 + breathe, 0.615 + strum * 0.05, 0.3, 0.35 * (1 - r) + 0.1 * r, 0.15)
    }
    if (armR.current) {
      armR.current.rotation.x = mix(
        swing * 0.6 * blend,
        -1.29 + Math.sin(t * 1.6) * 0.06 * playG,
        -1.63 + tapR,
        -1.2,
        0.2,
      )
      armR.current.rotation.z = mix(-0.12 - breathe, 0.39, -0.3, -0.35, -0.1)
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

        {/* 上半身：躯干、手臂、头、手里的东西，整体绕髋前倾 */}
        <group ref={upper} position={[0, HIP_Y, 0]}>
          <mesh position={[0, 0.26, 0]} castShadow>
            <capsuleGeometry args={[0.24, 0.3, 8, 20]} />
            <meshStandardMaterial color={SHIRT} roughness={0.8} />
          </mesh>

          {/* 手持的吉他：横抱在身前，琴颈朝角色左侧斜上方 */}
          <group ref={heldGuitar} position={[0, 0.1, 0.3]} rotation={[0, 0, -1.15]} visible={false}>
            <GuitarModel />
          </group>

          {/* 手持的书：页面朝向脸，上缘微微后仰 */}
          <group ref={heldBook} position={[0, 0.34, 0.42]} rotation={[0.5, Math.PI, 0]} visible={false}>
            <BookModel pageRef={bookPage} />
          </group>

          {/* 手臂：以肩膀为轴摆动 */}
          {(
            [
              [-0.3, armL],
              [0.3, armR],
            ] as const
          ).map(([x, ref]) => (
            <group key={x} ref={ref} position={[x, 0.46, 0]}>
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
          <group ref={head} position={[0, 0.86, 0]}>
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

      {/* 弹琴时飘出的音符 / 看盆景时飘出的小花 */}
      {effect && (
        <Html
          position={effect === 'guitar' ? [0.35, 1.7, 0.5] : [0.2, 1.7, 0.75]}
          center
          zIndexRange={[10, 0]}
        >
          <div className={`notes ${effect}`}>
            {EFFECT_GLYPHS[effect].map((g, i) => (
              <span key={i}>{g}</span>
            ))}
          </div>
        </Html>
      )}
    </group>
  )
}
