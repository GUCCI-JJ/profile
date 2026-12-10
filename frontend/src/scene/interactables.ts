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
  /** 到达后的姿势；不填表示站着。'sit' 表示取下吉他坐到地上弹奏 */
  pose?: 'sit'
}

export const INTERACTABLES: Record<InteractableId, Interactable> = {
  bookshelf: {
    id: 'bookshelf',
    title: '书架',
    hint: '我读过的书与学习笔记',
    stand: [-2.4, 1.2],
    lookAt: [-3.55, 1.2],
  },
  desk: {
    id: 'desk',
    title: '书桌',
    hint: '我做过的项目',
    stand: [0.3, -2.5],
    lookAt: [-1.6, -3.2],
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
    stand: [2.0, -2.0],
    lookAt: [3.2, -3.2],
  },
  guitar: {
    id: 'guitar',
    title: '吉他',
    hint: '兴趣爱好',
    stand: [1.9, 1.7],
    lookAt: [3.3, 1.6],
    pose: 'sit',
  },
}

/** 站位 → 面朝角度（绕 y 轴，0 表示面朝 +z） */
export function facingFrom(stand: [number, number], lookAt: [number, number]): number {
  return Math.atan2(lookAt[0] - stand[0], lookAt[1] - stand[1])
}
