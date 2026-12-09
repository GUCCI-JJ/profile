import { Block } from './Block'
import { Interactive } from './Interactive'

/** 房间边长（x、z 方向）与墙高。地板中心在原点，墙在 x=-HALF 与 z=-HALF 两侧。 */
export const ROOM_SIZE = 8
export const WALL_HEIGHT = 4
const HALF = ROOM_SIZE / 2
const WALL_T = 0.3

const COLORS = {
  floor: '#e8c9a0',
  wall: '#fff3e6',
  wallSide: '#fbe9d8',
  baseboard: '#d9b99a',
  wood: '#c98f5b',
  woodDark: '#a8703f',
  rug: '#f2a6a0',
  rugTrim: '#e98782',
  screen: '#4a5a7a',
  white: '#fbf6f0',
  pot: '#d97b5a',
  leaf: '#7cc68a',
  leafDark: '#5fb072',
  guitar: '#e39a4f',
  guitarTop: '#f3c183',
  hole: '#3b2a22',
  neck: '#8a5532',
}

function Walls() {
  return (
    <group>
      {/* 地板 */}
      <Block
        size={[ROOM_SIZE + WALL_T, 0.3, ROOM_SIZE + WALL_T]}
        color={COLORS.floor}
        position={[-WALL_T / 2, -0.15, -WALL_T / 2]}
      />
      {/* 左侧墙（x = -HALF） */}
      <Block
        size={[WALL_T, WALL_HEIGHT, ROOM_SIZE + WALL_T]}
        color={COLORS.wallSide}
        position={[-HALF - WALL_T / 2, WALL_HEIGHT / 2, -WALL_T / 2]}
        radius={0.05}
      />
      {/* 后侧墙（z = -HALF） */}
      <Block
        size={[ROOM_SIZE, WALL_HEIGHT, WALL_T]}
        color={COLORS.wall}
        position={[0, WALL_HEIGHT / 2, -HALF - WALL_T / 2]}
        radius={0.05}
      />
      {/* 踢脚线 */}
      <Block
        size={[0.1, 0.3, ROOM_SIZE]}
        color={COLORS.baseboard}
        position={[-HALF + 0.05, 0.15, 0]}
        radius={0.03}
      />
      <Block
        size={[ROOM_SIZE - 0.1, 0.3, 0.1]}
        color={COLORS.baseboard}
        position={[0.05, 0.15, -HALF + 0.05]}
        radius={0.03}
      />
    </group>
  )
}

function Window() {
  return (
    <group position={[2, 2.4, -HALF + 0.02]}>
      <Block size={[2.2, 1.8, 0.12]} color={COLORS.white} radius={0.06} />
      <mesh position={[0, 0, 0.07]}>
        <planeGeometry args={[1.9, 1.5]} />
        <meshStandardMaterial color="#bfe6ff" emissive="#9ad4ff" emissiveIntensity={0.55} />
      </mesh>
      {/* 窗格 */}
      <Block size={[0.07, 1.5, 0.08]} color={COLORS.white} position={[0, 0, 0.1]} radius={0.02} />
      <Block size={[1.9, 0.07, 0.08]} color={COLORS.white} position={[0, 0, 0.1]} radius={0.02} />
    </group>
  )
}

function Desk() {
  return (
    <group position={[-1.6, 0, -HALF + 0.9]}>
      {/* 桌面 */}
      <Block size={[2.6, 0.12, 1.3]} color={COLORS.wood} position={[0, 1.1, 0]} />
      {/* 桌腿 */}
      {[
        [-1.2, -0.55],
        [1.2, -0.55],
        [-1.2, 0.55],
        [1.2, 0.55],
      ].map(([x, z]) => (
        <Block
          key={`${x}${z}`}
          size={[0.14, 1.05, 0.14]}
          color={COLORS.woodDark}
          position={[x, 0.525, z]}
          radius={0.04}
        />
      ))}
      {/* 显示器 */}
      <Block size={[1.1, 0.7, 0.07]} color={COLORS.white} position={[0, 1.78, -0.25]} />
      <mesh position={[0, 1.78, -0.21]}>
        <planeGeometry args={[1.0, 0.6]} />
        <meshStandardMaterial color={COLORS.screen} emissive="#6f8cc9" emissiveIntensity={0.4} />
      </mesh>
      <Block size={[0.12, 0.3, 0.1]} color={COLORS.white} position={[0, 1.31, -0.25]} />
      <Block size={[0.5, 0.05, 0.3]} color={COLORS.white} position={[0, 1.18, -0.25]} />
      {/* 键盘 */}
      <Block size={[0.8, 0.05, 0.28]} color={COLORS.white} position={[0, 1.19, 0.2]} />
      {/* 马克杯 */}
      <mesh position={[0.95, 1.27, 0.15]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.22, 20]} />
        <meshStandardMaterial color="#8fc7ef" roughness={0.7} />
      </mesh>
    </group>
  )
}

