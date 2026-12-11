import type { RefObject } from 'react'
import type { Group } from 'three'
import { Block } from './Block'

const COVER = '#7fbf8f'
const PAGE = '#fff8ea'

/**
 * 摊开的小书。原点在书脊中心，页面朝 +z；两边微微翘起成 V 形。
 * pageRef 指向"正在翻的那一页"，绕书脊（y 轴）旋转即可翻页。
 */
export function BookModel({ pageRef }: { pageRef?: RefObject<Group | null> }) {
  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 0.1, 0, 0]} rotation={[0, -side * 0.15, 0]}>
          <Block size={[0.2, 0.27, 0.02]} mat="plastic" color={COVER} position={[0, 0, -0.015]} radius={0.01} />
          <Block size={[0.18, 0.25, 0.015]} mat="paper" color={PAGE} position={[0, 0, 0.005]} radius={0.005} />
        </group>
      ))}
      {/* 正在翻的页：以书脊为轴 */}
      <group ref={pageRef} rotation={[0, -0.15, 0]}>
        <Block size={[0.17, 0.24, 0.006]} mat="paper" color={PAGE} position={[0.09, 0, 0.025]} radius={0.003} />
      </group>
    </group>
  )
}
