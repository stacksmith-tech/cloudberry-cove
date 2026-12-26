import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import type { IslandId, IslandPalette } from '../types/game';
import { playCozyChime } from '../utils/sound';

export interface IslandHillDef {
  position: [number, number, number];
  scale: [number, number, number];
  colorKey: 'hill' | 'grass';
  segments: [number, number];
}

export const ISLAND_HILLS: readonly IslandHillDef[] = [
  // Back-left hill
  { position: [-4.2, -0.05, -3.55], scale: [2.6, 1.05, 2.2], colorKey: 'hill', segments: [20, 14] },
  // Back-right hill
  { position: [2.15, -0.08, -4.0], scale: [2.8, 1.15, 2.3], colorKey: 'hill', segments: [20, 14] },
  // Far-right hill
  { position: [4.95, -0.1, -1.65], scale: [1.95, 0.78, 2.0], colorKey: 'grass', segments: [18, 12] },
  // Far-left hill
  { position: [-5.05, -0.12, 0.75], scale: [1.75, 0.68, 1.9], colorKey: 'hill', segments: [18, 12] },
];

/**
 * Exact surface height of the grassy plateau (y=0.01) or the highest hill
 * ellipsoid covering (x, z), so trees and ground props sit flush without
 * floating or clipping.
 */
export function getIslandSurfaceY(x: number, z: number): number {
  let y = 0.01;
  for (const h of ISLAND_HILLS) {
    const dx = (x - h.position[0]) / h.scale[0];
    const dz = (z - h.position[2]) / h.scale[2];
    const u = dx * dx + dz * dz;
    if (u < 1) {
      const hy = h.position[1] + h.scale[1] * Math.sqrt(1 - u);
      if (hy > y) y = hy;
    }
  }
  return y;
}

const MUSHROOM_CLUSTERS: { x: number; z: number; capColor: string; rot: number }[] = [
  { x: -3.82, z: -1.48, capColor: '#FF8DA8', rot: 0.4 },
  { x: 0.62, z: -2.62, capColor: '#C9A8FF', rot: -0.6 },
  { x: 3.65, z: -1.18, capColor: '#FFA984', rot: 1.1 },
  { x: -4.12, z: 2.18, capColor: '#FF8DA8', rot: 2.2 },
];

const BERRY_BUSH_SPOTS: { x: number; z: number; scale: number; rot: number }[] = [
  { x: -4.22, z: 2.58, scale: 1.0, rot: 0.3 },
  { x: 2.72, z: -2.28, scale: 0.95, rot: 1.4 },
  { x: 4.82, z: 1.55, scale: 0.92, rot: -0.8 },
  { x: -4.45, z: -0.42, scale: 0.88, rot: 2.1 },
];

const CLOVER_SPOTS: { x: number; z: number; scale: number; rot: number }[] = [
  { x: -2.18, z: -0.45, scale: 1.0, rot: 0.2 },
  { x: -3.38, z: 1.85, scale: 0.92, rot: 1.1 },
  { x: 2.18, z: 1.25, scale: 0.95, rot: 2.3 },
  { x: 2.35, z: 2.92, scale: 1.05, rot: -0.7 },
  { x: 4.15, z: 0.55, scale: 0.9, rot: 0.9 },
  { x: -0.85, z: -3.15, scale: 0.95, rot: 1.8 },
  { x: 0.95, z: 3.65, scale: 0.88, rot: -1.2 },
];

const STARFISH_SPOTS: { pos: [number, number, number]; color: string; rot: number; scale: number }[] = [
  { pos: [-4.15, -0.16, 5.42], color: '#FF9FB6', rot: 0.4, scale: 1.0 },
  { pos: [-0.65, -0.16, 6.8], color: '#FFBE96', rot: 1.2, scale: 0.92 },
  { pos: [4.35, -0.16, 5.26], color: '#FFE394', rot: -0.6, scale: 0.96 },
  { pos: [6.52, -0.16, 1.88], color: '#D8B8FF', rot: 0.9, scale: 0.88 },
];

const SEASHELL_SPOTS: { pos: [number, number, number]; color: string; rot: number; scale: number }[] = [
  { pos: [-2.45, -0.16, 6.38], color: '#FFF6EC', rot: 0.7, scale: 1.0 },
  { pos: [1.32, -0.16, 6.7], color: '#FFDCEB', rot: -0.5, scale: 0.95 },
  { pos: [5.68, -0.16, 3.75], color: '#DCEEFF', rot: 1.8, scale: 0.92 },
  { pos: [-5.82, -0.16, 3.52], color: '#EDE0FF', rot: 2.4, scale: 0.96 },
];

const BEACH_PEBBLE_CLUSTERS: { pos: [number, number, number]; rot: number }[] = [
  { pos: [-3.35, -0.16, 5.95], rot: 0.3 },
  { pos: [0.42, -0.16, 6.82], rot: 1.4 },
  { pos: [5.05, -0.16, 4.55], rot: -0.8 },
  { pos: [-5.05, -0.16, 4.55], rot: 2.1 },
];

const CLOUDBERRY_EXTRA_SPOTS: { x: number; z: number; scale: number; rot: number }[] = [
  { x: 4.55, z: 2.88, scale: 1.04, rot: 0.5 },
  { x: 3.35, z: -2.55, scale: 0.96, rot: 1.6 },
  { x: -3.55, z: -2.25, scale: 0.92, rot: -0.4 },
  { x: 2.95, z: 3.35, scale: 0.94, rot: 2.2 },
];

