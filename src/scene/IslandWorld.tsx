import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { ISLANDS } from '../data/catalog';
import { isMailboxMessageForRole, useGameStore } from '../store/useGameStore';
import type { IslandPalette, TimeOfDay } from '../types/game';
import { playCozyChime } from '../utils/sound';
import { ISLAND_HILLS, IslandLandmarks, getIslandSurfaceY } from './IslandLandmarks';
import { IslandWildlife } from './IslandWildlife';
import { IslandExpansions } from './IslandExpansions';
import { IslandHomeExpansions } from './IslandHomeExpansions';
import { resolveTimeOfDay } from './SkyWeather';

interface TreePlacement {
  x: number;
  z: number;
  scale: number;
  colorKey: 'treeA' | 'treeB' | 'treeC';
  phase: number;
}

const PUFFY_TREE_PLACEMENTS: TreePlacement[] = [
  { x: -4.35, z: -1.25, scale: 1.02, colorKey: 'treeA', phase: 0.2 },
  { x: -4.05, z: -3.55, scale: 1.05, colorKey: 'treeB', phase: 1.1 },
  { x: 1.85, z: -4.05, scale: 1.12, colorKey: 'treeB', phase: 2.3 },
  { x: 4.65, z: -1.75, scale: 0.98, colorKey: 'treeA', phase: 3.1 },
  { x: 4.95, z: 0.45, scale: 0.9, colorKey: 'treeC', phase: 4.0 },
  { x: -3.95, z: 1.55, scale: 0.88, colorKey: 'treeC', phase: 5.2 },
];

const TIERED_TREE_PLACEMENTS: TreePlacement[] = [
  { x: -2.55, z: -4.45, scale: 1.1, colorKey: 'treeC', phase: 0.7 },
  { x: 3.55, z: -3.55, scale: 1.16, colorKey: 'treeA', phase: 2.0 },
  { x: -5.15, z: 0.45, scale: 1.02, colorKey: 'treeB', phase: 3.6 },
];

const COBBLESTONES: { pos: [number, number]; scale: [number, number]; rot: number }[] = [
  { pos: [-1.1, -0.55], scale: [0.34, 0.25], rot: 0.15 },
  { pos: [-0.82, -0.05], scale: [0.31, 0.24], rot: -0.2 },
  { pos: [-0.45, 0.42], scale: [0.35, 0.26], rot: 0.28 },
  { pos: [-0.05, 0.92], scale: [0.34, 0.25], rot: -0.1 },
  { pos: [0.38, 1.42], scale: [0.32, 0.24], rot: 0.35 },
  { pos: [0.76, 1.95], scale: [0.36, 0.26], rot: -0.22 },
  { pos: [1.18, 2.48], scale: [0.32, 0.24], rot: 0.18 },
  { pos: [1.55, 3.02], scale: [0.34, 0.25], rot: -0.12 },
  { pos: [1.88, 3.56], scale: [0.33, 0.25], rot: 0.24 },
  { pos: [2.18, 4.12], scale: [0.35, 0.26], rot: -0.18 },
  { pos: [2.46, 4.66], scale: [0.33, 0.24], rot: 0.16 },
  { pos: [2.68, 5.18], scale: [0.35, 0.25], rot: -0.1 },
];

const FLOWER_SPOTS: { pos: [number, number, number]; colorIdx: 0 | 1 | 2; scale: number }[] = [
  { pos: [-2.4, 0.04, 1.2], colorIdx: 0, scale: 1.0 },
  { pos: [-2.05, 0.04, 1.55], colorIdx: 1, scale: 0.85 },
  { pos: [-1.85, 0.04, 0.95], colorIdx: 2, scale: 0.9 },
  { pos: [2.35, 0.04, 0.65], colorIdx: 0, scale: 1.02 },
  { pos: [2.45, 0.04, 1.15], colorIdx: 2, scale: 0.85 },
  { pos: [1.85, 0.04, 1.35], colorIdx: 1, scale: 0.95 },
  { pos: [0.65, 0.04, -1.65], colorIdx: 0, scale: 0.92 },
  { pos: [0.95, 0.04, -1.85], colorIdx: 1, scale: 0.88 },
  { pos: [-0.35, 0.04, 2.75], colorIdx: 2, scale: 0.95 },
  { pos: [-0.72, 0.04, 2.48], colorIdx: 0, scale: 0.82 },
  { pos: [2.85, 0.04, -0.65], colorIdx: 1, scale: 0.9 },
  { pos: [-2.8, 0.04, -0.45], colorIdx: 2, scale: 0.9 },
];

const STARLIGHT_LANTERN_SPOTS: [number, number, number][] = [
  [-1.65, 0.02, 0.42],
  [1.35, 0.02, 1.78],
  [2.52, 0.02, 3.68],
  [-1.55, 0.02, 2.15],
];

const LAGOON_STAR_ORBS: { pos: [number, number, number]; color: string; phase: number }[] = [
  { pos: [-6.8, 0.18, 5.2], color: '#FFE89E', phase: 0.3 },
  { pos: [7.2, 0.22, 4.2], color: '#B4F2FF', phase: 1.4 },
  { pos: [7.9, 0.2, -2.9], color: '#FFE89E', phase: 2.6 },
  { pos: [-7.7, 0.25, -3.5], color: '#F6C2FF', phase: 3.8 },
  { pos: [0.3, 0.16, 8.3], color: '#B4F2FF', phase: 4.7 },
  { pos: [-3.6, 0.22, 7.6], color: '#FFE89E', phase: 5.5 },
];

