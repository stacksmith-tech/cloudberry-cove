import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { ISLANDS } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import { AvatarRig } from './AvatarRig';
import { IslandWorld } from './IslandWorld';

function ConstrainedOrbitControls() {
  const controlsRef = useRef<OrbitControlsImpl>(null);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    // Gently clamp pan target so the player never loses the island on mobile touch pan
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -2.6, 2.6);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.3, 1.15);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -2.6, 2.6);
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0, 0.45, -0.25]}
      enableDamping
      dampingFactor={0.075}
      rotateSpeed={0.65}
      panSpeed={0.55}
      zoomSpeed={0.65}
      minDistance={5.4}
      maxDistance={12.5}
      minPolarAngle={Math.PI * 0.2}
      maxPolarAngle={Math.PI * 0.43}
      enablePan
    />
  );
}

export function IslandCanvas() {
  const activeIslandId = useGameStore((s) => s.activeIslandId);
  const partnerMode = useGameStore((s) => s.partnerMode);

  const island = useMemo(
    () => ISLANDS.find((i) => i.id === activeIslandId) ?? ISLANDS[0],
    [activeIslandId]
  );

  return (
    <div
      className="canvas-touch-lock fixed inset-0 h-[100dvh] w-full"
      style={{
        background: `linear-gradient(180deg, ${island.palette.skyTop} 0%, ${island.palette.skyBottom} 68%)`,
      }}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0.35, 6.2, 10.6], fov: 40, near: 0.1, far: 70 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
      >
        <fog attach="fog" args={[island.palette.fog, 14, 34]} />

        {/* Soft pastel hemisphere + warm sun & sky fill lighting */}
        <hemisphereLight args={['#FFF8FC', '#C8E9D1', 1.3]} />
        <directionalLight position={[6, 10, 7]} intensity={1.15} color="#FFF3E4" />
        <directionalLight position={[-6, 5, -6]} intensity={0.48} color="#D4ECFF" />

        <IslandWorld />
        <AvatarRig />
        {partnerMode && <AvatarRig isPartnerBuddy buddyPosition={[0.75, 0, -0.55]} />}

        <ConstrainedOrbitControls />
      </Canvas>
    </div>
  );
}
