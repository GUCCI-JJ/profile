/** 到达物体后的姿势：guitar 取下吉他坐在地上弹奏；desk 坐到椅子上用电脑；book 取书翻看；bend 俯身查看 */
export type PoseName = 'guitar' | 'desk' | 'book' | 'bend'

export type InteractableId = 'bookshelf' | 'desk' | 'window' | 'plant' | 'guitar'

export type Interactable = {
  id: InteractableId
  /** 悬浮提示的标题 */
  title: string
  /** 悬浮提示的一句话说明：告诉访客点开后会看到什么（内容是占位，按需修改） */
  hint: string
  /** 小人走到的站位 [x, z] */
  stand: [number, number]
  /** 到达后小人面向的点 [x, z] */
  lookAt: [number, number]
  /** 到达后的姿势；不填表示站着 */
  pose?: PoseName
}

export const INTERACTABLES: Record<InteractableId, Interactable> = {
  bookshelf: {
    id: 'bookshelf',
    title: '书架',
    hint: '我读过的书与学习笔记',
    stand: [-2.8, 1.2],
    lookAt: [-3.55, 1.2],
    pose: 'book',
  },
  desk: {
    id: 'desk',
    title: '书桌',
    hint: '我做过的项目',
    stand: [-0.75, -1.9],
    lookAt: [-1.6, -3.2],
    pose: 'desk',
  },
  window: {
    id: 'window',
    title: '窗户',
    hint: '联系我',
    stand: [1.6, -3.0],
    lookAt: [2, -4],
  },
  plant: {
    id: 'plant',
    title: '绿植',
    hint: '关于我',
    stand: [2.3, -2.3],
    lookAt: [3.2, -3.2],
    pose: 'bend',
  },
  guitar: {
    id: 'guitar',
    title: '吉他',
    hint: '兴趣爱好',
    stand: [1.9, 1.7],
    lookAt: [3.3, 1.6],
    pose: 'guitar',
  },
}

/** 站位 → 面朝角度（绕 y 轴，0 表示面朝 +z） */
export function facingFrom(stand: [number, number], lookAt: [number, number]): number {
  return Math.atan2(lookAt[0] - stand[0], lookAt[1] - stand[1])
}