const CRYSTAL_CLUSTER_SPOTS: { x: number; z: number; primary: string; emissive: string; rot: number; scale: number }[] = [
  { x: 4.55, z: 2.88, primary: '#96EEFF', emissive: '#58D9FF', rot: 0.4, scale: 1.05 },
  { x: 3.35, z: -2.55, primary: '#D0A6FF', emissive: '#A56EFF', rot: 1.7, scale: 1.0 },
  { x: -3.55, z: -2.25, primary: '#D4B0FF', emissive: '#AA78FF', rot: -0.5, scale: 0.95 },
  { x: 2.95, z: 3.35, primary: '#9AEFFF', emissive: '#64DEFF', rot: 2.1, scale: 0.92 },
];

const BAMBOO_CLUSTER_SPOTS: { x: number; z: number; rot: number; scale: number; phase: number }[] = [
  { x: 4.62, z: 2.55, rot: 0.3, scale: 1.05, phase: 0.4 },
  { x: 3.92, z: -2.55, rot: 1.4, scale: 1.0, phase: 1.7 },
  { x: 2.98, z: 3.32, rot: -0.6, scale: 0.92, phase: 2.8 },
  { x: 2.55, z: -3.05, rot: 2.2, scale: 1.08, phase: 4.0 },
];

export function IslandLandmarks({
  islandId,
  palette,
}: {
  islandId: IslandId;
  palette: IslandPalette;
}) {
  return (
    <group>
      {/* Sparkling Lily-Pad Pond & Curved Wooden Mini-Footbridge */}
      <LilyPadPond islandId={islandId} palette={palette} />

      {/* Cozy Meadow Picnic Nook */}
      <PicnicNook />

      {/* White Picket Garden Fence beside Cottage Left Yard */}
      <PicketGardenFence />

      {/* Spotted Pastel Mushrooms */}
      {MUSHROOM_CLUSTERS.map((m, idx) => (
        <MushroomCluster
          key={idx}
          position={[m.x, getIslandSurfaceY(m.x, m.z) - 0.02, m.z]}
          capColor={m.capColor}
          rotationY={m.rot}
        />
      ))}

      {/* Berry Bushes */}
      {BERRY_BUSH_SPOTS.map((b, idx) => (
        <BerryBush
          key={idx}
          position={[b.x, getIslandSurfaceY(b.x, b.z) - 0.03, b.z]}
          scale={b.scale}
          rotationY={b.rot}
          leafColor={palette.grass}
          berryColor={palette.flowerColors[idx % 3]}
        />
      ))}

      {/* Clover Tufts */}
      {CLOVER_SPOTS.map((c, idx) => (
        <CloverTuft
          key={idx}
          position={[c.x, getIslandSurfaceY(c.x, c.z) + 0.008, c.z]}
          scale={c.scale}
          rotationY={c.rot}
        />
      ))}

      {/* Sandy Beach Shelf Props: Starfish, Spiral Seashells & Pebbles */}
      {STARFISH_SPOTS.map((s, idx) => (
        <PastelStarfish
          key={idx}
          position={s.pos}
          color={s.color}
          rotationY={s.rot}
          scale={s.scale}
        />
      ))}
      {SEASHELL_SPOTS.map((sh, idx) => (
        <SpiralSeashell
          key={idx}
          position={sh.pos}
          color={sh.color}
          rotationY={sh.rot}
          scale={sh.scale}
        />
      ))}
      {BEACH_PEBBLE_CLUSTERS.map((p, idx) => (
        <BeachPebbleCluster key={idx} position={p.pos} rotationY={p.rot} />
      ))}

      {/* Wooden Pier Signpost & Bobbing Pastel Harbor Buoy */}
      <PierSignpost />
      <HarborBuoy />

      {/* Island-Specific Landscape Flavor */}
      {islandId === 'cloudberry-cove' && (
        <group>
          {CLOUDBERRY_EXTRA_SPOTS.map((b, idx) => (
            <CloudberryBush
              key={idx}
              position={[b.x, getIslandSurfaceY(b.x, b.z) - 0.03, b.z]}
              scale={b.scale}
              rotationY={b.rot}
            />
          ))}
        </group>
      )}

      {islandId === 'starlight-lagoon' && (
        <group>
          {CRYSTAL_CLUSTER_SPOTS.map((cr, idx) => (
            <StarlightCrystalCluster
              key={idx}
              position={[cr.x, getIslandSurfaceY(cr.x, cr.z) - 0.03, cr.z]}
              color={cr.primary}
              emissive={cr.emissive}
              rotationY={cr.rot}
              scale={cr.scale}
            />
          ))}
        </group>
      )}

      {islandId === 'matcha-meadow' && (
        <group>
          {BAMBOO_CLUSTER_SPOTS.map((bm, idx) => (
            <BambooCluster
              key={idx}
              position={[bm.x, getIslandSurfaceY(bm.x, bm.z) - 0.03, bm.z]}
              rotationY={bm.rot}
              scale={bm.scale}
              phase={bm.phase}
            />
          ))}
        </group>
      )}
    </group>
  );
}

