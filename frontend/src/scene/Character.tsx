import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { Group } from 'three'

const SKIN = '#ffd9b8'
const HAIR = '#5a3b2e'
const SHIRT = '#6fb3e8'
const PANTS = '#4b5d8a'
const SHOE = '#fbf6f0'

type CharacterProps = {
  position?: [number, number, number]
  /** 绕 y 轴旋转（弧度），0 表示面朝 +z */
  rotationY?: number
  scale?: number
}

/**
 * 圆润卡通小人。目前只有待机动画（呼吸起伏），
 * 后续走路/到达物体的动画可以在这个组件里扩展。
 */
export function Character({ position = [0, 0, 0], rotationY = 0, scale = 1 }: CharacterProps) {
  const body = useRef<Group>(null)
  const armL = useRef<Group>(null)
  const armR = useRef<Group>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (body.current) body.current.position.y = Math.sin(t * 2.2) * 0.025
    if (armL.current) armL.current.rotation.z = 0.12 + Math.sin(t * 2.2) * 0.04
    if (armR.current) armR.current.rotation.z = -0.12 - Math.sin(t * 2.2) * 0.04
  })

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <group ref={body}>
        {/* 腿 + 鞋 */}
        {[-0.14, 0.14].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 0.32, 0]} castShadow>
              <capsuleGeometry args={[0.1, 0.28, 8, 16]} />
              <meshStandardMaterial color={PANTS} roughness={0.8} />
            </mesh>
            <mesh position={[0, 0.08, 0.05]} scale={[1, 0.65, 1.4]} castShadow>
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
        <group ref={armL} position={[-0.3, 0.98, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.26, 8, 14]} />
            <meshStandardMaterial color={SHIRT} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.42, 0]} castShadow>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshStandardMaterial color={SKIN} roughness={0.8} />
          </mesh>
        </group>
        <group ref={armR} position={[0.3, 0.98, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow>
            <capsuleGeometry args={[0.075, 0.26, 8, 14]} />
            <meshStandardMaterial color={SHIRT} roughness={0.8} />
          </mesh>
          <mesh position={[0, -0.42, 0]} castShadow>
            <sphereGeometry args={[0.08, 16, 16]} />
            <meshStandardMaterial color={SKIN} roughness={0.8} />
          </mesh>
        </group>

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
