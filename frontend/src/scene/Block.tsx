import { RoundedBox } from '@react-three/drei'
import type { ComponentProps } from 'react'

type BlockProps = Omit<ComponentProps<typeof RoundedBox>, 'args' | 'radius'> & {
  size: [number, number, number]
  color: string
  radius?: number
}

/** 圆角方块：整个场景统一的"圆润卡通"积木。 */
export function Block({ size, color, radius = 0.08, ...rest }: BlockProps) {
  return (
    <RoundedBox args={size} radius={radius} smoothness={4} castShadow receiveShadow {...rest}>
      <meshStandardMaterial color={color} roughness={0.85} />
    </RoundedBox>
  )
}