function LilyPadPond({ islandId, palette }: { islandId: IslandId; palette: IslandPalette }) {
  const rippleRef = useRef<THREE.Mesh>(null);
  const padsRef = useRef<THREE.Group>(null);
  const downPosRef = useRef<{ x: number; y: number } | null>(null);
  const sitAtSpot = useGameStore((s) => s.sitAtSpot);
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const handlePondPointerDown = (e: ThreeEvent<PointerEvent>) => {
    downPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePondTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (
      downPosRef.current &&
      Math.hypot(e.clientX - downPosRef.current.x, e.clientY - downPosRef.current.y) > 10
    ) {
      return;
    }
    playCozyChime(soundEnabled);
    sitAtSpot('bridge');
  };

  const pondWaterColor =
    islandId === 'starlight-lagoon'
      ? '#74DDF0'
      : islandId === 'matcha-meadow'
        ? '#8CE0CC'
        : '#88DCF8';

  const rimStones = useMemo(() => {
    const stones: {
      pos: [number, number, number];
      scale: [number, number, number];
      rot: number;
      color: string;
    }[] = [];
    const stoneColors = ['#E9DFD4', '#D7CED6', '#EFE7DC', '#CDD6DA'];
    const count = 20;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const x = Math.cos(angle) * 1.16;
      const z = Math.sin(angle) * 1.16;
      // Leave clean opening along the inner-left bank where the arched bridge spans
      if (x < -0.78 && Math.abs(z) < 0.56) continue;
      const rScale = 0.14 + (i % 3) * 0.032;
      stones.push({
        pos: [x, 0.04, z],
        scale: [rScale * 1.25, rScale * 0.58, rScale * 0.95],
        rot: angle + (i % 2) * 0.35,
        color: stoneColors[i % stoneColors.length],
      });
    }
    return stones;
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (rippleRef.current) {
      const s = 0.92 + Math.sin(t * 1.5) * 0.08;
      rippleRef.current.scale.set(s, s, 1);
    }
    if (padsRef.current) {
      padsRef.current.children.forEach((pad, idx) => {
        pad.rotation.y = idx * 1.9 + Math.sin(t * 0.9 + idx * 1.7) * 0.06;
      });
    }
  });

  // 7 curved planks for the arched wooden mini-footbridge spanning local x=-1.0 (world [2.45, 0.04, 2.05])
  const bridgePlanks = useMemo(() => {
    const planks: { z: number; y: number; tilt: number; color: string }[] = [];
    const steps = 7;
    for (let i = 0; i < steps; i++) {
      const t = (i / (steps - 1)) * 2 - 1; // -1..1
      const z = t * 0.54;
      const y = 0.025 + 0.155 * (1 - t * t);
      const tilt = t * 0.25;
      planks.push({
        z,
        y,
        tilt,
        color: i % 2 === 0 ? '#DFB38A' : '#E7BF98',
      });
    }
    return planks;
  }, []);

  return (
    <group
      position={[3.45, 0.02, 2.05]}
      onPointerDown={handlePondPointerDown}
      onClick={handlePondTap}
    >
      {/* Soft recessed pond bed ring */}
      <mesh position={[0, 0.008, 0]}>
        <cylinderGeometry args={[1.16, 1.2, 0.018, 32]} />
        <meshStandardMaterial color={palette.sand} roughness={0.44} />
      </mesh>

      {/* Gleaming raised pond water disc (world y ≈ 0.035..0.046, duck floats cleanly at y=0.06) */}
      <mesh position={[0, 0.015, 0]}>
        <cylinderGeometry args={[1.12, 1.13, 0.022, 32]} />
        <meshStandardMaterial
          color={pondWaterColor}
          roughness={0.25}
          metalness={0.08}
        />
      </mesh>

      {/* Gentle animated surface shimmer ring */}
      <mesh ref={rippleRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.028, 0]}>
        <ringGeometry args={[0.38, 0.44, 28]} />
        <meshBasicMaterial color={palette.waterFoam} transparent opacity={0.55} depthWrite={false} />
      </mesh>

      {/* Smooth pastel river-stone rim pebbles */}
      {rimStones.map((st, idx) => (
        <mesh key={idx} position={st.pos} rotation={[0, st.rot, 0]} scale={st.scale}>
          <sphereGeometry args={[1, 10, 8]} />
          <meshStandardMaterial color={st.color} roughness={0.44} />
        </mesh>
      ))}

      {/* 3 Cute Notched Lily Pads (radius ~0.83..0.86, clear of the duck's r=0.48 swim circle) */}
      <group ref={padsRef}>
        {/* Pad 1 with Pink Lotus Bloom */}
        <group position={[0.68, 0.032, -0.48]}>
          <mesh>
            <cylinderGeometry args={[0.21, 0.21, 0.016, 16, 1, false, 0.25, Math.PI * 2 - 0.5]} />
            <meshStandardMaterial color="#7AD18A" roughness={0.34} />
          </mesh>
          {/* Pink Lotus Bloom */}
          <group position={[0.02, 0.025, -0.02]}>
            {[0, 1, 2, 3, 4, 5].map((i) => {
              const a = (i / 6) * Math.PI * 2;
              return (
                <mesh
                  key={`outer-${i}`}
                  position={[Math.cos(a) * 0.068, 0.015, Math.sin(a) * 0.068]}
                  rotation={[Math.sin(a) * 0.5, -a, -Math.cos(a) * 0.5]}
                  scale={[1, 0.55, 0.72]}
                >
                  <sphereGeometry args={[0.055, 8, 8]} />
                  <meshStandardMaterial color="#FFA4C8" roughness={0.28} />
                </mesh>
              );
            })}
            {[0, 1, 2, 3, 4].map((i) => {
              const a = (i / 5) * Math.PI * 2 + 0.3;
              return (
                <mesh
                  key={`inner-${i}`}
                  position={[Math.cos(a) * 0.036, 0.038, Math.sin(a) * 0.036]}
                  rotation={[Math.sin(a) * 0.28, -a, -Math.cos(a) * 0.28]}
                  scale={[0.85, 0.75, 0.65]}
                >
                  <sphereGeometry args={[0.042, 8, 8]} />
                  <meshStandardMaterial color="#FFD0E4" roughness={0.26} />
                </mesh>
              );
            })}
            <mesh position={[0, 0.045, 0]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <meshStandardMaterial color="#FFE17D" roughness={0.26} />
            </mesh>
          </group>
        </group>

        {/* Pad 2 */}
        <group position={[0.76, 0.032, 0.36]}>
          <mesh>
            <cylinderGeometry args={[0.18, 0.18, 0.016, 16, 1, false, 0.3, Math.PI * 2 - 0.55]} />
            <meshStandardMaterial color="#8CE09B" roughness={0.34} />
          </mesh>
        </group>

        {/* Pad 3 */}
        <group position={[0.14, 0.032, 0.85]}>
          <mesh>
            <cylinderGeometry args={[0.17, 0.17, 0.016, 16, 1, false, 0.28, Math.PI * 2 - 0.52]} />
            <meshStandardMaterial color="#76CC86" roughness={0.34} />
          </mesh>
        </group>
      </group>

      {/* Charming Arched Wooden Mini-Footbridge spanning inner-left bank (world [2.45, 0.04, 2.05]) */}
      <group position={[-1.0, 0.02, 0]}>
        {/* End approach steps grounded firmly into the grass */}
        {[-0.63, 0.63].map((zEnd, idx) => (
          <mesh key={idx} position={[0, 0.0, zEnd]}>
            <boxGeometry args={[0.52, 0.055, 0.16]} />
            <meshStandardMaterial color="#C89B74" roughness={0.44} />
          </mesh>
        ))}

        {/* Arched Wooden Planks */}
        {bridgePlanks.map((pl, idx) => (
          <mesh key={idx} position={[0, pl.y, pl.z]} rotation={[pl.tilt, 0, 0]}>
            <boxGeometry args={[0.48, 0.042, 0.145]} />
            <meshStandardMaterial color={pl.color} roughness={0.42} />
          </mesh>
        ))}

        {/* Curved Side Stringers, Posts & Handrails */}
        {[-0.22, 0.22].map((xSide, sIdx) => (
          <group key={sIdx} position={[xSide, 0, 0]}>
            {/* Two angled handrail segments forming a gentle arch */}
            <mesh position={[0, 0.26, -0.26]} rotation={[-0.22, 0, 0]}>
              <boxGeometry args={[0.042, 0.038, 0.56]} />
              <meshStandardMaterial color="#C9966B" roughness={0.42} />
            </mesh>
            <mesh position={[0, 0.26, 0.26]} rotation={[0.22, 0, 0]}>
              <boxGeometry args={[0.042, 0.038, 0.56]} />
              <meshStandardMaterial color="#C9966B" roughness={0.42} />
            </mesh>

            {/* Lower side stringer beams */}
            <mesh position={[0, 0.095, -0.27]} rotation={[-0.24, 0, 0]}>
              <boxGeometry args={[0.048, 0.055, 0.58]} />
              <meshStandardMaterial color="#BD8A60" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.095, 0.27]} rotation={[0.24, 0, 0]}>
              <boxGeometry args={[0.048, 0.055, 0.58]} />
              <meshStandardMaterial color="#BD8A60" roughness={0.45} />
            </mesh>

            {/* 3 Vertical Posts with Cream Finials */}
            {[
              { z: -0.52, baseY: 0.03, h: 0.26 },
              { z: 0, baseY: 0.16, h: 0.26 },
              { z: 0.52, baseY: 0.03, h: 0.26 },
            ].map((post, pIdx) => (
              <group key={pIdx} position={[0, post.baseY, post.z]}>
                <mesh position={[0, post.h / 2, 0]}>
                  <cylinderGeometry args={[0.026, 0.03, post.h, 8]} />
                  <meshStandardMaterial color="#C69369" roughness={0.44} />
                </mesh>
                <mesh position={[0, post.h + 0.022, 0]}>
                  <sphereGeometry args={[0.036, 8, 8]} />
                  <meshStandardMaterial color="#FFF6EA" roughness={0.32} />
                </mesh>
              </group>
            ))}
          </group>
        ))}
      </group>
    </group>
  );
}

