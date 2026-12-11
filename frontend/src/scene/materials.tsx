import type { ThreeElements } from '@react-three/fiber'

/**
 * 按真实材质区分粗糙度、清漆、绒面光泽，让同一束光打在木头、布、陶瓷、玻璃上效果不同。
 * 颜色仍由调用方给出，这里只管"表面质感"。
 */
const PRESETS = {
  /** 乳胶漆墙面：几乎不反光 */
  paint: { roughness: 0.92 },
  /** 清漆木：有一层淡淡的高光 */
  wood: { roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.35 },
  /** 木地板：比家具更亮的一层漆面，能映出灯光 */
  floor: { roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.22 },
  /** 塑料 / 烤漆外壳 */
  plastic: { roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.15 },
  /** 陶瓷、釉面：光滑，高光尖 */
  ceramic: { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 },
  /** 织物：完全哑光，边缘有一圈绒面光泽 */
  fabric: { roughness: 1, sheen: 1, sheenRoughness: 0.5, sheenColor: '#ffe6dc' },
  /** 衣服：比沙发布料更薄，绒感弱一些 */
  cloth: { roughness: 0.95, sheen: 0.5, sheenRoughness: 0.6, sheenColor: '#ffffff' },
  /** 纸张 */
  paper: { roughness: 0.8 },
  /** 素烧陶土 */
  terracotta: { roughness: 0.95 },
  /** 叶片：略带蜡质 */
  leaf: { roughness: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.6 },
  /** 玻璃 / 屏幕：很光滑 */
  glass: { roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.02 },
  /** 吉他的亮光清漆 */
  varnish: { roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.08 },
  /** 金属小件（旋钮） */
  metal: { roughness: 0.3, metalness: 0.7 },
  skin: { roughness: 0.65, sheen: 0.3, sheenRoughness: 0.7, sheenColor: '#ffd0c0' },
  hair: { roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.4 },
  shoe: { roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 },
} as const

export type MatKind = keyof typeof PRESETS

type MatProps = { kind?: MatKind } & ThreeElements['meshPhysicalMaterial']

export function Mat({ kind = 'paint', ...rest }: MatProps) {
  return <meshPhysicalMaterial {...PRESETS[kind]} {...rest} />
}
