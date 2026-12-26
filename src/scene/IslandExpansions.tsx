import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  FORAGE_SPOTS,
  GARDEN_SEEDS,
  getLocalDateKey,
  ISLET_CONFIGS,
  SIT_SPOTS,
} from '../data/worldCatalog';
import { useGameStore } from '../store/useGameStore';
import type {
  FishingPhase,
  GardenPlotState,
  IslandId,
  IslandPalette,
  SitSpotId,
} from '../types/game';
import { playCozyChime } from '../utils/sound';
import { getIslandSurfaceY } from './IslandLandmarks';

function createDragChecker() {
  let downX = 0;
  let downY = 0;
  let hasDown = false;
  return {
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      downX = e.clientX;
      downY = e.clientY;
      hasDown = true;
    },
    isDrag: (e: ThreeEvent<MouseEvent>) => {
      if (!hasDown) return false;
      return Math.hypot(e.clientX - downX, e.clientY - downY) > 10;
    },
  };
}

export function IslandExpansions({
  islandId,
  palette,
}: {
  islandId: IslandId;
  palette: IslandPalette;
}) {
  const worldState = useGameStore((s) => s.worldState);
  const fishing = useGameStore((s) => s.fishing);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const sitAtSpot = useGameStore((s) => s.sitAtSpot);
  const forageSpot = useGameStore((s) => s.forageSpot);
  const setGardenOpen = useGameStore((s) => s.setGardenOpen);
  const setCafeOpen = useGameStore((s) => s.setCafeOpen);
  const unlockIslet = useGameStore((s) => s.unlockIslet);
  const setAvatarTarget = useGameStore((s) => s.setAvatarTarget);

  const today = getLocalDateKey();
  const hotSpringUnlocked = worldState.unlockedIslets.includes('hot-spring');
  const cafeDeckUnlocked = worldState.unlockedIslets.includes('cafe-deck');

  return (
    <group name={`island-expansions-${islandId}`}>
      {/* 1. Shared Flower Garden Bed at [-2.55, 0.02, 0.15] */}
      <SharedFlowerGarden
        plots={worldState.gardenPlots}
        soundEnabled={soundEnabled}
        onOpenGarden={() => setGardenOpen(true)}
      />

      {/* 2. 4 Daily Forageable Nodes */}
      {FORAGE_SPOTS.map((spot, idx) => {
        const alreadyForaged =
          worldState.foragedDate === today && worldState.foragedSpotIds.includes(spot.id);
        if (alreadyForaged) return null;

        // Place flush on flat grass, hill slope, or sandy beach with zero clipping/floating
        const radial = Math.hypot(spot.position[0], spot.position[2]);
        const groundY =
          radial < 6.15
            ? Math.max(spot.position[1], getIslandSurfaceY(spot.position[0], spot.position[2]))
            : spot.position[1];

        return (
          <ForageableNode
            key={spot.id}
            spotId={spot.id}
            index={idx}
            position={[spot.position[0], groundY, spot.position[2]]}
            soundEnabled={soundEnabled}
            onForage={forageSpot}
          />
        );
      })}

      {/* 3. Subtle Tappable Interactive Sit Spots (Picnic Blanket & Wooden Footbridge) */}
      <InteractiveSitTargets soundEnabled={soundEnabled} onSit={sitAtSpot} />

      {/* 4. Fishing Bobber & Water Ripple off Pier Tip */}
      {fishing.phase !== 'idle' && <FishingBobber phase={fishing.phase} palette={palette} />}

      {/* 5. East Walkable Bridge + Steaming Pastel Hot Spring Islet */}
      <HotSpringIslet
        palette={palette}
        unlocked={hotSpringUnlocked}
        soundEnabled={soundEnabled}
        onUnlock={() => unlockIslet('hot-spring')}
        onSit={sitAtSpot}
        onWalkTo={setAvatarTarget}
      />

      {/* 6. Southwest Walkable Bridge + Stargazing & Mini Café Deck Islet */}
      <CafeDeckIslet
        palette={palette}
        unlocked={cafeDeckUnlocked}
        soundEnabled={soundEnabled}
        onUnlock={() => unlockIslet('cafe-deck')}
        onOpenCafe={() => setCafeOpen(true)}
        onWalkTo={setAvatarTarget}
      />
    </group>
  );
}

/* ───────────────────────── 1. SHARED FLOWER GARDEN BED ───────────────────────── */