export function IslandWorld({ tod: todProp }: { tod?: TimeOfDay } = {}) {
  const activeIslandId = useGameStore((s) => s.activeIslandId);
  const setAvatarTarget = useGameStore((s) => s.setAvatarTarget);
  const walkMarker = useGameStore((s) => s.walkMarker);
  const mailboxMessages = useGameStore((s) => s.mailboxMessages);
  const enterCottage = useGameStore((s) => s.enterCottage);
  const setMailboxOpen = useGameStore((s) => s.setMailboxOpen);
  const setMysteryModalOpen = useGameStore((s) => s.setMysteryModalOpen);
  const startFishing = useGameStore((s) => s.startFishing);
  const unlockedIslets = useGameStore((s) => s.worldState.unlockedIslets);
  const timeOfDayMode = useGameStore((s) => s.timeOfDayMode);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const syncMode = useGameStore((s) => s.syncMode);
  const userRole = useGameStore((s) => s.userRole);
  const localPersonaRole = useGameStore((s) => s.localPersonaRole);

  const tod: TimeOfDay = todProp ?? resolveTimeOfDay(timeOfDayMode);

  const activeRole = syncMode === 'supabase' ? userRole : localPersonaRole;

  const hasUnreadMail = useMemo(
    () => mailboxMessages.some((m) => !m.claimed && isMailboxMessageForRole(m, activeRole)),
    [mailboxMessages, activeRole]
  );

  const island = useMemo(
    () => ISLANDS.find((i) => i.id === activeIslandId) ?? ISLANDS[0],
    [activeIslandId]
  );
  const palette = island.palette;

  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const foamRef = useRef<THREE.Mesh>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);
  const smokeGroupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (foamRef.current) {
      const pulse = 1 + Math.sin(t * 1.4) * 0.018;
      foamRef.current.scale.set(pulse, pulse, 1);
    }
    if (cloudGroupRef.current) {
      cloudGroupRef.current.children.forEach((cloud, i) => {
        cloud.position.x = Math.sin(t * 0.14 + i * 2.1) * 5.8;
        cloud.position.y = 4.6 + Math.sin(t * 0.6 + i) * 0.18 + (i % 2) * 0.65;
      });
    }
    if (smokeGroupRef.current) {
      smokeGroupRef.current.children.forEach((puff, i) => {
        const cycle = (t * 0.45 + i * 0.33) % 1;
        puff.position.y = cycle * 0.95;
        puff.position.x = Math.sin(cycle * Math.PI * 2 + i) * 0.09;
        const s = 0.06 + Math.sin(cycle * Math.PI) * 0.09;
        puff.scale.setScalar(Math.max(0.01, s));
      });
    }
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    pointerDownPos.current = { x: e.clientX, y: e.clientY };
  };

  const isDragGesture = (e: ThreeEvent<MouseEvent>): boolean => {
    if (!pointerDownPos.current) return false;
    const moved = Math.hypot(
      e.clientX - pointerDownPos.current.x,
      e.clientY - pointerDownPos.current.y
    );
    return moved > 14; // Was an orbit/pan gesture, not a tap
  };

  const handleEnterCottageTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isDragGesture(e)) return;
    playCozyChime(soundEnabled);
    enterCottage();
  };

  const handleMailboxTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isDragGesture(e)) return;
    playCozyChime(soundEnabled);
    setMailboxOpen(true);
  };

  const handlePierTipTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isDragGesture(e)) return;
    playCozyChime(soundEnabled);
    startFishing();
  };

  const handleVoyageBoatTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isDragGesture(e)) return;
    playCozyChime(soundEnabled);
    setAvatarTarget([2.85, 0, 5.45]);
    setMysteryModalOpen(true);
  };

  const handleGroundClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isDragGesture(e)) return;

    let x = e.point.x;
    let z = e.point.z;

    const nearEastBridge =
      unlockedIslets.includes('hot-spring') && x > 4.95 && Math.abs(z + 0.55) < 0.85;
    const nearSwBridge =
      unlockedIslets.includes('cafe-deck') && x < -4.65 && z > 1.95 && z < 3.45;
    const nearNorthTrail =
      unlockedIslets.includes('north-overlook') && z < -4.9 && Math.abs(x - 0.55) < 0.95;
    const nearWestBridge =
      unlockedIslets.includes('west-lighthouse') && x < -4.9 && Math.abs(z + 0.38) < 0.85;

    // Keep within expanded walkable island circle (allowing smooth step-on to unlocked bridges/trails)
    const maxRadius =
      nearEastBridge || nearSwBridge || nearNorthTrail || nearWestBridge ? 6.2 : 5.45;
    const distFromCenter = Math.hypot(x, z);
    if (distFromCenter > maxRadius) {
      x = (x / distFromCenter) * maxRadius;
      z = (z / distFromCenter) * maxRadius;
    }

    // Gently nudge outside cottage footprint around (-1.55, -2.0)
    const cx = -1.55;
    const cz = -2.0;
    const dc = Math.hypot(x - cx, z - cz);
    if (dc < 1.6) {
      const nx = dc > 0.001 ? (x - cx) / dc : 0.4;
      const nz = dc > 0.001 ? (z - cz) / dc : 0.9;
      x = cx + nx * 1.6;
      z = cz + nz * 1.6;
    }

    // Gently nudge outside Lily-Pad Pond around (3.45, 2.05)
    const px = 3.45;
    const pz = 2.05;
    const dp = Math.hypot(x - px, z - pz);
    if (dp < 1.35) {
      const nx = dp > 0.001 ? (x - px) / dp : -0.85;
      const nz = dp > 0.001 ? (z - pz) / dp : -0.52;
      x = px + nx * 1.35;
      z = pz + nz * 1.35;
    }

    // Keep out of steep rounded hills (where trees sit!) unless stepping onto an unlocked bridge/trail
    if (!nearEastBridge && !nearSwBridge && !nearNorthTrail && !nearWestBridge) {
      for (const hill of ISLAND_HILLS) {
        const hx = hill.position[0];
        const hz = hill.position[2];
        const rx = hill.scale[0] + 0.15;
        const rz = hill.scale[2] + 0.15;
        const dx = (x - hx) / rx;
        const dz = (z - hz) / rz;
        const u = dx * dx + dz * dz;
        if (u < 1) {
          const len = Math.sqrt(u);
          // Push smoothly toward the open meadow edge outside the hill
          const nx = len > 0.001 ? dx / len : -hx / Math.max(0.1, Math.hypot(hx, hz));
          const nz = len > 0.001 ? dz / len : -hz / Math.max(0.1, Math.hypot(hx, hz));
          x = hx + nx * rx * 1.03;
          z = hz + nz * rz * 1.03;
        }
      }

      // Gently nudge clear of tree trunks
      for (const tree of [...PUFFY_TREE_PLACEMENTS, ...TIERED_TREE_PLACEMENTS]) {
        const dt = Math.hypot(x - tree.x, z - tree.z);
        if (dt < 0.62) {
          const nx = dt > 0.001 ? (x - tree.x) / dt : -tree.x / Math.max(0.1, Math.hypot(tree.x, tree.z));
          const nz = dt > 0.001 ? (z - tree.z) / dt : -tree.z / Math.max(0.1, Math.hypot(tree.x, tree.z));
          x = tree.x + nx * 0.62;
          z = tree.z + nz * 0.62;
        }
      }
    }

    // Re-clamp safely within walkable circle after obstacle nudges
    const clampedDist = Math.hypot(x, z);
    if (clampedDist > maxRadius) {
      x = (x / clampedDist) * maxRadius;
      z = (z / clampedDist) * maxRadius;
    }

    setAvatarTarget([x, 0, z]);
  };

  return (
    <group>
      {/* Pastel Ocean Water */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.42, 0]}>
        <circleGeometry args={[70, 48]} />
        <meshStandardMaterial color={palette.water} roughness={0.25} metalness={0.04} />
      </mesh>

      {/* Soft Shore Foam Ring */}
      <mesh ref={foamRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.39, 0]}>
        <ringGeometry args={[7.35, 8.05, 48]} />
        <meshBasicMaterial color={palette.waterFoam} transparent opacity={0.78} />
      </mesh>

      {/* Pastel Sandy Beach Rim */}
      <mesh position={[0, -0.34, 0]}>
        <cylinderGeometry args={[7.15, 7.65, 0.34, 42]} />
        <meshStandardMaterial color={palette.sand} roughness={0.42} />
      </mesh>

      {/* Main Walkable Grassy Island Plateau */}
      <mesh
        position={[0, -0.14, 0]}
        onPointerDown={handlePointerDown}
        onClick={handleGroundClick}
      >
        <cylinderGeometry args={[6.25, 6.75, 0.3, 42]} />
        <meshStandardMaterial color={palette.grass} roughness={0.38} />
      </mesh>

      {/* Rounded Grassy Hills Framing the Back & Sides (tapping walks up to the meadow edge) */}
      {ISLAND_HILLS.map((hill, idx) => (
        <mesh
          key={idx}
          position={hill.position}
          scale={hill.scale}
          onPointerDown={handlePointerDown}
          onClick={handleGroundClick}
        >
          <sphereGeometry args={[1, hill.segments[0], hill.segments[1]]} />
          <meshStandardMaterial color={palette[hill.colorKey]} roughness={0.4} />
        </mesh>
      ))}

      {/* Cobblestone Path */}
      {COBBLESTONES.map((stone, idx) => (
        <mesh
          key={idx}
          position={[stone.pos[0], 0.025, stone.pos[1]]}
          rotation={[0, stone.rot, 0]}
          scale={[stone.scale[0], 0.05, stone.scale[1]]}
        >
          <cylinderGeometry args={[1, 1.08, 1, 10]} />
          <meshStandardMaterial color={palette.cobble} roughness={0.44} />
        </mesh>
      ))}

      {/* Cozy Cottage */}
      <CozyCottage
        palette={palette}
        smokeGroupRef={smokeGroupRef}
        onPointerDown={handlePointerDown}
        onEnterCottage={handleEnterCottageTap}
      />

      {/* Cloud Post Mailbox beside the Cottage Stoop */}
      <CloudPostMailbox
        hasUnreadMail={hasUnreadMail}
        onPointerDown={handlePointerDown}
        onOpenMailbox={handleMailboxTap}
      />

      {/* Puffy Pastel Trees */}
      {PUFFY_TREE_PLACEMENTS.map((tree, idx) => {
        const surfaceY = getIslandSurfaceY(tree.x, tree.z);
        const onHill = surfaceY > 0.05;
        return (
          <PuffyTree
            key={`puffy-${idx}`}
            position={[tree.x, onHill ? surfaceY - 0.12 : surfaceY, tree.z]}
            scale={tree.scale}
            foliageColor={palette[tree.colorKey]}
            trunkColor={palette.trunk}
            phase={tree.phase}
            showShadow={!onHill}
          />
        );
      })}

      {/* Tall Tiered Pastel Cypress / Sugar-Pine Trees for Lush Skyline Variety */}
      {TIERED_TREE_PLACEMENTS.map((tree, idx) => {
        const surfaceY = getIslandSurfaceY(tree.x, tree.z);
        const onHill = surfaceY > 0.05;
        return (
          <TallTieredTree
            key={`tiered-${idx}`}
            position={[tree.x, onHill ? surfaceY - 0.14 : surfaceY, tree.z]}
            scale={tree.scale}
            foliageColor={palette[tree.colorKey]}
            trunkColor={palette.trunk}
            phase={tree.phase}
            showShadow={!onHill}
          />
        );
      })}

      {/* Tiny Pastel Flowers */}
      {FLOWER_SPOTS.map((fl, idx) => (
        <TinyFlower
          key={idx}
          position={fl.pos}
          petalColor={palette.flowerColors[fl.colorIdx]}
          scale={fl.scale}
        />
      ))}

      {/* Island-Specific Subtle Accent Props */}
      {activeIslandId === 'starlight-lagoon' && <StarlightLagoonAccents />}
      {activeIslandId === 'matcha-meadow' && <MatchaMeadowAccents />}

      {/* Rich Phase 5 Landscape Landmarks (Pond, Bridge, Picnic Nook, Fence, Beach Props & Flavor) */}
      <IslandLandmarks islandId={activeIslandId} palette={palette} />

      {/* Living Island Wildlife (Butterflies, Birds, Squirrel, Pond Duck, Sailboat & Ambient Particles) */}
      <IslandWildlife islandId={activeIslandId} palette={palette} />

      {/* Phase 7 Interactive World Expansions (Garden Bed, Daily Foraging, Sit Spots, Fishing Bobber, Bridge Islets) */}
      <IslandExpansions islandId={activeIslandId} palette={palette} />

      {/* Phase 9 Permanent Home Expansions (North Blossom Waterfall, West Lighthouse Cove) & Outdoor Decor */}
      <IslandHomeExpansions palette={palette} tod={tod} />

      {/* Cute Wooden Pier on Expanded Front-Right Beach projecting cleanly into open water */}
      <group position={[2.85, -0.12, 5.55]} rotation={[0, 0.47, 0]}>
        {[0, 0.38, 0.76, 1.14, 1.52, 1.9, 2.28].map((zOff, i) => (
          <mesh key={i} position={[0, 0, zOff]}>
            <boxGeometry args={[1.18, 0.08, 0.3]} />
            <meshStandardMaterial color="#DFBA98" roughness={0.44} />
          </mesh>
        ))}
        {/* Side support stringers under the planks */}
        {[-0.46, 0.46].map((xOff, i) => (
          <mesh key={`str-${i}`} position={[xOff, -0.065, 1.14]}>
            <boxGeometry args={[0.09, 0.07, 2.32]} />
            <meshStandardMaterial color="#C89F7B" roughness={0.45} />
          </mesh>
        ))}
        {[
          [-0.5, -0.26, 0.12],
          [0.5, -0.26, 0.12],
          [-0.5, -0.26, 0.82],
          [0.5, -0.26, 0.82],
          [-0.5, -0.26, 1.52],
          [0.5, -0.26, 1.52],
          [-0.5, -0.26, 2.22],
          [0.5, -0.26, 2.22],
        ].map((p, i) => (
          <mesh key={i} position={p as [number, number, number]}>
            <cylinderGeometry args={[0.072, 0.082, 0.52, 8]} />
            <meshStandardMaterial color="#C59C79" roughness={0.46} />
          </mesh>
        ))}
        {/* Cute end mooring bollards at the outer pier tip */}
        {[-0.5, 0.5].map((xOff, i) => (
          <group key={`bollard-${i}`} position={[xOff, 0.04, 2.22]}>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.062, 0.07, 0.2, 8]} />
              <meshStandardMaterial color="#C59C79" roughness={0.44} />
            </mesh>
            <mesh position={[0, 0.21, 0]}>
              <sphereGeometry args={[0.066, 8, 8]} />
              <meshStandardMaterial color="#FFF4E6" roughness={0.34} />
            </mesh>
          </group>
        ))}
        {/* Generous tappable fishing target at outer wooden pier tip */}
        <mesh
          position={[0, 0.26, 1.98]}
          onPointerDown={handlePointerDown}
          onClick={handlePierTipTap}
        >
          <boxGeometry args={[1.42, 0.65, 1.15]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Moored Pastel Voyage Sailboat beside Pier Tip (tap to open Mystery Island Voyages!) */}
      <VoyageSailboat
        palette={palette}
        tod={tod}
        onPointerDown={handlePointerDown}
        onBoardVoyage={handleVoyageBoatTap}
      />

      {/* Tap-to-Walk Ground Ring Feedback */}
      {walkMarker && <WalkRipple x={walkMarker.x} z={walkMarker.z} nonce={walkMarker.nonce} />}

      {/* Drifting Pastel Sky Clouds */}
      <group ref={cloudGroupRef}>
        {[-5.5, -1.8, 2.4, 5.2].map((z, idx) => (
          <group key={idx} position={[0, 4.8, -6.5 + (idx % 2) * 2.2]}>
            <mesh position={[0, 0, z * 0.2]}>
              <sphereGeometry args={[0.62, 12, 12]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.85} />
            </mesh>
            <mesh position={[-0.52, -0.08, z * 0.2]}>
              <sphereGeometry args={[0.44, 12, 12]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.85} />
            </mesh>
            <mesh position={[0.52, -0.06, z * 0.2]}>
              <sphereGeometry args={[0.46, 12, 12]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.85} />
            </mesh>
          </group>
        ))}
      </group>
    </group>
  );
}