function PicnicNook() {
  return (
    <group position={[-2.95, 0.02, 2.45]} rotation={[0, 0.34, 0]}>
      {/* Soft shadow under blanket */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <planeGeometry args={[1.54, 1.34]} />
        <meshBasicMaterial color="#7C5E72" transparent opacity={0.12} depthWrite={false} />
      </mesh>

      {/* Cream woven picnic blanket base (world y = 0.025..0.038) */}
      <mesh position={[0, 0.009, 0]}>
        <boxGeometry args={[1.44, 0.018, 1.24]} />
        <meshStandardMaterial color="#FFF8EE" roughness={0.44} />
      </mesh>

      {/* Berry-pink layered picnic stripe bands (cleanly above base to avoid z-fighting) */}
      {[-0.38, 0, 0.38].map((xOff, i) => (
        <mesh key={`vx-${i}`} position={[xOff, 0.02, 0]}>
          <boxGeometry args={[0.16, 0.006, 1.2]} />
          <meshStandardMaterial color="#F8B4CE" roughness={0.42} />
        </mesh>
      ))}
      {[-0.32, 0.32].map((zOff, i) => (
        <mesh key={`hz-${i}`} position={[0, 0.023, zOff]}>
          <boxGeometry args={[1.4, 0.005, 0.14]} />
          <meshStandardMaterial color="#FDE0EC" roughness={0.42} />
        </mesh>
      ))}

      {/* Cute woven berry basket with arched handle & tiny cloudberries */}
      <group position={[0.32, 0.022, -0.18]} rotation={[0, -0.4, 0]}>
        {/* Tapered wicker basket body */}
        <mesh position={[0, 0.11, 0]}>
          <cylinderGeometry args={[0.21, 0.165, 0.22, 14]} />
          <meshStandardMaterial color="#DDA978" roughness={0.45} />
        </mesh>
        {/* Woven basket rim */}
        <mesh position={[0, 0.215, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.205, 0.026, 8, 18]} />
          <meshStandardMaterial color="#C8905E" roughness={0.44} />
        </mesh>
        {/* Soft cream cloth liner */}
        <mesh position={[0, 0.21, 0]}>
          <cylinderGeometry args={[0.185, 0.16, 0.035, 12]} />
          <meshStandardMaterial color="#FFFDF8" roughness={0.38} />
        </mesh>
        {/* Arched wicker handle arching upward on +Y */}
        <mesh position={[0, 0.215, 0]}>
          <torusGeometry args={[0.19, 0.022, 8, 18, Math.PI]} />
          <meshStandardMaterial color="#C8905E" roughness={0.44} />
        </mesh>
        {/* Tiny cloudberries & mint leaves nestled in the basket */}
        {[
          { p: [-0.06, 0.245, 0.04], c: '#FF7EA8', r: 0.048 },
          { p: [0.05, 0.25, 0.05], c: '#FFA882', r: 0.046 },
          { p: [0.0, 0.258, -0.04], c: '#FFD478', r: 0.048 },
          { p: [-0.08, 0.238, -0.05], c: '#FF94B8', r: 0.04 },
          { p: [0.08, 0.24, -0.03], c: '#FF7EA8', r: 0.042 },
        ].map((berry, idx) => (
          <mesh key={idx} position={berry.p as [number, number, number]}>
            <sphereGeometry args={[berry.r, 8, 8]} />
            <meshStandardMaterial color={berry.c} roughness={0.28} />
          </mesh>
        ))}
        <mesh position={[-0.12, 0.235, 0.02]} rotation={[0.3, 0.5, 0.4]} scale={[1.3, 0.35, 0.8]}>
          <sphereGeometry args={[0.045, 8, 6]} />
          <meshStandardMaterial color="#82D492" roughness={0.38} />
        </mesh>
        <mesh position={[0.11, 0.235, 0.03]} rotation={[-0.2, -0.4, -0.35]} scale={[1.3, 0.35, 0.8]}>
          <sphereGeometry args={[0.045, 8, 6]} />
          <meshStandardMaterial color="#82D492" roughness={0.38} />
        </mesh>
      </group>

      {/* Two Soft Pastel Cushions */}
      <group position={[-0.36, 0.075, 0.22]} rotation={[0, 0.25, 0]}>
        <mesh scale={[1.15, 0.48, 1.05]}>
          <sphereGeometry args={[0.22, 14, 10]} />
          <meshStandardMaterial color="#D8BFFF" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.105, 0]}>
          <sphereGeometry args={[0.032, 8, 8]} />
          <meshStandardMaterial color="#FFF7EC" roughness={0.32} />
        </mesh>
      </group>

      <group position={[0.2, 0.075, 0.34]} rotation={[0, -0.3, 0]}>
        <mesh scale={[1.12, 0.46, 1.02]}>
          <sphereGeometry args={[0.21, 14, 10]} />
          <meshStandardMaterial color="#FFE6A3" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.1, 0]}>
          <sphereGeometry args={[0.032, 8, 8]} />
          <meshStandardMaterial color="#F89EC0" roughness={0.32} />
        </mesh>
      </group>

      {/* Cozy Ceramic Plate + Berry Tartlet */}
      <group position={[-0.16, 0.03, -0.22]}>
        <mesh>
          <cylinderGeometry args={[0.14, 0.12, 0.022, 14]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.075, 0.085, 0.04, 12]} />
          <meshStandardMaterial color="#F2C894" roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.06, 0]}>
          <sphereGeometry args={[0.042, 8, 8]} />
          <meshStandardMaterial color="#FF7DA8" roughness={0.28} />
        </mesh>
      </group>
    </group>
  );
}