function Chair() {
  return (
    <group position={[-1.6, 0, -HALF + 2.1]} rotation={[0, Math.PI, 0]}>
      <Block size={[0.8, 0.14, 0.8]} color={COLORS.rugTrim} position={[0, 0.7, 0]} radius={0.06} />
      <Block size={[0.8, 0.8, 0.14]} color={COLORS.rugTrim} position={[0, 1.15, -0.33]} radius={0.06} />
      {[
        [-0.3, -0.3],
        [0.3, -0.3],
        [-0.3, 0.3],
        [0.3, 0.3],
      ].map(([x, z]) => (
        <Block
          key={`${x}${z}`}
          size={[0.1, 0.65, 0.1]}
          color={COLORS.woodDark}
          position={[x, 0.325, z]}
          radius={0.03}
        />
      ))}
    </group>
  )
}

function Bookshelf() {
  const books = ['#f2a6a0', '#8fc7ef', '#ffd98a', '#9bd6a8', '#c7a6e8']
  const levels = [0.04, 0.73, 1.43, 2.13] // 每层隔板上表面的高度
  return (
    <group position={[-HALF + 0.45, 0, 1.2]} rotation={[0, Math.PI / 2, 0]}>
      {/* 柜体：左右侧板、顶/底板、背板 */}
      <Block size={[0.08, 2.8, 0.7]} color={COLORS.wood} position={[-0.86, 1.4, 0]} radius={0.03} />
      <Block size={[0.08, 2.8, 0.7]} color={COLORS.wood} position={[0.86, 1.4, 0]} radius={0.03} />
      <Block size={[1.8, 0.08, 0.7]} color={COLORS.wood} position={[0, 2.76, 0]} radius={0.03} />
      <Block size={[1.8, 0.08, 0.7]} color={COLORS.wood} position={[0, 0.04, 0]} radius={0.03} />
      <Block size={[1.8, 2.8, 0.06]} color={COLORS.woodDark} position={[0, 1.4, -0.32]} radius={0.02} />
      {/* 中间隔板 */}
      {[0.7, 1.4, 2.1].map((y) => (
        <Block
          key={y}
          size={[1.64, 0.06, 0.62]}
          color={COLORS.woodDark}
          position={[0, y, 0.0]}
          radius={0.02}
        />
      ))}
      {/* 每层的书 */}
      {levels.map((base, row) =>
        books.map((_, i) => {
          const h = 0.45 + ((i + row) % 3) * 0.08
          return (
            <Block
              key={`${row}-${i}`}
              size={[0.18, h, 0.4]}
              color={books[(i + row * 2) % books.length] as string}
              position={[-0.6 + i * 0.28, base + h / 2 + 0.03, 0]}
              radius={0.03}
            />
          )
        }),
      )}
    </group>
  )
}

function Rug() {
  return (
    <group position={[0.3, 0, 0.9]}>
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[2.0, 2.0, 0.04, 48]} />
        <meshStandardMaterial color={COLORS.rugTrim} roughness={1} />
      </mesh>
      <mesh position={[0, 0.045, 0]} receiveShadow>
        <cylinderGeometry args={[1.7, 1.7, 0.04, 48]} />
        <meshStandardMaterial color={COLORS.rug} roughness={1} />
      </mesh>
    </group>
  )
}

function Plant() {
  return (
    <group position={[HALF - 0.8, 0, -HALF + 0.8]}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.28, 0.7, 24]} />
        <meshStandardMaterial color={COLORS.pot} roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <sphereGeometry args={[0.5, 24, 24]} />
        <meshStandardMaterial color={COLORS.leaf} roughness={0.9} />
      </mesh>
      <mesh position={[0.28, 1.45, 0.1]} castShadow>
        <sphereGeometry args={[0.34, 24, 24]} />
        <meshStandardMaterial color={COLORS.leafDark} roughness={0.9} />
      </mesh>
      <mesh position={[-0.25, 1.4, -0.1]} castShadow>
        <sphereGeometry args={[0.3, 24, 24]} />
        <meshStandardMaterial color={COLORS.leaf} roughness={0.9} />
      </mesh>
    </group>
  )
}

