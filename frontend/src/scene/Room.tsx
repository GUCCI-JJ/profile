import { Block } from './Block'
import { Mat } from './materials'
import { GuitarModel } from './GuitarModel'
import { Interactive } from './Interactive'
import { WINDOW_CENTER, WINDOW_OPEN } from './window'

/** 房间边长（x、z 方向）与墙高。地板中心在原点，墙在 x=-HALF 与 z=-HALF 两侧。 */
export const ROOM_SIZE = 8
export const WALL_HEIGHT = 4
const HALF = ROOM_SIZE / 2
const WALL_T = 0.3

const COLORS = {
  floor: '#e8c9a0',
  wall: '#fff1e8',
  wallSide: '#fde6da',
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
}

function Walls() {
  return (
    <group>
      {/* 地板 */}
      <Block
        size={[ROOM_SIZE + WALL_T, 0.3, ROOM_SIZE + WALL_T]}
        mat="floor" color={COLORS.floor}
        position={[-WALL_T / 2, -0.15, -WALL_T / 2]}
      />
      {/* 左侧墙（x = -HALF） */}
      <Block
        size={[WALL_T, WALL_HEIGHT, ROOM_SIZE + WALL_T]}
        color={COLORS.wallSide}
        position={[-HALF - WALL_T / 2, WALL_HEIGHT / 2, -WALL_T / 2]}
        radius={0.05}
      />
      {/* 后侧墙（z = -HALF）：在窗洞四周拼四块，窗洞是真的空洞，阳光才能照进来 */}
      {(() => {
        const [cx, cy] = WINDOW_CENTER
        const [ow, oh] = WINDOW_OPEN
        const x0 = cx - ow / 2
        const x1 = cx + ow / 2
        const y0 = cy - oh / 2
        const y1 = cy + oh / 2
        const z = -HALF - WALL_T / 2
        const left = x0 + HALF // 左侧墙块宽度（墙从 -HALF 到 HALF）
        const right = HALF - x1
        return (
          <>
            <Block size={[left, WALL_HEIGHT, WALL_T]} color={COLORS.wall} position={[-HALF + left / 2, WALL_HEIGHT / 2, z]} radius={0.05} />
            <Block size={[right, WALL_HEIGHT, WALL_T]} color={COLORS.wall} position={[HALF - right / 2, WALL_HEIGHT / 2, z]} radius={0.05} />
            <Block size={[ow, y0, WALL_T]} color={COLORS.wall} position={[cx, y0 / 2, z]} radius={0.05} />
            <Block size={[ow, WALL_HEIGHT - y1, WALL_T]} color={COLORS.wall} position={[cx, (y1 + WALL_HEIGHT) / 2, z]} radius={0.05} />
          </>
        )
      })()}
      {/* 踢脚线 */}
      <Block
        size={[0.1, 0.3, ROOM_SIZE]}
        mat="wood" color={COLORS.baseboard}
        position={[-HALF + 0.05, 0.15, 0]}
        radius={0.03}
      />
      <Block
        size={[ROOM_SIZE - 0.1, 0.3, 0.1]}
        mat="wood" color={COLORS.baseboard}
        position={[0.05, 0.15, -HALF + 0.05]}
        radius={0.03}
      />
    </group>
  )
}

function Window() {
  const [ow, oh] = WINDOW_OPEN
  const bar = 0.15 // 窗框宽度
  return (
    // 原点在窗洞中心，z 贴着后墙内表面
    <group position={WINDOW_CENTER}>
      {/* 窗框：四根条围着窗洞，投影时窗洞边缘会形成光斑的轮廓 */}
      <Block size={[ow + 2 * bar, bar, 0.14]} mat="plastic" color={COLORS.white} position={[0, oh / 2 + bar / 2, -0.04]} radius={0.04} />
      <Block size={[ow + 2 * bar, bar, 0.14]} mat="plastic" color={COLORS.white} position={[0, -oh / 2 - bar / 2, -0.04]} radius={0.04} />
      <Block size={[bar, oh, 0.14]} mat="plastic" color={COLORS.white} position={[-ow / 2 - bar / 2, 0, -0.04]} radius={0.04} />
      <Block size={[bar, oh, 0.14]} mat="plastic" color={COLORS.white} position={[ow / 2 + bar / 2, 0, -0.04]} radius={0.04} />
      {/* 窗格：十字，会在地上投出十字形的影子 */}
      <Block size={[0.07, oh, 0.08]} mat="plastic" color={COLORS.white} position={[0, 0, -0.04]} radius={0.02} />
      <Block size={[ow, 0.07, 0.08]} mat="plastic" color={COLORS.white} position={[0, 0, -0.04]} radius={0.02} />
      {/* 玻璃：几乎透明，不挡光（不投影） */}
      <mesh position={[0, 0, -0.04]}>
        <planeGeometry args={[ow, oh]} />
        <Mat kind="glass" color="#dff1ff" transparent opacity={0.12} depthWrite={false} />
      </mesh>
      {/* 窗台 */}
      <Block size={[ow + 0.5, 0.08, 0.3]} mat="wood" color={COLORS.wood} position={[0, -oh / 2 - bar - 0.02, 0.1]} radius={0.03} />
    </group>
  )
}