function PicketGardenFence() {
  // Main curving span from [-3.15, 0.02, -0.75] through center perch [-2.75, 0.02, -0.65] to [-2.35, 0.02, -0.55]
  // Plus a gentle left garden return toward [-3.42, 0.02, -1.08]
  const mainPickets = [
    { x: -3.02, z: -0.72, h: 0.45 },
    { x: -2.89, z: -0.685, h: 0.46 },
    { x: -2.61, z: -0.615, h: 0.46 },
    { x: -2.48, z: -0.58, h: 0.45 },
  ];
  const sidePickets = [
    { x: -3.24, z: -0.86, h: 0.45 },
    { x: -3.33, z: -0.97, h: 0.45 },
  ];

  // Angle of main span: atan2(dz, dx) -> dx=0.80, dz=0.20 => rotationY = -atan2(0.20, 0.80) ≈ -0.245
  const mainRotY = -Math.atan2(0.2, 0.8);
  // Angle of left return from [-3.15, -0.75] to [-3.42, -1.08]: dx=-0.27, dz=-0.33
  const sideRotY = -Math.atan2(-0.33, -0.27);
  const sideLen = Math.hypot(0.27, 0.33);

  return (
    <group>
      {/* Left Corner Post at [-3.15, 0.02, -0.75] */}
      <FencePost position={[-3.15, 0.02, -0.75]} height={0.5} />

      {/* Center Perch Post at [-2.75, 0.02, -0.65] — top cap flush at world y=0.56 for Bird 1! */}
      <group position={[-2.75, 0.02, -0.65]}>
        <mesh position={[0, 0.25, 0]}>
          <boxGeometry args={[0.088, 0.5, 0.088]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.34} />
        </mesh>
        {/* Flat-topped cream perch cap ending cleanly at local y=0.54 (world y=0.56) */}
        <mesh position={[0, 0.52, 0]}>
          <boxGeometry args={[0.125, 0.04, 0.125]} />
          <meshStandardMaterial color="#FFF4E6" roughness={0.32} />
        </mesh>
      </group>

      {/* Right End Post at [-2.35, 0.02, -0.55] */}
      <FencePost position={[-2.35, 0.02, -0.55]} height={0.5} />

      {/* Back-Left Return End Post at [-3.42, 0.02, -1.08] */}
      <FencePost position={[-3.42, 0.02, -1.08]} height={0.48} />

      {/* Pointed White Pickets along main span */}
      {mainPickets.map((p, idx) => (
        <group key={`mp-${idx}`} position={[p.x, 0.02, p.z]} rotation={[0, mainRotY, 0]}>
          <mesh position={[0, p.h / 2, 0]}>
            <boxGeometry args={[0.06, p.h, 0.028]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.34} />
          </mesh>
          <mesh position={[0, p.h + 0.028, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.042, 0.06, 4]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.34} />
          </mesh>
        </group>
      ))}

      {/* Pointed White Pickets along left garden return */}
      {sidePickets.map((p, idx) => (
        <group key={`sp-${idx}`} position={[p.x, 0.02, p.z]} rotation={[0, sideRotY, 0]}>
          <mesh position={[0, p.h / 2, 0]}>
            <boxGeometry args={[0.06, p.h, 0.028]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.34} />
          </mesh>
          <mesh position={[0, p.h + 0.028, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.042, 0.06, 4]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.34} />
          </mesh>
        </group>
      ))}

      {/* Horizontal Connecting Rails (Main Span) */}
      {[0.16, 0.35].map((yRail, idx) => (
        <mesh
          key={`mr-${idx}`}
          position={[-2.75, 0.02 + yRail, -0.65]}
          rotation={[0, mainRotY, 0]}
        >
          <boxGeometry args={[0.82, 0.042, 0.032]} />
          <meshStandardMaterial color="#FBF6EE" roughness={0.36} />
        </mesh>
      ))}

      {/* Horizontal Connecting Rails (Left Return) */}
      {[0.16, 0.35].map((yRail, idx) => (
        <mesh
          key={`sr-${idx}`}
          position={[-3.285, 0.02 + yRail, -0.915]}
          rotation={[0, sideRotY, 0]}
        >
          <boxGeometry args={[sideLen, 0.042, 0.032]} />
          <meshStandardMaterial color="#FBF6EE" roughness={0.36} />
        </mesh>
      ))}
    </group>
  );
}

