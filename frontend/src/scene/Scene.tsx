import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Character } from './Character'
import { Room } from './Room'

export function Scene() {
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

      <Room />
      <Character position={[0.6, 0, 1.4]} rotationY={Math.PI / 5} />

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
