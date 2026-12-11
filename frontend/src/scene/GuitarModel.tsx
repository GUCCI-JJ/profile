import { Block } from './Block'
import { Mat } from './materials'

const C = {
  body: '#e39a4f',
  top: '#f3c183',
  dark: '#3b2a22',
  neck: '#8a5532',
  peg: '#fbf6f0',
}

/**
 * 吉他本体（不含琴架）。原点在下琴箱中心，琴颈朝 +y，正面朝 +z。
 * 琴架上和小人手里用的是同一个模型，手持时由外层缩放。
 */
export function GuitarModel() {
  return (
    <group>
      {/* 琴身：下琴箱 + 腰 + 上琴箱 */}
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.42, 0.2, 40]} />
        <Mat kind="varnish" color={C.body} />
      </mesh>
      <Block size={[0.42, 0.4, 0.2]} mat="varnish" color={C.body} position={[0, 0.3, 0]} radius={0.06} />
      <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.2, 40]} />
        <Mat kind="varnish" color={C.body} />
      </mesh>

      {/* 面板：略浅，盖在琴身正面 */}
      <mesh position={[0, 0, 0.101]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.01, 40]} />
        <Mat kind="varnish" color={C.top} />
      </mesh>
      <mesh position={[0, 0.5, 0.101]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.01, 40]} />
        <Mat kind="varnish" color={C.top} />
      </mesh>
      <Block size={[0.36, 0.34, 0.01]} mat="varnish" color={C.top} position={[0, 0.3, 0.101]} radius={0.04} />

      {/* 音孔、琴桥 */}
      <mesh position={[0, 0.12, 0.108]}>
        <circleGeometry args={[0.11, 32]} />
        <Mat kind="paint" color={C.dark} />
      </mesh>
      <Block size={[0.26, 0.05, 0.03]} mat="wood" color={C.dark} position={[0, -0.2, 0.115]} radius={0.015} />

      {/* 琴颈、指板、琴头、旋钮 */}
      <Block size={[0.1, 0.95, 0.08]} mat="wood" color={C.neck} position={[0, 1.2, -0.01]} radius={0.03} />
      <Block size={[0.075, 0.9, 0.02]} mat="wood" color={C.dark} position={[0, 1.15, 0.04]} radius={0.01} />
      <Block size={[0.18, 0.3, 0.07]} mat="wood" color={C.neck} position={[0, 1.8, -0.01]} radius={0.04} />
      {[-0.115, 0.115].map((x) =>
        [1.74, 1.86].map((y) => (
          <mesh key={`${x}${y}`} position={[x, y, -0.01]} castShadow>
            <sphereGeometry args={[0.032, 12, 12]} />
            <Mat kind="metal" color={C.peg} />
          </mesh>
        )),
      )}
    </group>
  )
}
