import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import { Character, type WalkCommand } from './Character'
import { facingFrom, INTERACTABLES, type InteractableId } from './interactables'
import { InteractionContext, type InteractionApi } from './interaction'
import { Room } from './Room'

type SceneProps = {
  /** 小人走到物体站位并转好身后触发，后续在这里打开 modal */
  onArrive?: (id: InteractableId) => void
}

export function Scene({ onArrive }: SceneProps) {
  const [hoveredId, setHoveredId] = useState<InteractableId | null>(null)
  const [command, setCommand] = useState<WalkCommand | null>(null)
  const [guitarHeld, setGuitarHeld] = useState(false)
  const seq = useRef(0)

  const api = useMemo<InteractionApi>(
    () => ({
      hoveredId,
      hover: (id) => setHoveredId(id),
      unhover: (id) => setHoveredId((cur) => (cur === id ? null : cur)),
      select: (id) => {
        const def = INTERACTABLES[id]
        // 点击后收起气泡：吉他被取走时会丢失鼠标移出事件，气泡可能卡住
        setHoveredId(null)
        seq.current += 1
        setCommand({
          id,
          dest: def.stand,
          facing: facingFrom(def.stand, def.lookAt),
          pose: def.pose,
          seq: seq.current,
        })
      },
    }),
    [hoveredId],
  )

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      camera={{ position: [9, 8, 9], fov: 32, near: 0.1, far: 100 }}
    >
      <color attach="background" args={['#dff0fb']} />

      <hemisphereLight args={['#ffffff', '#f3d9c0', 1.5]} />
      <directionalLight
        position={[6, 10, 5]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0004}
      />

      <InteractionContext.Provider value={api}>
        <Room guitarOnStand={!guitarHeld} />
      </InteractionContext.Provider>
      <Character
        command={command}
        onArrive={(id) => onArrive?.(id as InteractableId)}
        onHoldingGuitarChange={setGuitarHeld}
      />

      <OrbitControls
        target={[0, 1.6, 0]}
        enablePan={false}
        minDistance={9}
        maxDistance={22}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 2.3}
        minAzimuthAngle={Math.PI / 12}
        maxAzimuthAngle={Math.PI / 2 - Math.PI / 12}
      />
    </Canvas>
  )
}
