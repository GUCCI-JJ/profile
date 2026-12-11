import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useMemo, useRef, useState } from 'react'
import { NoToneMapping } from 'three'
import { Character, type WalkCommand } from './Character'
import { facingFrom, INTERACTABLES, type InteractableId } from './interactables'
import { InteractionContext, type InteractionApi } from './interaction'
import { Outdoors } from './Outdoors'
import { Room } from './Room'
import { Sunlight } from './Sunlight'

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
      gl={{ toneMapping: NoToneMapping }}
      camera={{ position: [12.5, 11, 12.5], fov: 32, near: 0.1, far: 200 }}
    >
      {/* 环境反射：用几块"灯箱"拼出一个看不见的摄影棚，不需要联网下载 HDR */}
      <Environment resolution={256} environmentIntensity={0.7}>
        <Lightformer form="rect" intensity={2.4} color="#fff1dd" position={[4, 7, 5]} scale={[10, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.2} color="#cfe6ff" position={[-7, 3, -3]} scale={[6, 6, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.4} color="#ffd7b0" position={[0, 1, 8]} scale={[8, 3, 1]} target={[0, 0, 0]} />
      </Environment>

      {/* 暖色柔光：天光偏奶白、地面反光偏粉，整体不压暗 */}
      <hemisphereLight args={['#fff4e6', '#f6d3c8', 0.85]} />
      {/* 主光：暖白，从镜头一侧斜上方打入，阴影软一点 */}
      <directionalLight
        position={[6, 10, 5]}
        color="#fff0dc"
        intensity={1.45}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-bias={-0.0004}
        shadow-radius={6}
      />
      {/* 窗边的冷色补光，和墙灯的暖光形成冷暖对比 */}
      <pointLight position={[2, 2.4, -3.2]} color="#cfe6ff" intensity={1.6} distance={7} decay={2} />

      <Sunlight />
      <Outdoors />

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
        minDistance={10}
        maxDistance={30}
        minPolarAngle={Math.PI / 5}
        maxPolarAngle={Math.PI / 2.3}
        minAzimuthAngle={Math.PI / 12}
        maxAzimuthAngle={Math.PI / 2 - Math.PI / 12}
      />
    </Canvas>
  )
}