function FencePost({ position, height }: { position: [number, number, number]; height: number }) {
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]}>
        <boxGeometry args={[0.08, height, 0.08]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.34} />
      </mesh>
      <mesh position={[0, height + 0.024, 0]}>
        <sphereGeometry args={[0.046, 8, 8]} />
        <meshStandardMaterial color="#FFF4E6" roughness={0.32} />
      </mesh>
    </group>
  );
}

function MushroomCluster({
  position,
  capColor,
  rotationY,
}: {
  position: [number, number, number];
  capColor: string;
  rotationY: number;
}) {
  const items = [
    { pos: [0, 0, 0] as [number, number, number], s: 1.0, tilt: 0.06 },
    { pos: [0.16, 0, 0.08] as [number, number, number], s: 0.72, tilt: -0.12 },
    { pos: [-0.11, 0, 0.12] as [number, number, number], s: 0.56, tilt: 0.14 },
  ];

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {items.map((m, idx) => (
        <group key={idx} position={m.pos} scale={m.s} rotation={[0, idx * 1.4, m.tilt]}>
          {/* Cream mushroom stem */}
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.036, 0.052, 0.16, 8]} />
            <meshStandardMaterial color="#FFF7EC" roughness={0.4} />
          </mesh>
          {/* Pastel dome cap */}
          <mesh position={[0, 0.16, 0]} scale={[1, 0.65, 1]}>
            <sphereGeometry args={[0.115, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
            <meshStandardMaterial color={capColor} roughness={0.32} />
          </mesh>
          {/* Tiny cream polka-dot spots */}
          {[
            [0.055, 0.21, 0.045],
            [-0.06, 0.205, 0.03],
            [0.01, 0.225, -0.055],
          ].map((sp, sIdx) => (
            <mesh key={sIdx} position={sp as [number, number, number]}>
              <sphereGeometry args={[0.018, 6, 6]} />
              <meshStandardMaterial color="#FFFDF8" roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function BerryBush({
  position,
  scale,
  rotationY,
  leafColor,
  berryColor,
}: {
  position: [number, number, number];
  scale: number;
  rotationY: number;
  leafColor: string;
  berryColor: string;
}) {
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.19, 0]} scale={[1.1, 0.88, 1.0]}>
        <sphereGeometry args={[0.26, 12, 10]} />
        <meshStandardMaterial color={leafColor} roughness={0.38} />
      </mesh>
      <mesh position={[-0.19, 0.14, 0.08]}>
        <sphereGeometry args={[0.18, 10, 8]} />
        <meshStandardMaterial color={leafColor} roughness={0.38} />
      </mesh>
      <mesh position={[0.18, 0.15, -0.06]}>
        <sphereGeometry args={[0.19, 10, 8]} />
        <meshStandardMaterial color={leafColor} roughness={0.38} />
      </mesh>
      {/* Cute pastel berries */}
      {[
        [0.08, 0.31, 0.18],
        [-0.12, 0.26, 0.2],
        [0.22, 0.22, 0.09],
        [-0.22, 0.2, 0.16],
        [0.02, 0.36, -0.06],
      ].map((bp, idx) => (
        <mesh key={idx} position={bp as [number, number, number]}>
          <sphereGeometry args={[0.036, 7, 7]} />
          <meshStandardMaterial color={berryColor} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

function CloudberryBush({
  position,
  scale,
  rotationY,
}: {
  position: [number, number, number];
  scale: number;
  rotationY: number;
}) {
  const berries = [
    { pos: [0.1, 0.34, 0.2], color: '#FF78A5' },
    { pos: [-0.14, 0.28, 0.22], color: '#FFA97A' },
    { pos: [0.24, 0.24, 0.1], color: '#FFE178' },
    { pos: [-0.24, 0.22, 0.14], color: '#FF78A5' },
    { pos: [0.02, 0.4, -0.05], color: '#FFA97A' },
    { pos: [-0.04, 0.36, 0.14], color: '#FFE178' },
    { pos: [0.16, 0.32, -0.14], color: '#FF78A5' },
  ];

  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.21, 0]} scale={[1.15, 0.9, 1.05]}>
        <sphereGeometry args={[0.28, 12, 10]} />
        <meshStandardMaterial color="#96DBA4" roughness={0.36} />
      </mesh>
      <mesh position={[-0.22, 0.16, 0.08]}>
        <sphereGeometry args={[0.2, 10, 8]} />
        <meshStandardMaterial color="#A8E4B4" roughness={0.36} />
      </mesh>
      <mesh position={[0.21, 0.16, -0.06]}>
        <sphereGeometry args={[0.21, 10, 8]} />
        <meshStandardMaterial color="#8AD29A" roughness={0.36} />
      </mesh>
      {berries.map((b, idx) => (
        <mesh key={idx} position={b.pos as [number, number, number]}>
          <sphereGeometry args={[0.044, 8, 8]} />
          <meshStandardMaterial color={b.color} roughness={0.26} />
        </mesh>
      ))}
    </group>
  );
}

function CloverTuft({
  position,
  scale,
  rotationY,
}: {
  position: [number, number, number];
  scale: number;
  rotationY: number;
}) {
  return (
    <group position={position} scale={scale} rotation={[0, rotationY, 0]}>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.055, 0.022, Math.sin(a) * 0.055]}
            scale={[1, 0.35, 1]}
          >
            <sphereGeometry args={[0.052, 8, 6]} />
            <meshStandardMaterial color="#84D496" roughness={0.38} />
          </mesh>
        );
      })}
    </group>
  );
}

