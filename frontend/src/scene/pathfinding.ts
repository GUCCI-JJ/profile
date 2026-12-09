export type Vec2 = [number, number]

type Rect = { minX: number; maxX: number; minZ: number; maxZ: number }

/** 小人的碰撞半径：障碍物按这个值向外扩，路径中心点就不会擦到家具 */
const CHAR_RADIUS = 0.35
/** 可走区域（地板边界再向内收一点，避免贴墙） */
const MIN = -3.65
const MAX = 3.65
const CELL = 0.2
const N = Math.floor((MAX - MIN) / CELL) + 1

function inflated(minX: number, maxX: number, minZ: number, maxZ: number): Rect {
  return {
    minX: minX - CHAR_RADIUS,
    maxX: maxX + CHAR_RADIUS,
    minZ: minZ - CHAR_RADIUS,
    maxZ: maxZ + CHAR_RADIUS,
  }
}

/**
 * 家具在地面上的占地（世界坐标）。位置需与 Room.tsx 中的家具保持一致。
 * 地毯、挂画、窗户不挡路，所以不在列表里。
 */
const OBSTACLES: Rect[] = [
  inflated(-3.9, -3.2, 0.3, 2.1), // 书架
  inflated(-2.9, -0.3, -3.75, -2.45), // 书桌
  inflated(-2.0, -1.2, -2.3, -1.5), // 椅子
  inflated(2.7, 3.7, -3.7, -2.7), // 绿植
  inflated(2.8, 3.8, 1.25, 1.95), // 吉他和琴架
]

export function isWalkable(x: number, z: number): boolean {
  if (x < MIN || x > MAX || z < MIN || z > MAX) return false
  return !OBSTACLES.some((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ)
}

const cellWorld = (i: number) => MIN + i * CELL
const cellOf = (v: number) => Math.min(N - 1, Math.max(0, Math.round((v - MIN) / CELL)))
const idx = (i: number, j: number) => i * N + j

const blocked = new Uint8Array(N * N)
for (let i = 0; i < N; i++) {
  for (let j = 0; j < N; j++) {
    blocked[idx(i, j)] = isWalkable(cellWorld(i), cellWorld(j)) ? 0 : 1
  }
}

/** 离给定点最近的可走格子（起点或终点落在障碍里时兜底） */
function nearestFree(x: number, z: number): [number, number] {
  const ci = cellOf(x)
  const cj = cellOf(z)
  if (!blocked[idx(ci, cj)]) return [ci, cj]
  let best: [number, number] = [ci, cj]
  let bestD = Infinity
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      if (blocked[idx(i, j)]) continue
      const d = (i - ci) ** 2 + (j - cj) ** 2
      if (d < bestD) {
        bestD = d
        best = [i, j]
      }
    }
  }
  return best
}

/** 线段 a→b 是否穿过矩形内部（只擦边不算）。Liang–Barsky 裁剪。 */
function segmentCrossesRect(a: Vec2, b: Vec2, r: Rect): boolean {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  let t0 = 0
  let t1 = 1
  const clip = (p: number, q: number): boolean => {
    // p*t <= q 的约束
    if (Math.abs(p) < 1e-12) return q > 0 // 平行：必须严格在内侧
    const t = q / p
    if (p < 0) {
      if (t > t1) return false
      if (t > t0) t0 = t
    } else {
      if (t < t0) return false
      if (t < t1) t1 = t
    }
    return true
  }
  const ok =
    clip(-dx, a[0] - r.minX) &&
    clip(dx, r.maxX - a[0]) &&
    clip(-dz, a[1] - r.minZ) &&
    clip(dz, r.maxZ - a[1])
  return ok && t1 - t0 > 1e-9
}

function lineClear(a: Vec2, b: Vec2): boolean {
  // 地板边界是凸的，两端点在界内整条线段就在界内
  if (!isWalkableBounds(a) || !isWalkableBounds(b)) return false
  return !OBSTACLES.some((r) => segmentCrossesRect(a, b, r))
}

function isWalkableBounds(p: Vec2): boolean {
  return p[0] >= MIN && p[0] <= MAX && p[1] >= MIN && p[1] <= MAX
}

const NEIGHBORS: [number, number][] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
]

function astar(start: [number, number], goal: [number, number]): [number, number][] {
  const g = new Float32Array(N * N).fill(Infinity)
  const prev = new Int32Array(N * N).fill(-1)
  const closed = new Uint8Array(N * N)
  const startK = idx(start[0], start[1])
  const goalK = idx(goal[0], goal[1])
  const h = (k: number) => Math.hypot(Math.floor(k / N) - goal[0], (k % N) - goal[1])
  g[startK] = 0
  const open: number[] = [startK]

  while (open.length) {
    let bi = 0
    for (let q = 1; q < open.length; q++) {
      const a = open[q] as number
      const b = open[bi] as number
      if ((g[a] as number) + h(a) < (g[b] as number) + h(b)) bi = q
    }
    const cur = open.splice(bi, 1)[0] as number
    if (cur === goalK) break
    if (closed[cur]) continue
    closed[cur] = 1
    const ci = Math.floor(cur / N)
    const cj = cur % N
    for (const [di, dj] of NEIGHBORS) {
      const ni = ci + di
      const nj = cj + dj
      if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue
      const nk = idx(ni, nj)
      if (blocked[nk] || closed[nk]) continue
      // 斜着走时两侧都要通畅，防止从障碍角上"切过去"
      if (di !== 0 && dj !== 0 && (blocked[idx(ci + di, cj)] || blocked[idx(ci, cj + dj)])) continue
      const ng = (g[cur] as number) + (di !== 0 && dj !== 0 ? Math.SQRT2 : 1)
      if (ng < (g[nk] as number)) {
        g[nk] = ng
        prev[nk] = cur
        open.push(nk)
      }
    }
  }

  if (prev[goalK] === -1 && startK !== goalK) return []
  const path: [number, number][] = []
  for (let k = goalK; k !== -1; k = prev[k] as number) {
    path.push([Math.floor(k / N), k % N])
    if (k === startK) break
  }
  return path.reverse()
}

/**
 * 从 from 走到 to 的折线路径（不含起点，含终点），会绕开家具。
 * 找不到路径时返回空数组。
 */
export function findPath(from: Vec2, to: Vec2): Vec2[] {
  if (lineClear(from, to)) return [to]

  const s = nearestFree(from[0], from[1])
  const e = nearestFree(to[0], to[1])
  const cells = astar(s, e)
  if (!cells.length) return []

  const pts: Vec2[] = [from, ...cells.map(([i, j]): Vec2 => [cellWorld(i), cellWorld(j)]), to]

  // 拉直：每次从当前点跳到能直线看到的最远点
  const out: Vec2[] = []
  let i = 0
  while (i < pts.length - 1) {
    let j = pts.length - 1
    while (j > i + 1 && !lineClear(pts[i] as Vec2, pts[j] as Vec2)) j--
    out.push(pts[j] as Vec2)
    i = j
  }
  return out
}
