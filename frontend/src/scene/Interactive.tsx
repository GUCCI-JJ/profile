import { Html, useCursor } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useContext, useRef, type ReactNode } from 'react'
import type { Group } from 'three'
import { INTERACTABLES, type InteractableId } from './interactables'
import { InteractionContext } from './interaction'

type InteractiveProps = {
  id: InteractableId
  /** 缩放的支点（世界坐标），通常取物体底部中心；提示气泡也以它为基准 */
  pivot: [number, number, number]
  /** 提示气泡相对支点的高度 */
  labelY: number
  children: ReactNode
}

/** 给一个物体加上：悬浮放大、手型光标、提示气泡、点击选中。 */
export function Interactive({ id, pivot, labelY, children }: InteractiveProps) {
  const { hoveredId, hover, unhover, select } = useContext(InteractionContext)
  const hovered = hoveredId === id
  const scaleRef = useRef<Group>(null)
  const def = INTERACTABLES[id]

  useCursor(hovered)

  useFrame((_, dt) => {
    const g = scaleRef.current
    if (!g) return
    const target = hovered ? 1.04 : 1
    g.scale.setScalar(g.scale.x + (target - g.scale.x) * (1 - Math.exp(-12 * dt)))
  })

  return (
    <group
      position={pivot}
      onPointerOver={(e) => {
        e.stopPropagation()
        hover(id)
      }}
      onPointerOut={() => unhover(id)}
      onClick={(e) => {
        // 拖拽旋转相机后松手也会触发 click，位移过大时忽略
        if (e.delta > 5) return
        e.stopPropagation()
        select(id)
      }}
    >
      <group ref={scaleRef}>
        <group position={[-pivot[0], -pivot[1], -pivot[2]]}>{children}</group>
      </group>
      {hovered && (
        <Html position={[0, labelY, 0]} center zIndexRange={[20, 0]}>
          <div className="tooltip">
            <strong>{def.title}</strong>
            <span>{def.hint}</span>
          </div>
        </Html>
      )}
    </group>
  )
}