function PastelStarfish({
  position,
  color,
  rotationY,
  scale,
}: {
  position: [number, number, number];
  color: string;
  rotationY: number;
  scale: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh position={[0, 0.02, 0]} scale={[1, 0.45, 1]}>
        <sphereGeometry args={[0.085, 8, 6]} />
        <meshStandardMaterial color={color} roughness={0.36} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.11, 0.018, Math.sin(a) * 0.11]}
            rotation={[Math.PI / 2, 0, -a + Math.PI / 2]}
          >
            <coneGeometry args={[0.048, 0.16, 6]} />
            <meshStandardMaterial color={color} roughness={0.36} />
          </mesh>
        );
      })}
    </group>
  );
}

function SpiralSeashell({
  position,
  color,
  rotationY,
  scale,
}: {
  position: [number, number, number];
  color: string;
  rotationY: number;
  scale: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <mesh position={[0, 0.055, 0]} rotation={[0.25, 0, 0.9]}>
        <coneGeometry args={[0.085, 0.24, 10]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
      <mesh position={[-0.06, 0.05, 0.02]}>
        <sphereGeometry args={[0.072, 10, 8]} />
        <meshStandardMaterial color={color} roughness={0.3} />
      </mesh>
    </group>
  );
}

function BeachPebbleCluster({
  position,
  rotationY,
}: {
  position: [number, number, number];
  rotationY: number;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      <mesh position={[0, 0.025, 0]} scale={[1.25, 0.48, 0.92]}>
        <sphereGeometry args={[0.11, 8, 8]} />
        <meshStandardMaterial color="#E6DDD6" roughness={0.42} />
      </mesh>
      <mesh position={[0.15, 0.02, 0.06]} scale={[1.1, 0.45, 0.85]}>
        <sphereGeometry args={[0.075, 8, 8]} />
        <meshStandardMaterial color="#D4CCD6" roughness={0.44} />
      </mesh>
      <mesh position={[-0.1, 0.018, 0.1]} scale={[1.0, 0.42, 0.9]}>
        <sphereGeometry args={[0.065, 8, 8]} />
        <meshStandardMaterial color="#EFE7DF" roughness={0.42} />
      </mesh>
    </group>
  );
}

function PierSignpost() {
  return (
    <group position={[1.92, 0.02, 5.42]} rotation={[0, 0.35, 0]}>
      {/* Base collar pebble */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.1, 0.13, 0.08, 10]} />
        <meshStandardMaterial color="#DDD2C6" roughness={0.45} />
      </mesh>
      {/* Wooden signpost */}
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.048, 0.058, 0.8, 8]} />
        <meshStandardMaterial color="#CCA078" roughness={0.44} />
      </mesh>
      {/* Cream finial cap */}
      <mesh position={[0, 0.84, 0]}>
        <sphereGeometry args={[0.065, 10, 8]} />
        <meshStandardMaterial color="#FFF5E8" roughness={0.32} />
      </mesh>
      {/* Upper arrow board pointing toward the wooden pier */}
      <group position={[0.14, 0.67, 0]} rotation={[0, -0.18, 0.04]}>
        <mesh>
          <boxGeometry args={[0.42, 0.13, 0.04]} />
          <meshStandardMaterial color="#FFF6EA" roughness={0.34} />
        </mesh>
        <mesh position={[0.24, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
          <coneGeometry args={[0.078, 0.11, 4]} />
          <meshStandardMaterial color="#FFF6EA" roughness={0.34} />
        </mesh>
        {/* Little pastel stripe accent */}
        <mesh position={[-0.02, 0, 0.022]}>
          <boxGeometry args={[0.28, 0.032, 0.008]} />
          <meshStandardMaterial color="#8ACDF7" roughness={0.3} />
        </mesh>
      </group>
      {/* Lower arrow board pointing back toward the cove meadow */}
      <group position={[-0.12, 0.48, 0]} rotation={[0, 0.24, -0.04]}>
        <mesh>
          <boxGeometry args={[0.36, 0.12, 0.04]} />
          <meshStandardMaterial color="#FFE9F0" roughness={0.34} />
        </mesh>
        <mesh position={[-0.21, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <coneGeometry args={[0.072, 0.1, 4]} />
          <meshStandardMaterial color="#FFE9F0" roughness={0.34} />
        </mesh>
      </group>
    </group>
  );
}

function HarborBuoy() {
  const buoyRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (!buoyRef.current) return;
    buoyRef.current.position.y = -0.36 + Math.sin(t * 2.1 + 0.8) * 0.045;
    buoyRef.current.rotation.z = Math.sin(t * 1.6) * 0.1;
    buoyRef.current.rotation.x = Math.cos(t * 1.35 + 0.5) * 0.08;
  });

  return (
    <group ref={buoyRef} position={[2.25, -0.36, 8.42]}>
      {/* Floating pastel cream base ring */}
      <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.2, 0.055, 8, 16]} />
        <meshStandardMaterial color="#FFF8F0" roughness={0.32} />
      </mesh>
      {/* Lower coral-pink striped buoy hull */}
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 0.18, 12]} />
        <meshStandardMaterial color="#FF92AE" roughness={0.3} />
      </mesh>
      {/* Cream center band */}
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.12, 0.16, 0.1, 12]} />
        <meshStandardMaterial color="#FFF9F2" roughness={0.3} />
      </mesh>
      {/* Top coral dome + soft warm lantern finial */}
      <mesh position={[0, 0.28, 0]}>
        <sphereGeometry args={[0.12, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#FF92AE" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.018, 0.022, 0.12, 6]} />
        <meshStandardMaterial color="#E6C39A" roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <sphereGeometry args={[0.048, 8, 8]} />
        <meshStandardMaterial
          color="#FFF1A8"
          emissive="#FFD86B"
          emissiveIntensity={0.55}
          roughness={0.25}
        />
      </mesh>
    </group>
  );
}