function Desk() {
  return (
    <group position={[-1.6, 0, -HALF + 0.9]}>
      {/* 桌面 */}
      <Block size={[2.6, 0.12, 1.3]} mat="wood" color={COLORS.wood} position={[0, 1.1, 0]} />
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
          mat="wood" color={COLORS.woodDark}
          position={[x, 0.525, z]}
          radius={0.04}
        />
      ))}
      {/* 显示器 */}
      <Block size={[1.1, 0.7, 0.07]} mat="plastic" color={COLORS.white} position={[0, 1.78, -0.25]} />
      <mesh position={[0, 1.78, -0.21]}>
        <planeGeometry args={[1.0, 0.6]} />
        <Mat kind="glass" color={COLORS.screen} emissive="#6f8cc9" emissiveIntensity={0.4} />
      </mesh>
      <Block size={[0.12, 0.3, 0.1]} mat="plastic" color={COLORS.white} position={[0, 1.31, -0.25]} />
      <Block size={[0.5, 0.05, 0.3]} mat="plastic" color={COLORS.white} position={[0, 1.18, -0.25]} />
      {/* 键盘 */}
      <Block size={[0.8, 0.05, 0.28]} mat="plastic" color={COLORS.white} position={[0, 1.19, 0.42]} radius={0.02} />
      {/* 鼠标 */}
      <Block size={[0.1, 0.04, 0.16]} mat="plastic" color={COLORS.white} position={[0.6, 1.18, 0.42]} radius={0.02} />
      {/* 马克杯 */}
      <mesh position={[0.95, 1.27, 0.15]} castShadow>
        <cylinderGeometry args={[0.1, 0.1, 0.22, 20]} />
        <Mat kind="ceramic" color="#8fc7ef" />
      </mesh>
    </group>
  )
}

