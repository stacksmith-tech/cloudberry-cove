import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { ISLANDS } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';
import { AvatarRig } from './AvatarRig';
import { CottageInterior } from './CottageInterior';
import { IslandWorld } from './IslandWorld';

function IslandOrbitControls() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  useEffect(() => {
    camera.position.set(0.35, 6.7, 11.6);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.set(0, 0.45, -0.25);
      controls.update();
    }
  }, [camera]);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    // Gently clamp pan target so the player can explore the wider island without losing it
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -3.9, 3.9);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.3, 1.15);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -3.9, 3.9);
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
      maxDistance={15.8}
      minPolarAngle={Math.PI * 0.2}
      maxPolarAngle={Math.PI * 0.43}
      enablePan
    />
  );
}

function CottageOrbitControls({ decorateMode }: { decorateMode: boolean }) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();

  useEffect(() => {
    // Frame the entire cutaway dollhouse cleanly on 390x844 mobile portrait
    // Normal mode: centered between TopHud and bottom card; Decorate mode: lifted above CottageDecorSheet
    if (decorateMode) {
      camera.position.set(7.7, 6.2, 12.3);
    } else {
      camera.position.set(7.4, 7.85, 11.8);
    }
    const controls = controlsRef.current;
    if (controls) {
      controls.target.set(0.05, decorateMode ? -1.4 : 0.25, 0.05);
      controls.update();
    }
  }, [camera, decorateMode]);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.target.x = THREE.MathUtils.clamp(controls.target.x, -1.6, 1.6);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, -2.2, 1.4);
    controls.target.z = THREE.MathUtils.clamp(controls.target.z, -1.6, 1.6);
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0.05, 0.25, 0.05]}
      enableDamping
      dampingFactor={0.075}
      rotateSpeed={0.6}
      panSpeed={0.5}
      zoomSpeed={0.65}
      minDistance={5.2}
      maxDistance={19.5}
      minPolarAngle={Math.PI * 0.2}
      maxPolarAngle={Math.PI * 0.42}
      minAzimuthAngle={0.08}
      maxAzimuthAngle={Math.PI * 0.46}
      enablePan
    />
  );
}

export function IslandCanvas() {
  const activeIslandId = useGameStore((s) => s.activeIslandId);
  const partnerMode = useGameStore((s) => s.partnerMode);
  const sceneLocation = useGameStore((s) => s.sceneLocation);
  const cottageState = useGameStore((s) => s.cottageState);
  const decorateMode = useGameStore((s) => s.decorateMode);

  const island = useMemo(
    () => ISLANDS.find((i) => i.id === activeIslandId) ?? ISLANDS[0],
    [activeIslandId]
  );

  const isCottage = sceneLocation === 'cottage';

  return (
    <div
      className="canvas-touch-lock fixed inset-0 h-[100dvh] w-full"
      style={{
        backgroundColor: isCottage ? '#FFF1F5' : island.palette.skyTop,
        background: isCottage
          ? 'linear-gradient(180deg, #FFF7FA 0%, #FFF1F5 58%, #FDE8EF 100%)'
          : `linear-gradient(180deg, ${island.palette.skyTop} 0%, ${island.palette.skyBottom} 68%)`,
      }}
    >
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0.35, 6.7, 11.6], fov: 40, near: 0.1, far: 85 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        }}
      >
        {isCottage ? (
          <>
            {/* Warm cozy interior pastel lighting */}
            <hemisphereLight
              args={['#FFF8FC', '#F0D7C8', cottageState.lampOn ? 1.25 : 0.85]}
            />
            <directionalLight
              position={[5, 8.5, 6]}
              intensity={cottageState.lampOn ? 1.05 : 0.72}
              color="#FFF2E2"
            />
            <directionalLight position={[-4, 5, 5]} intensity={0.42} color="#E6EEFF" />

            {/* Subtle warm lamp glow near the lamp slot when lampOn is true */}
            {cottageState.lampOn && (
              <pointLight
                position={[1.78, 1.38, -1.58]}
                color="#FFD79A"
                intensity={2.4}
                distance={6.5}
                decay={1.6}
              />
            )}

            <CottageInterior />
            <AvatarRig key="cottage-avatar" />
            {partnerMode && (
              <AvatarRig key="cottage-buddy" isPartnerBuddy buddyPosition={[0.95, 0, 1.05]} />
            )}

            <CottageOrbitControls decorateMode={decorateMode} />
          </>
        ) : (
          <>
            <fog attach="fog" args={[island.palette.fog, 18, 44]} />

            {/* Soft pastel hemisphere + warm sun & sky fill lighting */}
            <hemisphereLight args={['#FFF8FC', '#C8E9D1', 1.3]} />
            <directionalLight position={[6, 10, 7]} intensity={1.15} color="#FFF3E4" />
            <directionalLight position={[-6, 5, -6]} intensity={0.48} color="#D4ECFF" />

            <IslandWorld />
            <AvatarRig key="island-avatar" />
            {partnerMode && (
              <AvatarRig key="island-buddy" isPartnerBuddy buddyPosition={[0.75, 0, -0.55]} />
            )}

            <IslandOrbitControls />
          </>
        )}
      </Canvas>
    </div>
  );
}
