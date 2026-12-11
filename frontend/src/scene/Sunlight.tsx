import { Sparkles } from '@react-three/drei'
import { useMemo } from 'react'
import { AdditiveBlending, Object3D, Vector3 } from 'three'
import { WINDOW_CENTER, WINDOW_OPEN } from './window'

/**
 * 太阳在房间后方偏右的高处（只用来定光线方向，镜头看不到天空）。
 * 光线正好穿过窗洞中心，落在房间中部的地毯附近。
 */
const SUN_DIRECTION_FROM = new Vector3(5, 8, -16)

/**
 * 从窗外射进来的阳光：
 * 1. 一盏会投影的平行光——后墙挡住大部分光，只有窗洞透进来，窗框和十字窗格在地上投出光斑；
 * 2. 一束半透明的光柱，显出光线穿过空气的样子；
 * 3. 光柱里漂浮的微尘。
 */
export function Sunlight() {
  const { lightPos, quat, length, mid } = useMemo(() => {
    const win = new Vector3(...WINDOW_CENTER)
    const dir = win.clone().sub(SUN_DIRECTION_FROM).normalize() // 光线传播方向
    const len = win.y / -dir.y // 从窗口到地面的距离
    const o = new Object3D()
    o.lookAt(dir) // 物体在原点时，+z 指向 dir
    return {
      lightPos: dir.clone().multiplyScalar(-30), // 平行光朝原点照，位置只影响阴影相机
      quat: o.quaternion.clone(),
      length: len,
      mid: win.clone().addScaledVector(dir, len / 2),
    }
  }, [])

  const [w, h] = WINDOW_OPEN

  return (
    <>
      <directionalLight
        position={lightPos.toArray()}
        color="#ffd9a0"
        intensity={2.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={9}
        shadow-camera-bottom={-9}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-bias={-0.0003}
        shadow-radius={3}
      />

      <group position={mid} quaternion={quat}>
        {/* 由内到外三层，边缘更柔 */}
        {[
          { s: 1.0, o: 0.07 },
          { s: 0.85, o: 0.06 },
          { s: 0.7, o: 0.06 },
        ].map(({ s, o }) => (
          <mesh key={s} renderOrder={5}>
            <boxGeometry args={[w * s, h * s, length]} />
            <meshBasicMaterial
              color="#ffe4a8"
              transparent
              opacity={o}
              depthWrite={false}
              blending={AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
        ))}
        {/* 光柱里的微尘 */}
        <Sparkles
          count={28}
          scale={[w * 0.9, h * 0.9, length * 0.9]}
          size={3.2}
          speed={0.25}
          opacity={0.9}
          color="#fff2c4"
          noise={0.6}
        />
      </group>
    </>
  )
}