function StarlightCrystalCluster({
  position,
  color,
  emissive,
  rotationY,
  scale,
}: {
  position: [number, number, number];
  color: string;
  emissive: string;
  rotationY: number;
  scale: number;
}) {
  const spires = [
    { pos: [0, 0.24, 0], rot: [0.06, 0.2, -0.05], r: 0.1, h: 0.52 },
    { pos: [0.13, 0.17, 0.06], rot: [0.16, 0.8, -0.28], r: 0.075, h: 0.36 },
    { pos: [-0.11, 0.15, 0.08], rot: [0.22, -0.5, 0.25], r: 0.07, h: 0.32 },
    { pos: [0.02, 0.12, -0.11], rot: [-0.26, 0.4, 0.1], r: 0.06, h: 0.26 },
  ];

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      {spires.map((sp, idx) => (
        <mesh
          key={idx}
          position={sp.pos as [number, number, number]}
          rotation={sp.rot as [number, number, number]}
        >
          <coneGeometry args={[sp.r, sp.h, 6]} />
          <meshStandardMaterial
            color={color}
            emissive={emissive}
            emissiveIntensity={0.5}
            roughness={0.25}
            metalness={0.12}
          />
        </mesh>
      ))}
    </group>
  );
}

function BambooCluster({
  position,
  rotationY,
  scale,
  phase,
}: {
  position: [number, number, number];
  rotationY: number;
  scale: number;
  phase: number;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;
    groupRef.current.rotation.z = Math.sin(t * 1.4 + phase) * 0.035;
    groupRef.current.rotation.x = Math.cos(t * 1.1 + phase) * 0.025;
  });

  const stalks = [
    { x: 0, z: 0, h: 1.55, leanX: 0.05, leanZ: -0.04, color: '#7BB868' },
    { x: 0.16, z: 0.08, h: 1.25, leanX: -0.07, leanZ: 0.06, color: '#90C978' },
    { x: -0.14, z: 0.1, h: 1.05, leanX: 0.08, leanZ: 0.05, color: '#84C170' },
  ];

  return (
    <group position={position} rotation={[0, rotationY, 0]} scale={scale}>
      <group ref={groupRef}>
        {stalks.map((st, idx) => (
          <group key={idx} position={[st.x, 0, st.z]} rotation={[st.leanX, idx * 1.1, st.leanZ]}>
            {/* Main slender bamboo culm */}
            <mesh position={[0, st.h / 2, 0]}>
              <cylinderGeometry args={[0.032, 0.042, st.h, 8]} />
              <meshStandardMaterial color={st.color} roughness={0.34} />
            </mesh>
            {/* Pale bamboo joint nodes */}
            {[0.28, 0.56, 0.82].map((frac, nIdx) => (
              <mesh key={nIdx} position={[0, st.h * frac, 0]}>
                <cylinderGeometry args={[0.044, 0.044, 0.026, 8]} />
                <meshStandardMaterial color="#DDF0C8" roughness={0.36} />
              </mesh>
            ))}
            {/* Delicate stylized leaf fronds near the top */}
            {[0, 1, 2].map((lIdx) => {
              const a = (lIdx / 3) * Math.PI * 2 + idx;
              return (
                <mesh
                  key={lIdx}
                  position={[Math.cos(a) * 0.12, st.h - 0.08 - lIdx * 0.09, Math.sin(a) * 0.12]}
                  rotation={[0.35, -a, 0.55]}
                  scale={[1.8, 0.22, 0.65]}
                >
                  <sphereGeometry args={[0.08, 6, 6]} />
                  <meshStandardMaterial color="#9ED484" roughness={0.36} />
                </mesh>
              );
            })}
          </group>
        ))}
      </group>
    </group>
  );
}