function StarlightLagoonAccents() {
  const orbsRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (orbsRef.current) {
      orbsRef.current.children.forEach((child, idx) => {
        const orb = LAGOON_STAR_ORBS[idx];
        if (!orb) return;
        child.position.y = orb.pos[1] + Math.sin(t * 1.6 + orb.phase) * 0.14;
        child.rotation.y = t * 0.9 + orb.phase;
      });
    }
  });

  return (
    <group>
      {/* Glowing Starlight Lantern Posts */}
      {STARLIGHT_LANTERN_SPOTS.map((pos, idx) => (
        <group key={idx} position={pos}>
          {/* Slender twilight lantern post */}
          <mesh position={[0, 0.34, 0]}>
            <cylinderGeometry args={[0.032, 0.042, 0.68, 8]} />
            <meshStandardMaterial color="#8A7AA8" roughness={0.4} />
          </mesh>
          {/* Curved lantern cap */}
          <mesh position={[0, 0.72, 0]}>
            <coneGeometry args={[0.14, 0.12, 10]} />
            <meshStandardMaterial color="#7C70D8" roughness={0.32} />
          </mesh>
          {/* Warm glowing starlight orb */}
          <mesh position={[0, 0.6, 0]}>
            <sphereGeometry args={[0.09, 12, 12]} />
            <meshStandardMaterial
              color="#FFF4B8"
              emissive="#FFE380"
              emissiveIntensity={0.85}
              roughness={0.18}
            />
          </mesh>
        </group>
      ))}

      {/* Floating Starlight Lagoon Orbs over water */}
      <group ref={orbsRef}>
        {LAGOON_STAR_ORBS.map((orb, idx) => (
          <mesh key={idx} position={orb.pos}>
            <octahedronGeometry args={[0.13, 0]} />
            <meshStandardMaterial
              color={orb.color}
              emissive={orb.color}
              emissiveIntensity={0.65}
              roughness={0.2}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function MatchaMeadowAccents() {
  return (
    <group>
      {/* Cozy Matcha Tea Table Set on flat grass clearing */}
      <group position={[1.45, 0.02, 0.35]} rotation={[0, -0.45, 0]}>
        {/* Flat garden tatami stone pad */}
        <mesh position={[0, 0.015, 0]}>
          <cylinderGeometry args={[0.72, 0.76, 0.04, 16]} />
          <meshStandardMaterial color="#EDE5D2" roughness={0.46} />
        </mesh>

        {/* Low wooden tea table */}
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.38, 0.4, 0.06, 16]} />
          <meshStandardMaterial color="#C89F78" roughness={0.4} />
        </mesh>
        {[
          [-0.2, 0.11, -0.2],
          [0.2, 0.11, -0.2],
          [-0.2, 0.11, 0.2],
          [0.2, 0.11, 0.2],
        ].map((leg, i) => (
          <mesh key={i} position={leg as [number, number, number]}>
            <cylinderGeometry args={[0.03, 0.034, 0.2, 8]} />
            <meshStandardMaterial color="#B18762" roughness={0.44} />
          </mesh>
        ))}

        {/* Ceramic matcha teapot */}
        <mesh position={[-0.08, 0.32, -0.04]} scale={[1.05, 0.88, 1.05]}>
          <sphereGeometry args={[0.09, 12, 10]} />
          <meshStandardMaterial color="#7FA86E" roughness={0.28} />
        </mesh>
        <mesh position={[-0.08, 0.405, -0.04]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshStandardMaterial color="#FFFBF0" roughness={0.26} />
        </mesh>

        {/* Two tiny cream teacups */}
        <mesh position={[0.13, 0.29, 0.07]}>
          <cylinderGeometry args={[0.045, 0.036, 0.07, 10]} />
          <meshStandardMaterial color="#FFFBF2" roughness={0.26} />
        </mesh>
        <mesh position={[0.05, 0.29, 0.16]}>
          <cylinderGeometry args={[0.045, 0.036, 0.07, 10]} />
          <meshStandardMaterial color="#FFFBF2" roughness={0.26} />
        </mesh>

        {/* Two pastel zabuton cushions */}
        <mesh position={[-0.52, 0.06, 0.02]} scale={[1, 0.42, 1]}>
          <boxGeometry args={[0.3, 0.14, 0.3]} />
          <meshStandardMaterial color="#FFB8CE" roughness={0.38} />
        </mesh>
        <mesh position={[0.52, 0.06, -0.02]} scale={[1, 0.42, 1]}>
          <boxGeometry args={[0.3, 0.14, 0.3]} />
          <meshStandardMaterial color="#FFE8A3" roughness={0.38} />
        </mesh>
      </group>

      {/* Extra stepping stones leading from main path to tea corner */}
      {[
        { pos: [0.52, 0.025, 0.78], scale: [0.25, 0.04, 0.2] },
        { pos: [0.92, 0.025, 0.58], scale: [0.24, 0.04, 0.19] },
      ].map((st, idx) => (
        <mesh
          key={idx}
          position={st.pos as [number, number, number]}
          scale={st.scale as [number, number, number]}
        >
          <cylinderGeometry args={[1, 1.05, 1, 10]} />
          <meshStandardMaterial color="#EAE1CE" roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function CozyCottage({
  palette,
  smokeGroupRef,
  onPointerDown,
  onEnterCottage,
}: {
  palette: IslandPalette;
  smokeGroupRef: React.RefObject<THREE.Group | null>;
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
  onEnterCottage: (e: ThreeEvent<MouseEvent>) => void;
}) {
  return (
    <group position={[-1.55, 0.02, -2.0]} rotation={[0, 0.34, 0]}>
      {/* Soft blob shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[1.48, 24]} />
        <meshBasicMaterial color="#7C5E72" transparent opacity={0.14} depthWrite={false} />
      </mesh>

      {/* Stone foundation base */}
      <mesh position={[0, 0.14, 0]}>
        <cylinderGeometry args={[1.22, 1.28, 0.28, 16]} />
        <meshStandardMaterial color={palette.cobble} roughness={0.42} />
      </mesh>

      {/* Warm cream rounded cottage wall */}
      <mesh position={[0, 0.88, 0]}>
        <cylinderGeometry args={[1.12, 1.18, 1.24, 18]} />
        <meshStandardMaterial color={palette.wall} roughness={0.34} />
      </mesh>

      {/* Cozy pastel cone/dome roof */}
      <mesh position={[0, 1.98, 0]}>
        <coneGeometry args={[1.48, 1.18, 20]} />
        <meshStandardMaterial color={palette.roof} roughness={0.32} />
      </mesh>

      {/* Cream scalloped roof trim */}
      <mesh position={[0, 1.44, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.38, 0.095, 10, 26]} />
        <meshStandardMaterial color={palette.roofTrim} roughness={0.3} />
      </mesh>

      {/* Cute finial on roof peak */}
      <mesh position={[0, 2.58, 0]}>
        <sphereGeometry args={[0.13, 12, 12]} />
        <meshStandardMaterial color="#FFE082" roughness={0.25} />
      </mesh>

      {/* Chimney + animated pastel smoke puffs */}
      <group position={[0.62, 1.95, -0.35]}>
        <mesh>
          <cylinderGeometry args={[0.16, 0.19, 0.62, 10]} />
          <meshStandardMaterial color={palette.wall} roughness={0.38} />
        </mesh>
        <mesh position={[0, 0.31, 0]}>
          <cylinderGeometry args={[0.2, 0.18, 0.1, 10]} />
          <meshStandardMaterial color={palette.roof} roughness={0.35} />
        </mesh>
        <group ref={smokeGroupRef} position={[0, 0.42, 0]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i}>
              <sphereGeometry args={[1, 10, 10]} />
              <meshBasicMaterial color="#FFFDF9" transparent opacity={0.78} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Arched pastel door (tappable to enter cozy cottage!) */}
      <group
        position={[0, 0.62, 1.17]}
        onPointerDown={onPointerDown}
        onClick={onEnterCottage}
      >
        <mesh>
          <boxGeometry args={[0.52, 0.72, 0.2]} />
          <meshStandardMaterial color={palette.door} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.2, 14]} />
          <meshStandardMaterial color={palette.door} roughness={0.3} />
        </mesh>
        {/* Gold doorknob */}
        <mesh position={[0.16, -0.02, 0.12]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshStandardMaterial color="#FFD166" roughness={0.22} metalness={0.18} />
        </mesh>
        {/* Welcome stoop */}
        <mesh position={[0, -0.44, 0.2]}>
          <boxGeometry args={[0.74, 0.14, 0.38]} />
          <meshStandardMaterial color={palette.cobble} roughness={0.42} />
        </mesh>
        {/* Slightly generous invisible mobile tap target over door & stoop */}
        <mesh position={[0, 0.04, 0.16]}>
          <boxGeometry args={[0.92, 1.18, 0.62]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Warm Glowing Round Windows */}
      {[-0.78, 0.78].map((xPos, i) => (
        <group key={i} position={[xPos, 0.92, 0.82]} rotation={[0, xPos < 0 ? -0.62 : 0.62, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.22, 0.22, 0.08, 16]} />
            <meshStandardMaterial color={palette.roofTrim} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.17, 0.17, 0.04, 16]} />
            <meshStandardMaterial
              color="#FFF0B8"
              emissive="#FFE28A"
              emissiveIntensity={0.45}
              roughness={0.2}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CloudPostMailbox({
  hasUnreadMail,
  onPointerDown,
  onOpenMailbox,
}: {
  hasUnreadMail: boolean;
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
  onOpenMailbox: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const boxHeadRef = useRef<THREE.Group>(null);
  const flagRef = useRef<THREE.Group>(null);
  const sparkleRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (boxHeadRef.current) {
      boxHeadRef.current.position.y = hasUnreadMail ? 0.56 + Math.sin(t * 4.2) * 0.028 : 0.56;
      boxHeadRef.current.rotation.z = hasUnreadMail ? Math.sin(t * 3.4) * 0.045 : 0;
    }
    if (flagRef.current) {
      // Flag stands upright with joyful wiggle when unread mail is waiting, rests tilted back otherwise
      flagRef.current.rotation.x = hasUnreadMail
        ? Math.sin(t * 5.2) * 0.14
        : -Math.PI * 0.45;
    }
    if (sparkleRef.current) {
      sparkleRef.current.visible = hasUnreadMail;
      if (hasUnreadMail) {
        sparkleRef.current.position.y = 1.04 + Math.sin(t * 3.8) * 0.065;
        sparkleRef.current.rotation.y = t * 2.2;
        const s = 0.85 + Math.sin(t * 5) * 0.18;
        sparkleRef.current.scale.setScalar(s);
      }
    }
  });

  return (
    <group
      position={[-0.28, 0.02, -0.92]}
      rotation={[0, 0.25, 0]}
      onPointerDown={onPointerDown}
      onClick={onOpenMailbox}
    >
      {/* Soft blob shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <circleGeometry args={[0.28, 16]} />
        <meshBasicMaterial color="#7C5E72" transparent opacity={0.14} depthWrite={false} />
      </mesh>

      {/* Rounded cream wooden mailbox post */}
      <mesh position={[0, 0.28, 0]}>
        <cylinderGeometry args={[0.052, 0.062, 0.56, 10]} />
        <meshStandardMaterial color="#FFF4E6" roughness={0.36} />
      </mesh>
      {/* Cute wooden base collar */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.09, 0.11, 0.08, 10]} />
        <meshStandardMaterial color="#DFBA98" roughness={0.42} />
      </mesh>

      {/* Curved pastel sky-blue & cream mailbox top */}
      <group ref={boxHeadRef} position={[0, 0.56, 0]}>
        {/* Support bracket */}
        <mesh position={[0, -0.02, 0]}>
          <boxGeometry args={[0.24, 0.045, 0.34]} />
          <meshStandardMaterial color="#DFBA98" roughness={0.4} />
        </mesh>
        {/* Lower rectangular body */}
        <mesh position={[0, 0.075, 0]}>
          <boxGeometry args={[0.27, 0.15, 0.4]} />
          <meshStandardMaterial color="#9FD8FF" roughness={0.3} />
        </mesh>
        {/* Curved arched roof */}
        <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.135, 0.135, 0.4, 16, 1, false, Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#9FD8FF" roughness={0.3} />
        </mesh>
        {/* Front cream flap door + little brass pull */}
        <mesh position={[0, 0.08, 0.205]}>
          <boxGeometry args={[0.22, 0.14, 0.024]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.15, 0.205]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.11, 0.11, 0.024, 14, 1, false, Math.PI / 2, Math.PI]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.15, 0.23]}>
          <sphereGeometry args={[0.025, 8, 8]} />
          <meshStandardMaterial color="#FFD166" roughness={0.25} />
        </mesh>

        {/* Cute Berry-Pink Heart Flag on Right Side */}
        <group ref={flagRef} position={[0.155, 0.12, 0.04]}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 0.2, 6]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
          </mesh>
          {/* Low-poly berry-pink heart emblem */}
          <group position={[0.01, 0.22, 0]}>
            <mesh position={[0, 0.015, -0.024]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <meshStandardMaterial color="#E25B8E" roughness={0.28} />
            </mesh>
            <mesh position={[0, 0.015, 0.024]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <meshStandardMaterial color="#E25B8E" roughness={0.28} />
            </mesh>
            <mesh position={[0, -0.022, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.045, 0.068, 6]} />
              <meshStandardMaterial color="#E25B8E" roughness={0.28} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Floating Pastel Sparkle when Unread Mail is Waiting */}
      <mesh ref={sparkleRef} position={[0, 1.04, 0]} visible={hasUnreadMail}>
        <octahedronGeometry args={[0.075, 0]} />
        <meshStandardMaterial
          color="#FFE484"
          emissive="#FFCF5C"
          emissiveIntensity={0.75}
          roughness={0.2}
        />
      </mesh>

      {/* Generous invisible mobile tap target */}
      <mesh position={[0, 0.52, 0]}>
        <boxGeometry args={[0.62, 1.08, 0.68]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

function PuffyTree({
  position,
  scale,
  foliageColor,
  trunkColor,
  phase,
  showShadow = true,
}: {
  position: [number, number, number];
  scale: number;
  foliageColor: string;
  trunkColor: string;
  phase: number;
  showShadow?: boolean;
}) {
  const crownRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!crownRef.current) return;
    const t = state.clock.elapsedTime;
    crownRef.current.rotation.z = Math.sin(t * 1.3 + phase) * 0.04;
    crownRef.current.rotation.x = Math.cos(t * 1.1 + phase) * 0.03;
  });

  return (
    <group position={position} scale={scale}>
      {/* Soft blob shadow on flat ground */}
      {showShadow && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <circleGeometry args={[0.75, 16]} />
          <meshBasicMaterial color="#7C5E72" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      )}

      {/* Rounded trunk */}
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.14, 0.21, 1.1, 10]} />
        <meshStandardMaterial color={trunkColor} roughness={0.45} />
      </mesh>

      {/* Fluffy 4-puff canopy */}
      <group ref={crownRef} position={[0, 1.25, 0]}>
        <mesh position={[0, 0.18, 0]}>
          <sphereGeometry args={[0.62, 16, 14]} />
          <meshStandardMaterial color={foliageColor} roughness={0.34} />
        </mesh>
        <mesh position={[-0.42, -0.05, 0.22]}>
          <sphereGeometry args={[0.45, 14, 12]} />
          <meshStandardMaterial color={foliageColor} roughness={0.34} />
        </mesh>
        <mesh position={[0.44, -0.04, 0.18]}>
          <sphereGeometry args={[0.46, 14, 12]} />
          <meshStandardMaterial color={foliageColor} roughness={0.34} />
        </mesh>
        <mesh position={[0.04, -0.02, -0.38]}>
          <sphereGeometry args={[0.44, 14, 12]} />
          <meshStandardMaterial color={foliageColor} roughness={0.34} />
        </mesh>
      </group>
    </group>
  );
}

function TallTieredTree({
  position,
  scale,
  foliageColor,
  trunkColor,
  phase,
  showShadow = true,
}: {
  position: [number, number, number];
  scale: number;
  foliageColor: string;
  trunkColor: string;
  phase: number;
  showShadow?: boolean;
}) {
  const crownRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!crownRef.current) return;
    const t = state.clock.elapsedTime;
    crownRef.current.rotation.z = Math.sin(t * 1.15 + phase) * 0.032;
    crownRef.current.rotation.x = Math.cos(t * 0.95 + phase) * 0.024;
  });

  return (
    <group position={position} scale={scale}>
      {showShadow && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <circleGeometry args={[0.68, 16]} />
          <meshBasicMaterial color="#7C5E72" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      )}

      {/* Slender warm trunk */}
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.11, 0.17, 0.9, 10]} />
        <meshStandardMaterial color={trunkColor} roughness={0.45} />
      </mesh>

      {/* Soft 3-tier pastel sugar-pine / cypress canopy */}
      <group ref={crownRef} position={[0, 0.78, 0]}>
        <mesh position={[0, 0.36, 0]}>
          <coneGeometry args={[0.66, 0.88, 12]} />
          <meshStandardMaterial color={foliageColor} roughness={0.36} />
        </mesh>
        <mesh position={[0, 0.86, 0]}>
          <coneGeometry args={[0.52, 0.78, 12]} />
          <meshStandardMaterial color={foliageColor} roughness={0.34} />
        </mesh>
        <mesh position={[0, 1.32, 0]}>
          <coneGeometry args={[0.36, 0.66, 12]} />
          <meshStandardMaterial color={foliageColor} roughness={0.32} />
        </mesh>
        <mesh position={[0, 1.64, 0]}>
          <sphereGeometry args={[0.11, 10, 8]} />
          <meshStandardMaterial color={foliageColor} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

