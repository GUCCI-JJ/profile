import { RoundedBox } from '@react-three/drei'
import type { ComponentProps } from 'react'
import { Mat, type MatKind } from './materials'

type BlockProps = Omit<ComponentProps<typeof RoundedBox>, 'args' | 'radius'> & {
  size: [number, number, number]
  color: string
  radius?: number
  /** 表面材质，默认乳胶漆般的哑光 */
  mat?: MatKind
}

/** 圆角方块：整个场景统一的"圆润卡通"积木。 */
export function Block({ size, color, radius = 0.08, mat = 'paint', ...rest }: BlockProps) {
  return (
    <RoundedBox args={size} radius={radius} smoothness={4} castShadow receiveShadow {...rest}>
      <Mat kind={mat} color={color} />
    </RoundedBox>
  )
}
