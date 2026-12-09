import { createContext } from 'react'
import type { InteractableId } from './interactables'

export type InteractionApi = {
  hoveredId: InteractableId | null
  hover: (id: InteractableId) => void
  /** 只在当前悬浮的仍是 id 时才清除，避免从 A 移到 B 时被 A 的 out 事件误清 */
  unhover: (id: InteractableId) => void
  select: (id: InteractableId) => void
}

export const InteractionContext = createContext<InteractionApi>({
  hoveredId: null,
  hover: () => {},
  unhover: () => {},
  select: () => {},
})