/** 立在琴架上的吉他，正面朝 +z（朝向镜头一侧）。 */
function Guitar() {
  return (
    <group position={[HALF - 0.7, 0, 1.6]}>
      {/* 琴架：底座 + 立柱 + 托臂 */}
      <Block size={[0.8, 0.06, 0.5]} color={COLORS.woodDark} position={[0, 0.03, -0.05]} radius={0.03} />
      <Block size={[0.07, 0.62, 0.07]} color={COLORS.woodDark} position={[0, 0.34, -0.12]} radius={0.03} />
      <Block size={[0.55, 0.06, 0.1]} color={COLORS.woodDark} position={[0, 0.62, -0.06]} radius={0.03} />
      <Block size={[0.06, 0.2, 0.1]} color={COLORS.woodDark} position={[-0.28, 0.7, -0.06]} radius={0.03} />
      <Block size={[0.06, 0.2, 0.1]} color={COLORS.woodDark} position={[0.28, 0.7, -0.06]} radius={0.03} />

      {/* 琴身：下琴箱 + 腰 + 上琴箱，略向后仰 */}
      <group position={[0, 1.02, 0]} rotation={[-0.08, 0, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.42, 0.2, 40]} />
          <meshStandardMaterial color={COLORS.guitar} roughness={0.7} />
        </mesh>
        <Block size={[0.42, 0.4, 0.2]} color={COLORS.guitar} position={[0, 0.3, 0]} radius={0.06} />
        <mesh position={[0, 0.5, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.3, 0.3, 0.2, 40]} />
          <meshStandardMaterial color={COLORS.guitar} roughness={0.7} />
        </mesh>
        {/* 面板：略浅，盖在琴身正面 */}
        <mesh position={[0, 0, 0.101]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.36, 0.36, 0.01, 40]} />
          <meshStandardMaterial color={COLORS.guitarTop} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0.5, 0.101]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.24, 0.24, 0.01, 40]} />
          <meshStandardMaterial color={COLORS.guitarTop} roughness={0.7} />
        </mesh>
        <Block size={[0.36, 0.34, 0.01]} color={COLORS.guitarTop} position={[0, 0.3, 0.101]} radius={0.04} />
        {/* 音孔 */}
        <mesh position={[0, 0.12, 0.108]}>
          <circleGeometry args={[0.11, 32]} />
          <meshStandardMaterial color={COLORS.hole} roughness={0.9} />
        </mesh>
        {/* 琴桥 */}
        <Block size={[0.26, 0.05, 0.03]} color={COLORS.hole} position={[0, -0.2, 0.115]} radius={0.015} />

        {/* 琴颈、指板、琴头 */}
        <Block size={[0.1, 0.95, 0.08]} color={COLORS.neck} position={[0, 1.2, -0.01]} radius={0.03} />
        <Block size={[0.075, 0.9, 0.02]} color={COLORS.hole} position={[0, 1.15, 0.04]} radius={0.01} />
        <Block size={[0.18, 0.3, 0.07]} color={COLORS.neck} position={[0, 1.8, -0.01]} radius={0.04} />
        {[-0.115, 0.115].map((x) =>
          [1.74, 1.86].map((y) => (
            <mesh key={`${x}${y}`} position={[x, y, -0.01]} castShadow>
              <sphereGeometry args={[0.032, 12, 12]} />
              <meshStandardMaterial color={COLORS.white} roughness={0.5} />
            </mesh>
          )),
        )}
      </group>
    </group>
  )
}

function WallFrames() {
  return (
    <group>
      {/* 后墙上的画框 */}
      <group position={[-3.2, 2.6, -HALF + 0.02]}>
        <Block size={[0.9, 1.1, 0.08]} color={COLORS.woodDark} />
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[0.7, 0.9]} />
          <meshStandardMaterial color="#9bd6a8" />
        </mesh>
      </group>
      {/* 左墙上的画框 */}
      <group position={[-HALF + 0.02, 2.5, -1.2]} rotation={[0, Math.PI / 2, 0]}>
        <Block size={[1.2, 0.9, 0.08]} color={COLORS.woodDark} />
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[1.0, 0.7]} />
          <meshStandardMaterial color="#8fc7ef" />
        </mesh>
      </group>
    </group>
  )
}

export function Room() {
  return (
    <group>
      <Walls />
      <WallFrames />
      <Rug />
      <Chair />

      {/* 可交互物体：pivot 取物体底部中心，labelY 是提示气泡的高度 */}
      <Interactive id="window" pivot={[2, 2.4, -HALF + 0.02]} labelY={1.3}>
        <Window />
      </Interactive>
      <Interactive id="desk" pivot={[-1.6, 0, -HALF + 0.9]} labelY={2.5}>
        <Desk />
      </Interactive>
      <Interactive id="bookshelf" pivot={[-HALF + 0.45, 0, 1.2]} labelY={3.3}>
        <Bookshelf />
      </Interactive>
      <Interactive id="plant" pivot={[HALF - 0.8, 0, -HALF + 0.8]} labelY={2.2}>
        <Plant />
      </Interactive>
      <Interactive id="guitar" pivot={[HALF - 0.7, 0, 1.6]} labelY={3.3}>
        <Guitar />
      </Interactive>
    </group>
  )
}