function SharedFlowerGarden({
  plots,
  soundEnabled,
  onOpenGarden,
}: {
  plots: GardenPlotState[];
  soundEnabled: boolean;
  onOpenGarden: () => void;
}) {
  const drag = useMemo(() => createDragChecker(), []);
  const bloomsGroupRef = useRef<THREE.Group>(null);

  const seedMap = useMemo(() => {
    const map = new Map(GARDEN_SEEDS.map((s) => [s.id, s]));
    return map;
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bloomsGroupRef.current) {
      bloomsGroupRef.current.children.forEach((child, idx) => {
        child.position.y = Math.sin(t * 2.1 + idx * 1.4) * 0.015;
        child.rotation.z = Math.sin(t * 1.6 + idx * 1.1) * 0.05;
      });
    }
  });

  const handleTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    onOpenGarden();
  };

  const slotOffsets = [-0.46, 0, 0.46];

  return (
    <group
      position={[-2.55, 0.02, 0.15]}
      rotation={[0, -0.22, 0]}
      onPointerDown={drag.onPointerDown}
      onClick={handleTap}
    >
      {/* Soft shadow beneath planter */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <planeGeometry args={[1.6, 0.72]} />
        <meshBasicMaterial color="#7C5E72" transparent opacity={0.14} depthWrite={false} />
      </mesh>

      {/* Low Wooden Planter Frame (1.5 x 0.62) */}
      {/* Front & Back wooden planks */}
      {[-0.28, 0.28].map((zOff, i) => (
        <mesh key={`fb-${i}`} position={[0, 0.09, zOff]}>
          <boxGeometry args={[1.5, 0.18, 0.06]} />
          <meshStandardMaterial color="#DFBA98" roughness={0.42} />
        </mesh>
      ))}
      {/* Left & Right wooden planks */}
      {[-0.72, 0.72].map((xOff, i) => (
        <mesh key={`lr-${i}`} position={[xOff, 0.09, 0]}>
          <boxGeometry args={[0.06, 0.18, 0.62]} />
          <meshStandardMaterial color="#D6AE8A" roughness={0.44} />
        </mesh>
      ))}
      {/* 4 Cute Corner Posts */}
      {[
        [-0.73, -0.29],
        [0.73, -0.29],
        [-0.73, 0.29],
        [0.73, 0.29],
      ].map(([cx, cz], i) => (
        <group key={`post-${i}`} position={[cx, 0, cz]}>
          <mesh position={[0, 0.11, 0]}>
            <boxGeometry args={[0.08, 0.22, 0.08]} />
            <meshStandardMaterial color="#C89E78" roughness={0.44} />
          </mesh>
          <mesh position={[0, 0.23, 0]}>
            <sphereGeometry args={[0.044, 8, 8]} />
            <meshStandardMaterial color="#FFF6EA" roughness={0.32} />
          </mesh>
        </group>
      ))}

      {/* Soft Cocoa Soil Bed Base */}
      <mesh position={[0, 0.075, 0]}>
        <boxGeometry args={[1.38, 0.13, 0.5]} />
        <meshStandardMaterial color="#7C5C4B" roughness={0.55} />
      </mesh>

      {/* 3 Garden Plots */}
      <group ref={bloomsGroupRef}>
        {slotOffsets.map((xOff, i) => {
          const plot = plots[i] ?? { plotIndex: i, seedId: null, stage: 0, lastWateredAt: 0 };
          const seed = plot.seedId ? seedMap.get(plot.seedId) : undefined;
          const petalColor = seed?.petalColor ?? '#FF9BC2';
          const stemColor = seed?.stemColor ?? '#6CC980';

          return (
            <group key={i} position={[xOff, 0, 0]}>
              {/* Soft rounded cocoa soil mound */}
              <mesh position={[0, 0.145, 0]} scale={[1.15, 0.52, 1.0]}>
                <sphereGeometry args={[0.16, 12, 8]} />
                <meshStandardMaterial color="#6C4E3E" roughness={0.58} />
              </mesh>

              {/* Stage 1: Tiny Lime Green Twin Sprout Leaves */}
              {plot.seedId !== null && plot.stage === 1 && (
                <group position={[0, 0.21, 0]}>
                  <mesh position={[0, 0.035, 0]}>
                    <cylinderGeometry args={[0.012, 0.015, 0.08, 6]} />
                    <meshStandardMaterial color="#8CE06E" roughness={0.36} />
                  </mesh>
                  <mesh
                    position={[-0.045, 0.075, 0]}
                    rotation={[0, 0, 0.52]}
                    scale={[1.2, 0.35, 0.7]}
                  >
                    <sphereGeometry args={[0.045, 8, 6]} />
                    <meshStandardMaterial color="#9AE876" roughness={0.32} />
                  </mesh>
                  <mesh
                    position={[0.045, 0.075, 0]}
                    rotation={[0, 0, -0.52]}
                    scale={[1.2, 0.35, 0.7]}
                  >
                    <sphereGeometry args={[0.045, 8, 6]} />
                    <meshStandardMaterial color="#8AD96A" roughness={0.32} />
                  </mesh>
                </group>
              )}

              {/* Stage 2: Taller Stem with Colored Pastel Bud */}
              {plot.seedId !== null && plot.stage === 2 && (
                <group position={[0, 0.21, 0]}>
                  <mesh position={[0, 0.1, 0]}>
                    <cylinderGeometry args={[0.016, 0.02, 0.2, 7]} />
                    <meshStandardMaterial color={stemColor} roughness={0.36} />
                  </mesh>
                  <mesh
                    position={[-0.055, 0.09, 0.01]}
                    rotation={[0, 0.2, 0.58]}
                    scale={[1.25, 0.32, 0.7]}
                  >
                    <sphereGeometry args={[0.052, 8, 6]} />
                    <meshStandardMaterial color={stemColor} roughness={0.34} />
                  </mesh>
                  <mesh
                    position={[0.055, 0.12, -0.01]}
                    rotation={[0, -0.2, -0.55]}
                    scale={[1.25, 0.32, 0.7]}
                  >
                    <sphereGeometry args={[0.05, 8, 6]} />
                    <meshStandardMaterial color={stemColor} roughness={0.34} />
                  </mesh>
                  {/* Plump pastel bud */}
                  <mesh position={[0, 0.225, 0]} scale={[0.88, 1.15, 0.88]}>
                    <sphereGeometry args={[0.068, 10, 8]} />
                    <meshStandardMaterial
                      color={petalColor}
                      emissive={petalColor}
                      emissiveIntensity={0.14}
                      roughness={0.28}
                    />
                  </mesh>
                </group>
              )}

              {/* Stage 3: Lush Glowing 5-Petal Pastel Bloom */}
              {plot.seedId !== null && plot.stage === 3 && (
                <group position={[0, 0.21, 0]}>
                  <mesh position={[0, 0.14, 0]}>
                    <cylinderGeometry args={[0.018, 0.024, 0.28, 7]} />
                    <meshStandardMaterial color={stemColor} roughness={0.36} />
                  </mesh>
                  <mesh
                    position={[-0.068, 0.11, 0.02]}
                    rotation={[0, 0.2, 0.55]}
                    scale={[1.35, 0.32, 0.72]}
                  >
                    <sphereGeometry args={[0.058, 8, 6]} />
                    <meshStandardMaterial color={stemColor} roughness={0.34} />
                  </mesh>
                  <mesh
                    position={[0.068, 0.14, -0.02]}
                    rotation={[0, -0.2, -0.55]}
                    scale={[1.35, 0.32, 0.72]}
                  >
                    <sphereGeometry args={[0.058, 8, 6]} />
                    <meshStandardMaterial color={stemColor} roughness={0.34} />
                  </mesh>

                  {/* 5-Petal Glowing Bloom Head */}
                  <group position={[0, 0.3, 0]} rotation={[0.22, 0, 0]}>
                    {[0, 1, 2, 3, 4].map((pIdx) => {
                      const a = (pIdx / 5) * Math.PI * 2;
                      return (
                        <mesh
                          key={pIdx}
                          position={[Math.cos(a) * 0.075, 0, Math.sin(a) * 0.075]}
                          scale={[1, 0.58, 1]}
                        >
                          <sphereGeometry args={[0.058, 9, 8]} />
                          <meshStandardMaterial
                            color={petalColor}
                            emissive={petalColor}
                            emissiveIntensity={0.28}
                            roughness={0.25}
                          />
                        </mesh>
                      );
                    })}
                    {/* Glowing Golden Center */}
                    <mesh position={[0, 0.022, 0]}>
                      <sphereGeometry args={[0.048, 9, 8]} />
                      <meshStandardMaterial
                        color="#FFE47A"
                        emissive="#FFD152"
                        emissiveIntensity={0.45}
                        roughness={0.22}
                      />
                    </mesh>
                  </group>
                </group>
              )}
            </group>
          );
        })}
      </group>

      {/* Cute Mini Pastel Watering Can Accent beside Right Corner */}
      <group position={[0.88, 0.02, 0.16]} rotation={[0, -0.65, 0]}>
        <mesh position={[0, 0.085, 0]}>
          <cylinderGeometry args={[0.075, 0.088, 0.15, 10]} />
          <meshStandardMaterial color="#9FD8FF" roughness={0.3} />
        </mesh>
        <mesh position={[0.09, 0.11, 0]} rotation={[0, 0, -0.7]}>
          <cylinderGeometry args={[0.015, 0.022, 0.13, 7]} />
          <meshStandardMaterial color="#9FD8FF" roughness={0.3} />
        </mesh>
        <mesh position={[-0.085, 0.11, 0]} rotation={[0, 0, 0.3]}>
          <torusGeometry args={[0.055, 0.014, 6, 12]} />
          <meshStandardMaterial color="#FFF4E6" roughness={0.32} />
        </mesh>
      </group>

      {/* Generous invisible mobile tap target */}
      <mesh position={[0, 0.28, 0]}>
        <boxGeometry args={[1.72, 0.68, 0.88]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/* ───────────────────────── 2. DAILY FORAGEABLE NODES ───────────────────────── */

function ForageableNode({
  spotId,
  index,
  position,
  soundEnabled,
  onForage,
}: {
  spotId: string;
  index: number;
  position: [number, number, number];
  soundEnabled: boolean;
  onForage: (spotId: string) => boolean;
}) {
  const drag = useMemo(() => createDragChecker(), []);
  const pickupRef = useRef<THREE.Group>(null);
  const sparkleRef = useRef<THREE.Mesh>(null);
  const haloRef = useRef<THREE.Mesh>(null);

  const kind: 'berry' | 'acorn' | 'shell' | 'clover' = useMemo(() => {
    const lower = spotId.toLowerCase();
    if (lower.includes('berry') || lower.includes('cloud')) return 'berry';
    if (lower.includes('acorn')) return 'acorn';
    if (lower.includes('shell') || lower.includes('star')) return 'shell';
    if (lower.includes('clover')) return 'clover';
    return (['berry', 'acorn', 'shell', 'clover'] as const)[index % 4];
  }, [spotId, index]);

  // Raise berry pickup slightly so it nestles right atop the berry bush at [-4.1, 2.55] without clipping
  const pickupBaseY = kind === 'berry' ? 0.36 : 0.14;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const phase = index * 1.55;
    if (pickupRef.current) {
      pickupRef.current.position.y = pickupBaseY + Math.sin(t * 2.8 + phase) * 0.045;
      pickupRef.current.rotation.y = t * 1.15 + phase;
    }
    if (sparkleRef.current) {
      sparkleRef.current.position.y = pickupBaseY + 0.28 + Math.sin(t * 3.6 + phase) * 0.055;
      sparkleRef.current.rotation.y = -t * 2.4 + phase;
      const s = 0.85 + Math.sin(t * 4.8 + phase) * 0.22;
      sparkleRef.current.scale.setScalar(s);
    }
    if (haloRef.current) {
      const s = 0.92 + Math.sin(t * 2.4 + phase) * 0.12;
      haloRef.current.scale.set(s, s, 1);
    }
  });

  const handleTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    onForage(spotId);
  };

  return (
    <group position={position} onPointerDown={drag.onPointerDown} onClick={handleTap}>
      {/* Soft pastel ground glow halo */}
      <mesh ref={haloRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.16, 0.24, 20]} />
        <meshBasicMaterial color="#FFF2A8" transparent opacity={0.68} depthWrite={false} />
      </mesh>

      {/* Cute Collectible Fruit / Acorn / Star-Shell / Clover */}
      <group ref={pickupRef} position={[0, pickupBaseY, 0]}>
        {kind === 'berry' && (
          <group>
            <mesh position={[-0.048, 0, 0.02]}>
              <sphereGeometry args={[0.068, 10, 8]} />
              <meshStandardMaterial
                color="#FF8BB2"
                emissive="#FF6B9E"
                emissiveIntensity={0.28}
                roughness={0.26}
              />
            </mesh>
            <mesh position={[0.052, 0.01, 0.02]}>
              <sphereGeometry args={[0.066, 10, 8]} />
              <meshStandardMaterial
                color="#FFB68A"
                emissive="#FF9C66"
                emissiveIntensity={0.25}
                roughness={0.26}
              />
            </mesh>
            <mesh position={[0, 0.055, -0.02]}>
              <sphereGeometry args={[0.072, 10, 8]} />
              <meshStandardMaterial
                color="#FFE182"
                emissive="#FFC94D"
                emissiveIntensity={0.32}
                roughness={0.24}
              />
            </mesh>
            <mesh position={[0, 0.115, 0]} scale={[1.3, 0.35, 1.3]}>
              <sphereGeometry args={[0.048, 8, 6]} />
              <meshStandardMaterial color="#7AD88A" roughness={0.34} />
            </mesh>
          </group>
        )}

        {kind === 'acorn' && (
          <group>
            {/* Caramel acorn nut */}
            <mesh position={[0, -0.01, 0]} scale={[0.92, 1.15, 0.92]}>
              <sphereGeometry args={[0.088, 10, 8]} />
              <meshStandardMaterial
                color="#D99B66"
                emissive="#C88248"
                emissiveIntensity={0.18}
                roughness={0.32}
              />
            </mesh>
            {/* Textured cocoa cap */}
            <mesh position={[0, 0.062, 0]} scale={[1.08, 0.58, 1.08]}>
              <sphereGeometry args={[0.095, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
              <meshStandardMaterial color="#8A5E46" roughness={0.44} />
            </mesh>
            <mesh position={[0, 0.118, 0]}>
              <cylinderGeometry args={[0.014, 0.018, 0.05, 6]} />
              <meshStandardMaterial color="#7A503B" roughness={0.44} />
            </mesh>
          </group>
        )}

        {kind === 'shell' && (
          <group rotation={[0.25, 0, 0]}>
            {[0, 1, 2, 3, 4].map((arm) => {
              const a = (arm / 5) * Math.PI * 2;
              return (
                <mesh
                  key={arm}
                  position={[Math.cos(a) * 0.065, 0, Math.sin(a) * 0.065]}
                  rotation={[0, -a, Math.PI / 2]}
                >
                  <coneGeometry args={[0.042, 0.12, 6]} />
                  <meshStandardMaterial
                    color="#FFE8FA"
                    emissive="#B8ECFF"
                    emissiveIntensity={0.42}
                    roughness={0.2}
                  />
                </mesh>
              );
            })}
            <mesh>
              <sphereGeometry args={[0.056, 10, 8]} />
              <meshStandardMaterial
                color="#FFF5C4"
                emissive="#FFE17D"
                emissiveIntensity={0.5}
                roughness={0.18}
              />
            </mesh>
          </group>
        )}

        {kind === 'clover' && (
          <group>
            <mesh position={[0, -0.05, 0]}>
              <cylinderGeometry args={[0.012, 0.016, 0.12, 6]} />
              <meshStandardMaterial color="#6EC984" roughness={0.36} />
            </mesh>
            {[0, 1, 2, 3].map((leaf) => {
              const a = (leaf / 4) * Math.PI * 2 + Math.PI / 4;
              return (
                <mesh
                  key={leaf}
                  position={[Math.cos(a) * 0.062, 0.02, Math.sin(a) * 0.062]}
                  scale={[1, 0.35, 1]}
                >
                  <sphereGeometry args={[0.058, 8, 6]} />
                  <meshStandardMaterial
                    color="#8AE69E"
                    emissive="#58CF7A"
                    emissiveIntensity={0.28}
                    roughness={0.28}
                  />
                </mesh>
              );
            })}
            <mesh position={[0, 0.042, 0]}>
              <sphereGeometry args={[0.025, 8, 8]} />
              <meshStandardMaterial
                color="#FFF4B8"
                emissive="#FFE169"
                emissiveIntensity={0.55}
                roughness={0.18}
              />
            </mesh>
          </group>
        )}
      </group>

      {/* Bobbing Golden Sparkle Indicator Above */}
      <mesh ref={sparkleRef} position={[0, pickupBaseY + 0.28, 0]}>
        <octahedronGeometry args={[0.072, 0]} />
        <meshStandardMaterial
          color="#FFF2A0"
          emissive="#FFD858"
          emissiveIntensity={0.85}
          roughness={0.18}
        />
      </mesh>

      {/* Generous invisible mobile tap target */}
      <mesh position={[0, pickupBaseY + 0.08, 0]}>
        <sphereGeometry args={[0.48, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/* ───────────────────────── 3. INTERACTIVE SIT SPOTS ───────────────────────── */

function InteractiveSitTargets({
  soundEnabled,
  onSit,
}: {
  soundEnabled: boolean;
  onSit: (spotId: SitSpotId) => void;
}) {
  const drag = useMemo(() => createDragChecker(), []);
  const pulseRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (pulseRef.current) {
      pulseRef.current.children.forEach((ring, idx) => {
        const s = 0.94 + Math.sin(t * 2.2 + idx * 1.4) * 0.08;
        ring.scale.set(s, s, 1);
      });
    }
  });

  const handleSitTap = (spotId: SitSpotId, e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    onSit(spotId);
  };

  const picnicLeft = SIT_SPOTS['picnic-left'].position;
  const picnicRight = SIT_SPOTS['picnic-right'].position;
  const bridgeSpot = SIT_SPOTS['bridge'].position;

  return (
    <group>
      {/* Subtle pulsing sit-hint rings */}
      <group ref={pulseRef}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[picnicLeft[0], 0.055, picnicLeft[2]]}>
          <ringGeometry args={[0.21, 0.25, 18]} />
          <meshBasicMaterial color="#FFFDF9" transparent opacity={0.45} depthWrite={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[picnicRight[0], 0.055, picnicRight[2]]}>
          <ringGeometry args={[0.21, 0.25, 18]} />
          <meshBasicMaterial color="#FFFDF9" transparent opacity={0.45} depthWrite={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[bridgeSpot[0], 0.24, bridgeSpot[2]]}>
          <ringGeometry args={[0.17, 0.21, 18]} />
          <meshBasicMaterial color="#FFFDF9" transparent opacity={0.45} depthWrite={false} />
        </mesh>
      </group>

      {/* Picnic Left Cushion Sit Target */}
      <mesh
        position={[picnicLeft[0], 0.14, picnicLeft[2]]}
        onPointerDown={drag.onPointerDown}
        onClick={(e) => handleSitTap('picnic-left', e)}
      >
        <cylinderGeometry args={[0.31, 0.31, 0.28, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {/* Picnic Right Cushion Sit Target */}
      <mesh
        position={[picnicRight[0], 0.14, picnicRight[2]]}
        onPointerDown={drag.onPointerDown}
        onClick={(e) => handleSitTap('picnic-right', e)}
      >
        <cylinderGeometry args={[0.31, 0.31, 0.28, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      {/* Wooden Footbridge Sit Target */}
      <mesh
        position={[bridgeSpot[0], 0.28, bridgeSpot[2]]}
        onPointerDown={drag.onPointerDown}
        onClick={(e) => handleSitTap('bridge', e)}
      >
        <boxGeometry args={[0.62, 0.5, 1.12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/* ───────────────────────── 4. FISHING BOBBER & RIPPLE ───────────────────────── */

const BOBBER_POS: [number, number, number] = [4.15, -0.35, 7.65];
const ROD_ANCHOR = new THREE.Vector3(3.75, 0.52, 7.22);

function FishingBobber({
  phase,
  palette,
}: {
  phase: FishingPhase;
  palette: IslandPalette;
}) {
  const bobberRef = useRef<THREE.Group>(null);
  const rippleOuterRef = useRef<THREE.Mesh>(null);
  const rippleInnerRef = useRef<THREE.Mesh>(null);
  const lineRef = useRef<THREE.Mesh>(null);

  const tmpTop = useMemo(() => new THREE.Vector3(), []);
  const tmpMid = useMemo(() => new THREE.Vector3(), []);
  const tmpDir = useMemo(() => new THREE.Vector3(), []);
  const upAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const tmpQuat = useMemo(() => new THREE.Quaternion(), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    let y = BOBBER_POS[1];
    let tiltZ = Math.sin(t * 2.4) * 0.12;

    if (phase === 'biting') {
      // Sharp exciting downward dips when a fish is biting!
      const dip = Math.abs(Math.sin(t * 14));
      y = BOBBER_POS[1] - 0.12 - dip * 0.07;
      tiltZ = Math.sin(t * 18) * 0.35;
    } else if (phase === 'casting') {
      y = BOBBER_POS[1] + Math.abs(Math.sin(t * 5)) * 0.22;
    } else if (phase === 'caught') {
      y = BOBBER_POS[1] + 0.34 + Math.sin(t * 6) * 0.06;
    } else {
      y = BOBBER_POS[1] + Math.sin(t * 2.6) * 0.032;
    }

    if (bobberRef.current) {
      bobberRef.current.position.set(BOBBER_POS[0], y, BOBBER_POS[2]);
      bobberRef.current.rotation.z = tiltZ;
    }

    // Keep thin fishing line connected cleanly from pier tip to bobber eyelet
    if (lineRef.current) {
      tmpTop.set(BOBBER_POS[0], y + 0.13, BOBBER_POS[2]);
      tmpMid.copy(ROD_ANCHOR).add(tmpTop).multiplyScalar(0.5);
      tmpDir.copy(tmpTop).sub(ROD_ANCHOR);
      const len = Math.max(0.05, tmpDir.length());
      tmpDir.normalize();
      tmpQuat.setFromUnitVectors(upAxis, tmpDir);
      lineRef.current.position.copy(tmpMid);
      lineRef.current.quaternion.copy(tmpQuat);
      lineRef.current.scale.set(1, len, 1);
    }

    // Expanding water ripples around bobber
    const rippleSpeed = phase === 'biting' ? 2.4 : 0.95;
    if (rippleOuterRef.current) {
      const p1 = (t * rippleSpeed) % 1;
      const s1 = 0.45 + p1 * (phase === 'biting' ? 2.3 : 1.55);
      rippleOuterRef.current.scale.set(s1, s1, 1);
      const mat = rippleOuterRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - p1) * (phase === 'biting' ? 0.92 : 0.65);
    }
    if (rippleInnerRef.current) {
      const p2 = (t * rippleSpeed + 0.5) % 1;
      const s2 = 0.45 + p2 * (phase === 'biting' ? 2.1 : 1.45);
      rippleInnerRef.current.scale.set(s2, s2, 1);
      const mat = rippleInnerRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - p2) * (phase === 'biting' ? 0.85 : 0.55);
    }
  });

  return (
    <group>
      {/* Thin Fishing Line from Pier Tip to Bobber */}
      <mesh ref={lineRef}>
        <cylinderGeometry args={[0.006, 0.006, 1, 5]} />
        <meshBasicMaterial color="#FFFDF9" transparent opacity={0.78} />
      </mesh>

      {/* Cute Red-and-Cream 3D Bobber */}
      <group ref={bobberRef} position={BOBBER_POS}>
        {/* Top berry-red dome */}
        <mesh position={[0, 0.01, 0]}>
          <sphereGeometry args={[0.105, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#FF688A" roughness={0.24} />
        </mesh>
        {/* Bottom warm-cream dome */}
        <mesh position={[0, 0.01, 0]}>
          <sphereGeometry args={[0.105, 12, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
          <meshStandardMaterial color="#FFFDF8" roughness={0.28} />
        </mesh>
        {/* Top stem + golden eyelet */}
        <mesh position={[0, 0.115, 0]}>
          <cylinderGeometry args={[0.014, 0.016, 0.055, 6]} />
          <meshStandardMaterial color="#FFE17A" roughness={0.25} />
        </mesh>
        <mesh position={[0, 0.145, 0]}>
          <sphereGeometry args={[0.022, 8, 8]} />
          <meshStandardMaterial color="#FF688A" roughness={0.24} />
        </mesh>
      </group>

      {/* Expanding Water Ripple Rings on Ocean Surface */}
      <mesh
        ref={rippleOuterRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[BOBBER_POS[0], -0.395, BOBBER_POS[2]]}
      >
        <ringGeometry args={[0.18, 0.24, 24]} />
        <meshBasicMaterial color={palette.waterFoam} transparent opacity={0.7} depthWrite={false} />
      </mesh>
      <mesh
        ref={rippleInnerRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[BOBBER_POS[0], -0.394, BOBBER_POS[2]]}
      >
        <ringGeometry args={[0.16, 0.21, 24]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.6} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ───────────────────────── 5. HOT SPRING ISLET (EAST) ───────────────────────── */

const HOT_SPRING_CENTER: [number, number] = [8.35, -0.55];

function HotSpringIslet({
  palette,
  unlocked,
  soundEnabled,
  onUnlock,
  onSit,
  onWalkTo,
}: {
  palette: IslandPalette;
  unlocked: boolean;
  soundEnabled: boolean;
  onUnlock: () => boolean;
  onSit: (spotId: SitSpotId) => void;
  onWalkTo: (target: [number, number, number]) => void;
}) {
  const drag = useMemo(() => createDragChecker(), []);
  const foamRef = useRef<THREE.Mesh>(null);
  const steamRef = useRef<THREE.Group>(null);
  const poolRippleRef = useRef<THREE.Mesh>(null);

  const isletCfg = useMemo(
    () => ISLET_CONFIGS.find((c) => c.id === 'hot-spring'),
    []
  );

  // Sample max hill height across the full East Bridge plank width (z in [-1.02, -0.08])
  // so no plank corner ever clips into the Far-Right Hill slope
  const { bridgePlanks, bridgePilings, bridgeStringers, barrierY } = useMemo(() => {
    const sampleBridgeDeckY = (x: number, frac: number): number => {
      let maxSurface = 0.01;
      for (const sx of [x - 0.09, x, x + 0.09]) {
        for (const sz of [-1.02, -0.78, -0.55, -0.32, -0.08]) {
          const sy = getIslandSurfaceY(sx, sz);
          if (sy > maxSurface) maxSurface = sy;
        }
      }
      const arch = Math.sin(frac * Math.PI) * 0.07;
      return Math.max(maxSurface + 0.055, 0.038 + arch);
    };

    const count = 8;
    const xStart = 5.9;
    const xEnd = 7.4;
    const rawPlanks = Array.from({ length: count }, (_, i) => {
      const frac = i / (count - 1);
      const x = xStart + frac * (xEnd - xStart);
      return {
        x,
        y: sampleBridgeDeckY(x, frac),
        color: i % 2 === 0 ? '#DFB68E' : '#E8C29C',
      };
    });

    // Ensure a gentle monotonic ramp down from west entrance toward the islet
    // while strictly preserving clearance above every hill sample
    for (let i = count - 2; i >= 0; i--) {
      rawPlanks[i].y = Math.max(rawPlanks[i].y, rawPlanks[i + 1].y + 0.015);
    }

    // Dynamic pilings spanning cleanly from seabed (y = -0.55) right into plank underside
    const pilingIndices = [0, 2, 4, 6, 7];
    const yBottom = -0.55;
    const pilings = pilingIndices.map((plIdx) => {
      const pl = rawPlanks[plIdx];
      const yTop = pl.y - 0.015;
      const height = Math.max(0.2, yTop - yBottom);
      return {
        x: pl.x,
        centerY: (yTop + yBottom) / 2,
        height,
      };
    });

    // Connecting side stringer segments between consecutive planks so the stepped deck reads as one cohesive bridge
    const stringers = rawPlanks.slice(0, -1).map((a, i) => {
      const b = rawPlanks[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      return {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2 - 0.042,
        length: Math.hypot(dx, dy) + 0.04,
        rotZ: Math.atan2(dy, dx),
      };
    });

    return {
      bridgePlanks: rawPlanks,
      bridgePilings: pilings,
      bridgeStringers: stringers,
      barrierY: rawPlanks[0].y + 0.025,
    };
  }, []);

  // River stones ringing the steaming hot spring pool
  const rimStones = useMemo(() => {
    const colors = ['#EDE4DA', '#D9D0D8', '#F2EAE0', '#CED8DC'];
    return Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * Math.PI * 2;
      const r = 0.96 + (i % 2) * 0.05;
      return {
        pos: [Math.cos(a) * r, 0.05, Math.sin(a) * r] as [number, number, number],
        scale: [0.19 + (i % 3) * 0.03, 0.095 + (i % 2) * 0.025, 0.16] as [number, number, number],
        rot: a + 0.4,
        color: colors[i % colors.length],
      };
    });
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (foamRef.current) {
      const p = 1 + Math.sin(t * 1.45 + 0.8) * 0.02;
      foamRef.current.scale.set(p, p, 1);
    }
    if (poolRippleRef.current) {
      const s = 0.9 + Math.sin(t * 1.4) * 0.08;
      poolRippleRef.current.scale.set(s, s, 1);
    }
    if (steamRef.current) {
      steamRef.current.children.forEach((puff, i) => {
        const cycle = (t * 0.36 + i * 0.165) % 1;
        const angle = i * 1.15;
        const r = 0.2 + (i % 3) * 0.18;
        puff.position.set(
          Math.cos(angle) * r + Math.sin(cycle * Math.PI * 2 + i) * 0.08,
          0.12 + cycle * 1.15,
          Math.sin(angle) * r
        );
        const s = 0.07 + Math.sin(cycle * Math.PI) * 0.13;
        puff.scale.setScalar(Math.max(0.01, s));
      });
    }
  });

  const handleBarrierTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    onUnlock();
  };

  const handleBridgeClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    if (!unlocked) {
      playCozyChime(soundEnabled);
      onUnlock();
      return;
    }
    const x = THREE.MathUtils.clamp(e.point.x, 5.7, 7.55);
    const z = THREE.MathUtils.clamp(e.point.z, -0.82, -0.28);
    onWalkTo([x, 0, z]);
  };

  const handleIsletGroundClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    if (!unlocked) {
      playCozyChime(soundEnabled);
      onUnlock();
      return;
    }
    let x = e.point.x;
    let z = e.point.z;
    const dx = x - HOT_SPRING_CENTER[0];
    const dz = z - HOT_SPRING_CENTER[1];
    const dist = Math.hypot(dx, dz);
    if (dist > 1.42) {
      x = HOT_SPRING_CENTER[0] + (dx / dist) * 1.42;
      z = HOT_SPRING_CENTER[1] + (dz / dist) * 1.42;
    }
    onWalkTo([x, 0, z]);
  };

  const handleSoakTap = (spotId: SitSpotId, e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    onSit(spotId);
  };

  const soakLeft = SIT_SPOTS['hotspring-left'].position;
  const soakRight = SIT_SPOTS['hotspring-right'].position;

  return (
    <group name={isletCfg?.name ?? 'Hot Spring Islet'}>
      {/* Soft Ocean Foam Ring around Islet */}
      <mesh
        ref={foamRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[HOT_SPRING_CENTER[0], -0.39, HOT_SPRING_CENTER[1]]}
      >
        <ringGeometry args={[2.02, 2.24, 36]} />
        <meshBasicMaterial color={palette.waterFoam} transparent opacity={0.76} />
      </mesh>

      {/* Sandy Beach Rim (radius 2.0) */}
      <mesh position={[HOT_SPRING_CENTER[0], -0.34, HOT_SPRING_CENTER[1]]}>
        <cylinderGeometry args={[2.0, 2.18, 0.34, 32]} />
        <meshStandardMaterial color={palette.sand} roughness={0.42} />
      </mesh>

      {/* Rounded Pastel Grassy Islet Plateau (radius 1.65, top flush at y=0.01) */}
      <mesh
        position={[HOT_SPRING_CENTER[0], -0.14, HOT_SPRING_CENTER[1]]}
        onPointerDown={drag.onPointerDown}
        onClick={handleIsletGroundClick}
      >
        <cylinderGeometry args={[1.65, 1.85, 0.3, 32]} />
        <meshStandardMaterial color={palette.grass} roughness={0.38} />
      </mesh>

      {/* Wooden Bridge spanning from Main Shore [5.9, -0.55] to Islet [7.4, -0.55] */}
      <group onPointerDown={drag.onPointerDown} onClick={handleBridgeClick}>
        {bridgePlanks.map((pl, idx) => (
          <mesh key={idx} position={[pl.x, pl.y, -0.55]}>
            <boxGeometry args={[0.17, 0.055, 0.92]} />
            <meshStandardMaterial color={pl.color} roughness={0.42} />
          </mesh>
        ))}

        {/* Side Stringer Beams linking stepped planks cleanly */}
        {bridgeStringers.map((st, idx) => (
          <group key={`str-${idx}`}>
            {[-0.4, 0.4].map((zOff, sIdx) => (
              <mesh
                key={sIdx}
                position={[st.x, st.y, -0.55 + zOff]}
                rotation={[0, 0, st.rotZ]}
              >
                <boxGeometry args={[st.length, 0.055, 0.065]} />
                <meshStandardMaterial color="#C89B74" roughness={0.44} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Dynamic Wooden Support Pilings spanning from seabed (-0.55) right up to plank underside */}
        {bridgePilings.map((pil, idx) => (
          <group key={`pil-${idx}`}>
            {[-0.4, 0.4].map((zOff, sIdx) => (
              <mesh key={sIdx} position={[pil.x, pil.centerY, -0.55 + zOff]}>
                <cylinderGeometry args={[0.055, 0.065, pil.height, 8]} />
                <meshStandardMaterial color="#C29570" roughness={0.46} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Cute Bridge Rail Posts on Both Sides */}
        {[0, 3, 7].map((plIdx) => {
          const pl = bridgePlanks[plIdx];
          return (
            <group key={`post-${plIdx}`}>
              {[-0.44, 0.44].map((zOff, sIdx) => (
                <group key={sIdx} position={[pl.x, pl.y, -0.55 + zOff]}>
                  <mesh position={[0, 0.18, 0]}>
                    <cylinderGeometry args={[0.032, 0.038, 0.36, 8]} />
                    <meshStandardMaterial color="#C89B74" roughness={0.44} />
                  </mesh>
                  <mesh position={[0, 0.38, 0]}>
                    <sphereGeometry args={[0.044, 8, 8]} />
                    <meshStandardMaterial color="#FFF6EA" roughness={0.32} />
                  </mesh>
                </group>
              ))}
            </group>
          );
        })}

        {/* Invisible clickable deck strip over bridge */}
        <mesh position={[6.65, 0.25, -0.55]}>
          <boxGeometry args={[1.65, 0.4, 1.05]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Locked State: Cute Wooden Rope Barrier + Pastel Signpost at Bridge Entrance */}
      {!unlocked && (
        <group
          position={[5.9, barrierY, -0.55]}
          onPointerDown={drag.onPointerDown}
          onClick={handleBarrierTap}
        >
          {/* Left & Right barrier posts */}
          {[-0.42, 0.42].map((zOff, i) => (
            <group key={i} position={[0, 0, zOff]}>
              <mesh position={[0, 0.26, 0]}>
                <cylinderGeometry args={[0.045, 0.052, 0.52, 8]} />
                <meshStandardMaterial color="#C5936B" roughness={0.44} />
              </mesh>
              <mesh position={[0, 0.54, 0]}>
                <sphereGeometry args={[0.058, 8, 8]} />
                <meshStandardMaterial color="#FFE29A" roughness={0.3} />
              </mesh>
            </group>
          ))}

          {/* Pastel coral-cream barrier rope spanning across entrance */}
          <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.84, 8]} />
            <meshStandardMaterial color="#FF9AB8" roughness={0.36} />
          </mesh>
          <mesh position={[0, 0.21, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.84, 8]} />
            <meshStandardMaterial color="#FFF5E6" roughness={0.38} />
          </mesh>

          {/* Cute Pastel Signpost Board */}
          <group position={[-0.08, 0.52, 0]} rotation={[0, -Math.PI / 2, 0]}>
            <mesh>
              <boxGeometry args={[0.62, 0.34, 0.055]} />
              <meshStandardMaterial color="#FFF6E8" roughness={0.34} />
            </mesh>
            <mesh position={[0, 0, 0.032]}>
              <boxGeometry args={[0.52, 0.24, 0.015]} />
              <meshStandardMaterial color="#8CE6DF" roughness={0.32} />
            </mesh>
            {/* Little golden unlock star emblem */}
            <mesh position={[0, 0.22, 0]}>
              <octahedronGeometry args={[0.075, 0]} />
              <meshStandardMaterial
                color="#FFE47D"
                emissive="#FFCF52"
                emissiveIntensity={0.65}
                roughness={0.22}
              />
            </mesh>
          </group>

          {/* Generous invisible mobile tap target */}
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[0.7, 0.95, 1.15]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
      )}

      {/* Unlocked State: Steaming Pastel Aqua Hot Spring Pool + Bamboo Screen + Soak Spots */}
      {unlocked && (
        <group>
          <group position={[HOT_SPRING_CENTER[0], 0.02, HOT_SPRING_CENTER[1]]}>
            {/* Recessed Warm Sand Basin */}
            <mesh position={[0, 0.006, 0]}>
              <cylinderGeometry args={[1.0, 1.04, 0.02, 28]} />
              <meshStandardMaterial color="#E6D2BC" roughness={0.44} />
            </mesh>

            {/* Steaming Pastel Aqua Pool Water */}
            <mesh position={[0, 0.018, 0]}>
              <cylinderGeometry args={[0.92, 0.94, 0.024, 28]} />
              <meshStandardMaterial
                color="#7DEAE6"
                emissive="#58D6DC"
                emissiveIntensity={0.22}
                roughness={0.2}
                metalness={0.06}
              />
            </mesh>

            {/* Soft Shimmer Ripple Ring */}
            <mesh ref={poolRippleRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.033, 0]}>
              <ringGeometry args={[0.42, 0.48, 24]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.55} depthWrite={false} />
            </mesh>

            {/* Smooth Pastel River Stone Rim */}
            {rimStones.map((st, idx) => (
              <mesh key={idx} position={st.pos} rotation={[0, st.rot, 0]} scale={st.scale}>
                <sphereGeometry args={[1, 9, 8]} />
                <meshStandardMaterial color={st.color} roughness={0.44} />
              </mesh>
            ))}

            {/* Rising Translucent Steam Puffs */}
            <group ref={steamRef}>
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <mesh key={i}>
                  <sphereGeometry args={[1, 9, 8]} />
                  <meshBasicMaterial
                    color="#FFFFFF"
                    transparent
                    opacity={0.46}
                    depthWrite={false}
                  />
                </mesh>
              ))}
            </group>

            {/* Miniature Bamboo Privacy Screen along Back-Right Rim */}
            <group position={[0.78, 0, -0.68]} rotation={[0, -0.65, 0]}>
              {[-0.44, -0.22, 0, 0.22, 0.44].map((xOff, i) => (
                <mesh key={i} position={[xOff, 0.46, 0]}>
                  <cylinderGeometry args={[0.042, 0.048, 0.92, 8]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? '#9ED696' : '#8CC986'}
                    roughness={0.38}
                  />
                </mesh>
              ))}
              {/* Horizontal bamboo tie rails */}
              {[0.24, 0.68].map((yOff, i) => (
                <mesh key={i} position={[0, yOff, 0.03]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.022, 0.022, 1.02, 7]} />
                  <meshStandardMaterial color="#DFC48E" roughness={0.4} />
                </mesh>
              ))}
              {/* Warm Onsen Paper Lantern */}
              <group position={[-0.56, 0.68, 0.14]}>
                <mesh position={[0, -0.34, 0]}>
                  <cylinderGeometry args={[0.024, 0.03, 0.68, 7]} />
                  <meshStandardMaterial color="#B98A62" roughness={0.44} />
                </mesh>
                <mesh position={[0, 0.06, 0]} scale={[1, 1.2, 1]}>
                  <sphereGeometry args={[0.095, 10, 8]} />
                  <meshStandardMaterial
                    color="#FFF1C2"
                    emissive="#FFCE73"
                    emissiveIntensity={0.68}
                    roughness={0.24}
                  />
                </mesh>
              </group>
            </group>

            {/* Cute Floating Wooden Bath Bucket Accent */}
            <group position={[-0.62, 0.05, 0.56]}>
              <mesh position={[0, 0.04, 0]}>
                <cylinderGeometry args={[0.1, 0.085, 0.09, 10]} />
                <meshStandardMaterial color="#E6C29A" roughness={0.4} />
              </mesh>
              <mesh position={[0, 0.095, 0]}>
                <sphereGeometry args={[0.042, 8, 8]} />
                <meshStandardMaterial color="#FFE37A" roughness={0.3} />
              </mesh>
            </group>
          </group>

          {/* 2 Tappable Soak Spots (hotspring-left & hotspring-right) */}
          <mesh
            position={[soakLeft[0], 0.12, soakLeft[2]]}
            onPointerDown={drag.onPointerDown}
            onClick={(e) => handleSoakTap('hotspring-left', e)}
          >
            <cylinderGeometry args={[0.36, 0.36, 0.34, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
          <mesh
            position={[soakRight[0], 0.12, soakRight[2]]}
            onPointerDown={drag.onPointerDown}
            onClick={(e) => handleSoakTap('hotspring-right', e)}
          >
            <cylinderGeometry args={[0.36, 0.36, 0.34, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* ───────────────────────── 6. CAFÉ & STARGAZING DECK ISLET (SOUTHWEST) ───────────────────────── */

const CAFE_ISLET_CENTER: [number, number] = [-7.95, 3.6];
const SW_BRIDGE_MID: [number, number] = [-6.25, 3.0];
const SW_BRIDGE_ROT_Y = Math.atan2(0.25, 0.7); // Aligns local +X to [-5.55, 2.75] and -X to [-6.95, 3.25]

function CafeDeckIslet({
  palette,
  unlocked,
  soundEnabled,
  onUnlock,
  onOpenCafe,
  onWalkTo,
}: {
  palette: IslandPalette;
  unlocked: boolean;
  soundEnabled: boolean;
  onUnlock: () => boolean;
  onOpenCafe: () => void;
  onWalkTo: (target: [number, number, number]) => void;
}) {
  const drag = useMemo(() => createDragChecker(), []);
  const foamRef = useRef<THREE.Mesh>(null);
  const bulbRef = useRef<THREE.Mesh>(null);

  const isletCfg = useMemo(
    () => ISLET_CONFIGS.find((c) => c.id === 'cafe-deck'),
    []
  );

  const bridgePlanks = useMemo(() => {
    const count = 8;
    const halfLen = 0.74;
    return Array.from({ length: count }, (_, i) => {
      const frac = i / (count - 1);
      const lx = -halfLen + frac * (halfLen * 2);
      const y = 0.03 + Math.sin(frac * Math.PI) * 0.075;
      return { lx, y, color: i % 2 === 0 ? '#DFB68E' : '#E8C29C' };
    });
  }, []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (foamRef.current) {
      const p = 1 + Math.sin(t * 1.35 + 2.1) * 0.02;
      foamRef.current.scale.set(p, p, 1);
    }
    if (bulbRef.current) {
      const mat = bulbRef.current.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.65 + Math.sin(t * 2.5) * 0.18;
    }
  });

  const handleBarrierTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    onUnlock();
  };

  const handleBridgeClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    if (!unlocked) {
      playCozyChime(soundEnabled);
      onUnlock();
      return;
    }
    onWalkTo([e.point.x, 0, e.point.z]);
  };

  const handleIsletGroundClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    if (!unlocked) {
      playCozyChime(soundEnabled);
      onUnlock();
      return;
    }
    let x = e.point.x;
    let z = e.point.z;
    const dx = x - CAFE_ISLET_CENTER[0];
    const dz = z - CAFE_ISLET_CENTER[1];
    const dist = Math.hypot(dx, dz);
    if (dist > 1.48) {
      x = CAFE_ISLET_CENTER[0] + (dx / dist) * 1.48;
      z = CAFE_ISLET_CENTER[1] + (dz / dist) * 1.48;
    }
    // Gently nudge clear of Mini Café Stall footprint around (-8.48, 3.15)
    const dCafe = Math.hypot(x + 8.48, z - 3.15);
    if (dCafe < 0.72) {
      const nx = dCafe > 0.001 ? (x + 8.48) / dCafe : 0.7;
      const nz = dCafe > 0.001 ? (z - 3.15) / dCafe : 0.7;
      x = -8.48 + nx * 0.72;
      z = 3.15 + nz * 0.72;
    }
    onWalkTo([x, 0, z]);
  };

  const handleCafeTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    onWalkTo([-7.92, 0, 3.68]);
    onOpenCafe();
  };

  const handleTelescopeTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    onWalkTo([-7.65, 0, 3.98]);
  };

  return (
    <group name={isletCfg?.name ?? 'Café & Stargazing Deck'}>
      {/* Soft Ocean Foam Ring */}
      <mesh
        ref={foamRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[CAFE_ISLET_CENTER[0], -0.39, CAFE_ISLET_CENTER[1]]}
      >
        <ringGeometry args={[2.08, 2.3, 36]} />
        <meshBasicMaterial color={palette.waterFoam} transparent opacity={0.76} />
      </mesh>

      {/* Sandy Beach Rim (radius 2.05) */}
      <mesh position={[CAFE_ISLET_CENTER[0], -0.34, CAFE_ISLET_CENTER[1]]}>
        <cylinderGeometry args={[2.05, 2.24, 0.34, 32]} />
        <meshStandardMaterial color={palette.sand} roughness={0.42} />
      </mesh>

      {/* Rounded Pastel Deck Islet Plateau (radius 1.7, top flush at y=0.01) */}
      <mesh
        position={[CAFE_ISLET_CENTER[0], -0.14, CAFE_ISLET_CENTER[1]]}
        onPointerDown={drag.onPointerDown}
        onClick={handleIsletGroundClick}
      >
        <cylinderGeometry args={[1.7, 1.9, 0.3, 32]} />
        <meshStandardMaterial color={palette.grass} roughness={0.38} />
      </mesh>

      {/* Wooden Bridge spanning from Main Shore [-5.55, 2.75] to Islet [-6.95, 3.25] */}
      <group
        position={[SW_BRIDGE_MID[0], 0, SW_BRIDGE_MID[1]]}
        rotation={[0, SW_BRIDGE_ROT_Y, 0]}
        onPointerDown={drag.onPointerDown}
        onClick={handleBridgeClick}
      >
        {bridgePlanks.map((pl, idx) => (
          <mesh key={idx} position={[pl.lx, pl.y, 0]}>
            <boxGeometry args={[0.17, 0.055, 0.92]} />
            <meshStandardMaterial color={pl.color} roughness={0.42} />
          </mesh>
        ))}

        {/* Wooden Support Pilings */}
        {[-0.5, 0, 0.5].map((px, idx) => (
          <group key={`pil-${idx}`}>
            {[-0.4, 0.4].map((zOff, sIdx) => (
              <mesh key={sIdx} position={[px, -0.2, zOff]}>
                <cylinderGeometry args={[0.055, 0.065, 0.58, 8]} />
                <meshStandardMaterial color="#C29570" roughness={0.46} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Side Rail Posts */}
        {[-0.68, 0, 0.68].map((px, idx) => (
          <group key={`rp-${idx}`}>
            {[-0.44, 0.44].map((zOff, sIdx) => (
              <group key={sIdx} position={[px, 0.05, zOff]}>
                <mesh position={[0, 0.18, 0]}>
                  <cylinderGeometry args={[0.032, 0.038, 0.36, 8]} />
                  <meshStandardMaterial color="#C89B74" roughness={0.44} />
                </mesh>
                <mesh position={[0, 0.38, 0]}>
                  <sphereGeometry args={[0.044, 8, 8]} />
                  <meshStandardMaterial color="#FFF6EA" roughness={0.32} />
                </mesh>
              </group>
            ))}
          </group>
        ))}

        {/* Locked State: Rope Barrier + Pastel Signpost at Main Shore Entrance (local x = +0.72) */}
        {!unlocked && (
          <group
            position={[0.72, 0.02, 0]}
            onPointerDown={drag.onPointerDown}
            onClick={handleBarrierTap}
          >
            {[-0.42, 0.42].map((zOff, i) => (
              <group key={i} position={[0, 0, zOff]}>
                <mesh position={[0, 0.26, 0]}>
                  <cylinderGeometry args={[0.045, 0.052, 0.52, 8]} />
                  <meshStandardMaterial color="#C5936B" roughness={0.44} />
                </mesh>
                <mesh position={[0, 0.54, 0]}>
                  <sphereGeometry args={[0.058, 8, 8]} />
                  <meshStandardMaterial color="#FFE29A" roughness={0.3} />
                </mesh>
              </group>
            ))}
            <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.026, 0.026, 0.84, 8]} />
              <meshStandardMaterial color="#FF9AB8" roughness={0.36} />
            </mesh>
            <mesh position={[0, 0.21, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.84, 8]} />
              <meshStandardMaterial color="#FFF5E6" roughness={0.38} />
            </mesh>
            <group position={[0.08, 0.52, 0]} rotation={[0, Math.PI / 2, 0]}>
              <mesh>
                <boxGeometry args={[0.62, 0.34, 0.055]} />
                <meshStandardMaterial color="#FFF6E8" roughness={0.34} />
              </mesh>
              <mesh position={[0, 0, 0.032]}>
                <boxGeometry args={[0.52, 0.24, 0.015]} />
                <meshStandardMaterial color="#FFB8D2" roughness={0.32} />
              </mesh>
              <mesh position={[0, 0.22, 0]}>
                <octahedronGeometry args={[0.075, 0]} />
                <meshStandardMaterial
                  color="#FFE47D"
                  emissive="#FFCF52"
                  emissiveIntensity={0.65}
                  roughness={0.22}
                />
              </mesh>
            </group>
            <mesh position={[0, 0.42, 0]}>
              <boxGeometry args={[0.7, 0.95, 1.15]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
          </group>
        )}

        {/* Clickable bridge deck collider */}
        <mesh position={[0, 0.16, 0]}>
          <boxGeometry args={[1.6, 0.34, 1.05]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Unlocked State: Honey-Wood Stargazing Deck + Mini Café Stall + Brass Telescope */}
      {unlocked && (
        <group>
          {/* Warm Honey-Wood Round Deck Inlay */}
          <mesh
            position={[CAFE_ISLET_CENTER[0], 0.022, CAFE_ISLET_CENTER[1]]}
            onPointerDown={drag.onPointerDown}
            onClick={handleIsletGroundClick}
          >
            <cylinderGeometry args={[1.38, 1.44, 0.03, 24]} />
            <meshStandardMaterial color="#F2D7B6" roughness={0.4} />
          </mesh>

          {/* Adorable Pastel Mini Café Stall (tappable to open Café Sheet!) */}
          <group
            position={[-8.48, 0.038, 3.15]}
            rotation={[0, 0.65, 0]}
            onPointerDown={drag.onPointerDown}
            onClick={handleCafeTap}
          >
            {/* Cream-wood counter body */}
            <mesh position={[0, 0.24, 0]}>
              <boxGeometry args={[0.98, 0.48, 0.46]} />
              <meshStandardMaterial color="#FFF5E8" roughness={0.36} />
            </mesh>
            {/* Pastel berry-pink recessed front decorative panel */}
            <mesh position={[0, 0.22, 0.236]}>
              <boxGeometry args={[0.82, 0.32, 0.016]} />
              <meshStandardMaterial color="#FFD2E4" roughness={0.34} />
            </mesh>
            {/* Honey-oak countertop slab */}
            <mesh position={[0, 0.495, 0.02]}>
              <boxGeometry args={[1.08, 0.06, 0.56]} />
              <meshStandardMaterial color="#DFBA94" roughness={0.38} />
            </mesh>

            {/* 2 Slender Cream Support Posts */}
            {[-0.44, 0.44].map((xOff, i) => (
              <mesh key={i} position={[xOff, 0.86, -0.14]}>
                <cylinderGeometry args={[0.032, 0.036, 0.74, 8]} />
                <meshStandardMaterial color="#FFF8F0" roughness={0.34} />
              </mesh>
            ))}

            {/* Striped Berry-and-Cream Tilted Awning */}
            <group position={[0, 1.24, 0.06]} rotation={[0.26, 0, 0]}>
              {[-0.45, -0.27, -0.09, 0.09, 0.27, 0.45].map((xOff, i) => (
                <mesh key={i} position={[xOff, 0, 0]}>
                  <boxGeometry args={[0.18, 0.05, 0.68]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? '#F488B2' : '#FFFDF9'}
                    roughness={0.34}
                  />
                </mesh>
              ))}
              {/* Cute Scalloped Awning Front Beads */}
              {[-0.45, -0.27, -0.09, 0.09, 0.27, 0.45].map((xOff, i) => (
                <mesh key={`sc-${i}`} position={[xOff, -0.035, 0.33]}>
                  <sphereGeometry args={[0.068, 8, 6]} />
                  <meshStandardMaterial
                    color={i % 2 === 0 ? '#F488B2' : '#FFFDF9'}
                    roughness={0.34}
                  />
                </mesh>
              ))}
            </group>

            {/* Hanging Warm Fairy Bulb under Awning */}
            <mesh ref={bulbRef} position={[0, 1.09, 0.16]}>
              <sphereGeometry args={[0.052, 8, 8]} />
              <meshStandardMaterial
                color="#FFF4C2"
                emissive="#FFD86B"
                emissiveIntensity={0.75}
                roughness={0.2}
              />
            </mesh>

            {/* Miniature Coffee Cups & Cloudberry Jam Jar on Countertop */}
            <group position={[-0.24, 0.525, 0.08]}>
              <mesh position={[0, 0.045, 0]}>
                <cylinderGeometry args={[0.046, 0.038, 0.09, 10]} />
                <meshStandardMaterial color="#FFFDF9" roughness={0.26} />
              </mesh>
              <mesh position={[0.12, 0.04, 0.04]}>
                <cylinderGeometry args={[0.044, 0.036, 0.08, 10]} />
                <meshStandardMaterial color="#C8EED6" roughness={0.26} />
              </mesh>
            </group>
            {/* Cloudberry Jam Jar with Red-Pink Lid */}
            <group position={[0.24, 0.525, 0.06]}>
              <mesh position={[0, 0.055, 0]}>
                <cylinderGeometry args={[0.056, 0.058, 0.11, 10]} />
                <meshStandardMaterial color="#FF88B0" roughness={0.24} />
              </mesh>
              <mesh position={[0, 0.12, 0]}>
                <cylinderGeometry args={[0.064, 0.064, 0.028, 10]} />
                <meshStandardMaterial color="#FFF4E6" roughness={0.32} />
              </mesh>
            </group>

            {/* Generous invisible mobile tap target */}
            <mesh position={[0, 0.68, 0.08]}>
              <boxGeometry args={[1.28, 1.4, 0.92]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
          </group>

          {/* Cute Brass-and-Cream Stargazing Telescope on Tripod */}
          <group
            position={[-7.32, 0.038, 4.18]}
            rotation={[0, 0.82, 0]}
            onPointerDown={drag.onPointerDown}
            onClick={handleTelescopeTap}
          >
            {/* 3 Angled Wooden Tripod Legs grounded cleanly on deck */}
            {[0, 1, 2].map((i) => {
              const a = (i / 3) * Math.PI * 2;
              return (
                <group key={i} rotation={[0, a, 0]}>
                  <mesh position={[0, 0.28, 0.11]} rotation={[-0.36, 0, 0]}>
                    <cylinderGeometry args={[0.018, 0.022, 0.6, 7]} />
                    <meshStandardMaterial color="#C5936A" roughness={0.42} />
                  </mesh>
                </group>
              );
            })}
            {/* Brass Tripod Mount Collar */}
            <mesh position={[0, 0.56, 0]}>
              <cylinderGeometry args={[0.052, 0.058, 0.08, 10]} />
              <meshStandardMaterial color="#E6BE70" roughness={0.28} metalness={0.22} />
            </mesh>
            {/* Tilted Cream Optical Tube with Brass Trim Rings */}
            <group position={[0, 0.66, 0]} rotation={[-0.45, 0, 0]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.068, 0.048, 0.66, 12]} />
                <meshStandardMaterial color="#FFF8EE" roughness={0.3} />
              </mesh>
              {/* Front brass lens hood */}
              <mesh position={[0, 0, 0.31]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.078, 0.072, 0.12, 12]} />
                <meshStandardMaterial color="#E6BE70" roughness={0.25} metalness={0.26} />
              </mesh>
              {/* Twinkling sky-blue glass lens */}
              <mesh position={[0, 0, 0.372]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.064, 0.064, 0.012, 12]} />
                <meshStandardMaterial
                  color="#9ED8FF"
                  emissive="#6AC2FF"
                  emissiveIntensity={0.38}
                  roughness={0.14}
                />
              </mesh>
              {/* Brass Eyepiece */}
              <mesh position={[0, 0, -0.37]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.026, 0.032, 0.1, 8]} />
                <meshStandardMaterial color="#D9AE5B" roughness={0.28} metalness={0.22} />
              </mesh>
            </group>

            {/* Generous invisible tap target */}
            <mesh position={[0, 0.48, 0]}>
              <cylinderGeometry args={[0.42, 0.42, 0.96, 8]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
          </group>
        </group>
      )}
    </group>
  );
}