function TinyFlower({
  position,
  petalColor,
  scale,
}: {
  position: [number, number, number];
  petalColor: string;
  scale: number;
}) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[0.015, 0.018, 0.12, 6]} />
        <meshStandardMaterial color="#7EC892" roughness={0.4} />
      </mesh>
      <group position={[0, 0.12, 0]} rotation={[0.2, 0, 0]}>
        {[0, 1, 2, 3, 4].map((i) => {
          const angle = (i / 5) * Math.PI * 2;
          return (
            <mesh
              key={i}
              position={[Math.cos(angle) * 0.055, 0, Math.sin(angle) * 0.055]}
              scale={[1, 0.55, 1]}
            >
              <sphereGeometry args={[0.042, 8, 8]} />
              <meshStandardMaterial color={petalColor} roughness={0.3} />
            </mesh>
          );
        })}
        <mesh position={[0, 0.015, 0]}>
          <sphereGeometry args={[0.036, 8, 8]} />
          <meshStandardMaterial color="#FFE169" roughness={0.28} />
        </mesh>
      </group>
    </group>
  );
}

function VoyageSailboat({
  palette,
  tod,
  onPointerDown,
  onBoardVoyage,
}: {
  palette: IslandPalette;
  tod: TimeOfDay;
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
  onBoardVoyage: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const boatRef = useRef<THREE.Group>(null);
  const pennantRef = useRef<THREE.Group>(null);
  const foamRef = useRef<THREE.Mesh>(null);

  const isEvening = tod === 'sunset' || tod === 'night';

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (boatRef.current) {
      boatRef.current.position.y = -0.32 + Math.sin(t * 1.6 + 0.5) * 0.032;
      boatRef.current.rotation.z = Math.sin(t * 1.3 + 0.9) * 0.065;
      boatRef.current.rotation.x = Math.cos(t * 1.15) * 0.04;
      boatRef.current.rotation.y = 0.48 + Math.sin(t * 0.6) * 0.05;
    }
    if (pennantRef.current) {
      pennantRef.current.rotation.y = Math.sin(t * 4.8) * 0.26;
    }
    if (foamRef.current) {
      const s = 1 + Math.sin(t * 1.85 + 0.4) * 0.045;
      foamRef.current.scale.set(s * 0.72, s * 1.24, 1);
    }
  });

  return (
    <group>
      {/* Gentle ocean ripple halo around moored sailboat */}
      <mesh
        ref={foamRef}
        rotation={[-Math.PI / 2, 0, 0.48]}
        position={[4.25, -0.401, 6.95]}
        scale={[0.72, 1.24, 1]}
      >
        <ringGeometry args={[0.36, 0.47, 20]} />
        <meshBasicMaterial color={palette.waterFoam} transparent opacity={0.68} depthWrite={false} />
      </mesh>

      <group
        ref={boatRef}
        position={[4.25, -0.32, 6.95]}
        rotation={[0, 0.48, 0]}
        onPointerDown={onPointerDown}
        onClick={onBoardVoyage}
      >
        {/* Rounded cream lower hull */}
        <mesh position={[0, 0.02, 0]} scale={[0.84, 0.56, 1.54]}>
          <sphereGeometry args={[0.28, 14, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58]} />
          <meshStandardMaterial color="#FFFBF4" roughness={0.32} />
        </mesh>
        {/* Sky-blue & berry-pink voyage hull band */}
        <mesh position={[0, 0.045, 0]} scale={[0.86, 0.22, 1.55]}>
          <cylinderGeometry args={[0.275, 0.25, 0.38, 14]} />
          <meshStandardMaterial color="#8ACBF8" roughness={0.3} />
        </mesh>
        {/* Warm honey-wood deck & bench */}
        <mesh position={[0, 0.09, 0]} scale={[0.8, 1, 1.46]}>
          <cylinderGeometry args={[0.255, 0.255, 0.036, 14]} />
          <meshStandardMaterial color="#E6BE96" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.125, -0.1]}>
          <boxGeometry args={[0.32, 0.038, 0.12]} />
          <meshStandardMaterial color="#D4A47C" roughness={0.44} />
        </mesh>
        {/* White gunwale trim */}
        <mesh position={[0, 0.115, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.84, 1.5, 1]}>
          <torusGeometry args={[0.258, 0.025, 8, 16]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
        </mesh>

        {/* Warm glowing bow voyage lantern */}
        <mesh position={[0, 0.2, 0.36]}>
          <sphereGeometry args={[0.048, 8, 8]} />
          <meshStandardMaterial
            color="#FFF4B8"
            emissive="#FFD664"
            emissiveIntensity={isEvening ? 1.35 : 0.65}
            roughness={0.2}
          />
        </mesh>

        {/* Wooden mast & boom */}
        <mesh position={[0, 0.56, 0.03]}>
          <cylinderGeometry args={[0.02, 0.026, 0.92, 8]} />
          <meshStandardMaterial color="#C89872" roughness={0.44} />
        </mesh>
        <mesh position={[0, 0.27, -0.14]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 0.42, 6]} />
          <meshStandardMaterial color="#C89872" roughness={0.44} />
        </mesh>

        {/* Striped cream & berry-pink main voyage sail */}
        <mesh position={[0.012, 0.6, -0.11]} rotation={[0, 0.1, 0]} scale={[0.18, 1.0, 0.68]}>
          <coneGeometry args={[0.34, 0.68, 4]} />
          <meshStandardMaterial color="#FFFDF8" roughness={0.3} />
        </mesh>
        <mesh position={[0.018, 0.44, -0.11]} rotation={[0, 0.1, 0]} scale={[0.22, 0.22, 0.72]}>
          <cylinderGeometry args={[0.26, 0.31, 0.4, 4]} />
          <meshStandardMaterial color="#FF88B4" roughness={0.32} />
        </mesh>

        {/* Front pastel jib sail */}
        <mesh position={[-0.01, 0.44, 0.2]} rotation={[0.16, -0.08, 0]} scale={[0.15, 0.82, 0.52]}>
          <coneGeometry args={[0.22, 0.48, 4]} />
          <meshStandardMaterial color="#FFE6A8" roughness={0.3} />
        </mesh>

        {/* Fluttering golden star pennant at masthead */}
        <group ref={pennantRef} position={[0, 1.0, 0.03]}>
          <mesh position={[0, 0, -0.09]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.34, 1, 0.4]}>
            <coneGeometry args={[0.082, 0.19, 4]} />
            <meshStandardMaterial
              color="#FFE27A"
              emissive="#FFCE52"
              emissiveIntensity={0.45}
              roughness={0.26}
            />
          </mesh>
        </group>

        {/* Generous invisible mobile tap target */}
        <mesh position={[0, 0.48, 0]}>
          <boxGeometry args={[0.92, 1.24, 1.32]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function WalkRipple({ x, z, nonce }: { x: number; z: number; nonce: number }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const ageRef = useRef(0);
  const lastNonce = useRef(nonce);

  const rippleY = useMemo(() => {
    if (z >= -5.3) return 0.03;
    const t = THREE.MathUtils.clamp((-5.3 - z) / (-5.3 - -6.75), 0, 1);
    const smooth = t * t * (3 - 2 * t);
    return 0.03 + smooth * 0.52;
  }, [z]);

  useFrame((_, rawDelta) => {
    if (nonce !== lastNonce.current) {
      lastNonce.current = nonce;
      ageRef.current = 0;
    }
    const delta = Math.min(rawDelta, 0.05);
    ageRef.current += delta;
    const mesh = ringRef.current;
    if (!mesh) return;

    const duration = 0.75;
    if (ageRef.current > duration) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const p = ageRef.current / duration;
    const s = 0.45 + p * 0.95;
    mesh.scale.set(s, s, 1);
    const mat = mesh.material as THREE.MeshBasicMaterial;
    mat.opacity = (1 - p) * 0.85;
  });

  return (
    <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[x, rippleY, z]}>
      <ringGeometry args={[0.24, 0.34, 24]} />
      <meshBasicMaterial color="#FFFDF9" transparent opacity={0.85} depthWrite={false} />
    </mesh>
  );
}