function Chair() {
  return (
    <group position={[-1.6, 0, -HALF + 2.0]} rotation={[0, Math.PI, 0]}>
      <Block size={[0.8, 0.14, 0.8]} mat="fabric" color={COLORS.rugTrim} position={[0, 0.7, 0]} radius={0.06} />
      <Block size={[0.8, 0.8, 0.14]} mat="fabric" color={COLORS.rugTrim} position={[0, 1.15, -0.33]} radius={0.06} />
      {[
        [-0.3, -0.3],
        [0.3, -0.3],
        [-0.3, 0.3],
        [0.3, 0.3],
      ].map(([x, z]) => (
        <Block
          key={`${x}${z}`}
          size={[0.1, 0.65, 0.1]}
          mat="wood" color={COLORS.woodDark}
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
      <Block size={[0.08, 2.8, 0.7]} mat="wood" color={COLORS.wood} position={[-0.86, 1.4, 0]} radius={0.03} />
      <Block size={[0.08, 2.8, 0.7]} mat="wood" color={COLORS.wood} position={[0.86, 1.4, 0]} radius={0.03} />
      <Block size={[1.8, 0.08, 0.7]} mat="wood" color={COLORS.wood} position={[0, 2.76, 0]} radius={0.03} />
      <Block size={[1.8, 0.08, 0.7]} mat="wood" color={COLORS.wood} position={[0, 0.04, 0]} radius={0.03} />
      <Block size={[1.8, 2.8, 0.06]} mat="wood" color={COLORS.woodDark} position={[0, 1.4, -0.32]} radius={0.02} />
      {/* 中间隔板 */}
      {[0.7, 1.4, 2.1].map((y) => (
        <Block
          key={y}
          size={[1.64, 0.06, 0.62]}
          mat="wood" color={COLORS.woodDark}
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
              mat="paper" color={books[(i + row * 2) % books.length] as string}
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
        <Mat kind="fabric" color={COLORS.rugTrim} />
      </mesh>
      <mesh position={[0, 0.045, 0]} receiveShadow>
        <cylinderGeometry args={[1.7, 1.7, 0.04, 48]} />
        <Mat kind="fabric" color={COLORS.rug} />
      </mesh>
    </group>
  )
}

function Plant() {
  return (
    <group position={[HALF - 0.8, 0, -HALF + 0.8]}>
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.38, 0.28, 0.7, 24]} />
        <Mat kind="terracotta" color={COLORS.pot} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <sphereGeometry args={[0.5, 24, 24]} />
        <Mat kind="leaf" color={COLORS.leaf} />
      </mesh>
      <mesh position={[0.28, 1.45, 0.1]} castShadow>
        <sphereGeometry args={[0.34, 24, 24]} />
        <Mat kind="leaf" color={COLORS.leafDark} />
      </mesh>
      <mesh position={[-0.25, 1.4, -0.1]} castShadow>
        <sphereGeometry args={[0.3, 24, 24]} />
        <Mat kind="leaf" color={COLORS.leaf} />
      </mesh>
    </group>
  )
}

/** 琴架；onStand 为 false 时吉他被小人拿走了，只剩空琴架。 */
function Guitar({ onStand }: { onStand: boolean }) {
  return (
    <group position={[HALF - 0.7, 0, 1.6]}>
      <Block size={[0.8, 0.06, 0.5]} mat="wood" color={COLORS.woodDark} position={[0, 0.03, -0.05]} radius={0.03} />
      <Block size={[0.07, 0.62, 0.07]} mat="wood" color={COLORS.woodDark} position={[0, 0.34, -0.12]} radius={0.03} />
      <Block size={[0.55, 0.06, 0.1]} mat="wood" color={COLORS.woodDark} position={[0, 0.62, -0.06]} radius={0.03} />
      <Block size={[0.06, 0.2, 0.1]} mat="wood" color={COLORS.woodDark} position={[-0.28, 0.7, -0.06]} radius={0.03} />
      <Block size={[0.06, 0.2, 0.1]} mat="wood" color={COLORS.woodDark} position={[0.28, 0.7, -0.06]} radius={0.03} />
      {onStand && (
        <group position={[0, 1.02, 0]} rotation={[-0.08, 0, 0]}>
          <GuitarModel />
        </group>
      )}
    </group>
  )
}

/** 墙灯：暖黄灯罩 + 一盏暖色点光，照亮附近的墙面和家具。rotationY 让灯朝向房间内侧。 */
function Sconce({ position, rotationY }: { position: [number, number, number]; rotationY: number }) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <Block size={[0.1, 0.34, 0.05]} mat="plastic" color={COLORS.white} position={[0, 0, 0.025]} radius={0.02} />
      <mesh position={[0, 0, 0.2]}>
        <sphereGeometry args={[0.15, 24, 24]} />
        <Mat kind="glass" color="#ffe2a8" emissive="#ffc766" emissiveIntensity={1.1} />
      </mesh>
      <pointLight position={[0, 0, 0.45]} color="#ffc98a" intensity={2.6} distance={6}  decay={2} />
    </group>
  )
}

function WallFrames() {
  return (
    <group>
      {/* 后墙上的画框 */}
      <group position={[-3.2, 2.6, -HALF + 0.02]}>
        <Block size={[0.9, 1.1, 0.08]} mat="wood" color={COLORS.woodDark} />
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[0.7, 0.9]} />
          <Mat kind="paper" color="#9bd6a8" />
        </mesh>
      </group>
      {/* 左墙上的画框 */}
      <group position={[-HALF + 0.02, 2.5, -1.2]} rotation={[0, Math.PI / 2, 0]}>
        <Block size={[1.2, 0.9, 0.08]} mat="wood" color={COLORS.woodDark} />
        <mesh position={[0, 0, 0.05]}>
          <planeGeometry args={[1.0, 0.7]} />
          <Mat kind="paper" color="#8fc7ef" />
        </mesh>
      </group>
    </group>
  )
}

export function Room({ guitarOnStand = true }: { guitarOnStand?: boolean }) {
  return (
    <group>
      <Walls />
      <WallFrames />
      {/* 后墙靠书桌一侧、左墙靠前一侧各一盏墙灯 */}
      <Sconce position={[-0.2, 2.7, -HALF]} rotationY={0} />
      <Sconce position={[-HALF, 2.7, 2.9]} rotationY={Math.PI / 2} />
      <Rug />
      <Chair />

      {/* 可交互物体：pivot 取物体底部中心，labelY 是提示气泡的高度 */}
      <Interactive id="window" pivot={WINDOW_CENTER} labelY={1.4}>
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
        <Guitar onStand={guitarOnStand} />
      </Interactive>
    </group>
  )
}
