import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import {
  getOutdoorDecorById,
  ISLET_CONFIGS,
  OUTDOOR_SLOTS,
  SIT_SPOTS,
} from '../data/worldCatalog';
import { useGameStore } from '../store/useGameStore';
import type {
  IslandPalette,
  OutdoorSlotId,
  SitSpotId,
  TimeOfDay,
} from '../types/game';
import { playCozyChime } from '../utils/sound';
import { getIslandSurfaceY } from './IslandLandmarks';
import { resolveTimeOfDay } from './SkyWeather';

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

export function IslandHomeExpansions({
  palette,
  tod: todProp,
}: {
  palette: IslandPalette;
  tod?: TimeOfDay;
}) {
  const unlockedIslets = useGameStore((s) => s.worldState.unlockedIslets);
  const placedOutdoorDecor = useGameStore((s) => s.worldState.placedOutdoorDecor);
  const outdoorDecorOpen = useGameStore((s) => s.outdoorDecorOpen);
  const selectedOutdoorSlot = useGameStore((s) => s.selectedOutdoorSlot);
  const setSelectedOutdoorSlot = useGameStore((s) => s.setSelectedOutdoorSlot);
  const setOutdoorDecorOpen = useGameStore((s) => s.setOutdoorDecorOpen);

  const handleOpenYardSlot = (slot: OutdoorSlotId | null) => {
    setSelectedOutdoorSlot(slot);
    if (slot) {
      setOutdoorDecorOpen(true);
    }
  };
  const unlockIslet = useGameStore((s) => s.unlockIslet);
  const sitAtSpot = useGameStore((s) => s.sitAtSpot);
  const setAvatarTarget = useGameStore((s) => s.setAvatarTarget);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const timeOfDayMode = useGameStore((s) => s.timeOfDayMode);

  const tod: TimeOfDay = todProp ?? resolveTimeOfDay(timeOfDayMode);

  const northUnlocked = unlockedIslets.includes('north-overlook');
  const westUnlocked = unlockedIslets.includes('west-lighthouse');

  return (
    <group>
      {/* 1. North Blossom Overlook & Waterfall Cliff */}
      <NorthBlossomOverlook
        palette={palette}
        unlocked={northUnlocked}
        soundEnabled={soundEnabled}
        onUnlock={() => unlockIslet('north-overlook')}
        onSit={sitAtSpot}
        onWalkTo={setAvatarTarget}
      />

      {/* 2. West Lighthouse & Tidepool Cove */}
      <WestLighthouseCove
        palette={palette}
        tod={tod}
        unlocked={westUnlocked}
        soundEnabled={soundEnabled}
        onUnlock={() => unlockIslet('west-lighthouse')}
        onWalkTo={setAvatarTarget}
      />

      {/* 3. Outdoor Yard Decor Props & Placement Rings */}
      <OutdoorDecorRenderer
        placedOutdoorDecor={placedOutdoorDecor}
        outdoorDecorOpen={outdoorDecorOpen}
        selectedOutdoorSlot={selectedOutdoorSlot}
        tod={tod}
        soundEnabled={soundEnabled}
        onSelectSlot={handleOpenYardSlot}
      />
    </group>
  );
}

/* ───────────────────── 1. NORTH BLOSSOM OVERLOOK & WATERFALL CLIFF ───────────────────── */

const NORTH_CENTER: [number, number] = [0.65, -7.75];
const TERRACE_TOP_Y = 0.52;

function NorthBlossomOverlook({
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
  const waterfallFlowRef = useRef<THREE.Group>(null);
  const splashRippleRef = useRef<THREE.Mesh>(null);
  const bubblesRef = useRef<THREE.Group>(null);
  const swingSeatRef = useRef<THREE.Group>(null);
  const sitRingsRef = useRef<THREE.Group>(null);

  const isletCfg = useMemo(
    () => ISLET_CONFIGS.find((c) => c.id === 'north-overlook'),
    []
  );

  // Stepping-stone trail climbing smoothly from [0.55, 0, -5.2] up to [0.65, 0.52, -7.2]
  // Samples getIslandSurfaceY across each stone footprint so stones sit flush over the hill skirt
  // and carry solid mossy stone risers beneath any gap above the water/shore.
  const { steppingStones, gateMetrics } = useMemo(() => {
    const count = 7;
    const stones = Array.from({ length: count }, (_, i) => {
      const frac = i / (count - 1);
      const smooth = frac * frac * (3 - 2 * frac);
      const x = 0.55 + frac * (0.65 - 0.55) + (i === 0 || i === count - 1 ? 0 : i % 2 === 0 ? -0.06 : 0.06);
      const z = -5.2 + frac * (-6.95 - -5.2);
      const rampY = 0.05 + smooth * (TERRACE_TOP_Y - 0.04);

      let maxSurf = 0.01;
      for (const ox of [-0.24, 0, 0.24]) {
        for (const oz of [-0.18, 0, 0.18]) {
          const sy = getIslandSurfaceY(x + ox, z + oz);
          if (sy > maxSurf) maxSurf = sy;
        }
      }
      const topY = Math.max(rampY, maxSurf + 0.02);
      const baseBottom = -0.45;
      const riserHeight = Math.max(0.14, topY - baseBottom);

      return {
        x,
        z,
        topY,
        riserCenterY: (topY + baseBottom) / 2,
        riserHeight,
        rotY: (i % 2 === 0 ? 1 : -1) * 0.14,
        scaleX: 0.36 + (i % 2) * 0.04,
        scaleZ: 0.25 + ((i + 1) % 2) * 0.03,
        color: i % 2 === 0 ? '#EFE5DA' : '#E6DAD0',
      };
    });

    // Gate at trail base [0.55, 0.12, -5.45], sampling both post sides so neither clips the back-right hill
    const gateZ = -5.45;
    const leftPostSurf = getIslandSurfaceY(0.55 - 0.44, gateZ);
    const rightPostSurf = getIslandSurfaceY(0.55 + 0.44, gateZ);
    const centerSurf = getIslandSurfaceY(0.55, gateZ);
    const highSurf = Math.max(0.12, leftPostSurf, rightPostSurf, centerSurf);
    const ropeBaseY = highSurf + 0.16;
    const postTopY = ropeBaseY + 0.56;
    const postBottomY = -0.1;
    const postHeight = postTopY - postBottomY;

    return {
      steppingStones: stones,
      gateMetrics: {
        ropeBaseY,
        postTopY,
        postCenterY: (postTopY + postBottomY) / 2,
        postHeight,
      },
    };
  }, []);

  // River stones ringing the mini waterfall splash pool
  const splashStones = useMemo(() => {
    const colors = ['#EDE4DA', '#D8CFD8', '#F2EAE0', '#D0DADF'];
    return Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      const r = 0.5 + (i % 2) * 0.04;
      return {
        pos: [Math.cos(a) * r, 0.04, Math.sin(a) * r] as [number, number, number],
        scale: [0.12 + (i % 3) * 0.02, 0.065 + (i % 2) * 0.02, 0.1] as [number, number, number],
        rot: a + 0.3,
        color: colors[i % colors.length],
      };
    });
  }, []);

  // Single lightweight useFrame for all North Overlook animations
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (foamRef.current) {
      const p = 1 + Math.sin(t * 1.4 + 1.1) * 0.018;
      foamRef.current.scale.set(p, p, 1);
    }
    if (waterfallFlowRef.current) {
      waterfallFlowRef.current.children.forEach((streak, i) => {
        const cycle = (t * 0.85 + i * 0.25) % 1;
        // Slide foam streaks smoothly down the 1.25-unit waterfall drop
        streak.position.y = 1.22 - cycle * 1.18;
        const s = Math.sin(cycle * Math.PI);
        streak.scale.set(0.85 + s * 0.25, 0.65 + s * 0.55, 1);
      });
    }
    if (splashRippleRef.current) {
      const p = (t * 0.95) % 1;
      const s = 0.55 + p * 0.85;
      splashRippleRef.current.scale.set(s, s, 1);
      const mat = splashRippleRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = (1 - p) * 0.72;
    }
    if (bubblesRef.current) {
      bubblesRef.current.children.forEach((bubble, i) => {
        const cycle = (t * 0.72 + i * 0.17) % 1;
        const angle = i * 1.35;
        const r = 0.08 + (i % 3) * 0.12;
        bubble.position.set(
          Math.cos(angle) * r + Math.sin(t * 2.2 + i) * 0.04,
          0.06 + cycle * 0.52,
          Math.sin(angle) * r
        );
        const s = Math.sin(cycle * Math.PI) * (0.045 + (i % 2) * 0.018);
        bubble.scale.setScalar(Math.max(0.005, s));
      });
    }
    if (swingSeatRef.current) {
      swingSeatRef.current.rotation.x = Math.sin(t * 1.35) * 0.035;
    }
    if (sitRingsRef.current) {
      sitRingsRef.current.children.forEach((ring, i) => {
        const s = 0.94 + Math.sin(t * 2.2 + i * 1.4) * 0.08;
        ring.scale.set(s, s, 1);
      });
    }
  });

  const handleUnlockTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    onUnlock();
  };

  const handleTrailClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    if (!unlocked) {
      playCozyChime(soundEnabled);
      onUnlock();
      return;
    }
    const x = THREE.MathUtils.clamp(e.point.x, 0.25, 0.98);
    const z = THREE.MathUtils.clamp(e.point.z, -7.15, -5.15);
    onWalkTo([x, 0, z]);
  };

  const handleTerraceGroundClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    if (!unlocked) {
      playCozyChime(soundEnabled);
      onUnlock();
      return;
    }
    let x = e.point.x;
    let z = e.point.z;
    const dx = x - NORTH_CENTER[0];
    const dz = z - NORTH_CENTER[1];
    const dist = Math.hypot(dx, dz);
    if (dist > 1.72) {
      x = NORTH_CENTER[0] + (dx / dist) * 1.72;
      z = NORTH_CENTER[1] + (dz / dist) * 1.72;
    }
    // Keep clear of splash pool & waterfall cliff at the back of the terrace
    if (z < -8.08) {
      z = -8.08;
    }
    onWalkTo([x, TERRACE_TOP_Y, z]);
  };

  const handleSwingSit = (spotId: SitSpotId, e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    onSit(spotId);
  };

  const swingLeft = SIT_SPOTS['waterfall-swing-left'].position;
  const swingRight = SIT_SPOTS['waterfall-swing-right'].position;

  return (
    <group name={isletCfg?.name ?? 'North Blossom Waterfall'}>
      {/* Soft Ocean Foam Ring around Overlook Cliff Base */}
      <mesh
        ref={foamRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[NORTH_CENTER[0], -0.39, NORTH_CENTER[1]]}
      >
        <ringGeometry args={[2.32, 2.56, 36]} />
        <meshBasicMaterial color={palette.waterFoam} transparent opacity={0.76} />
      </mesh>

      {/* Sandy Beach Rim */}
      <mesh position={[NORTH_CENTER[0], -0.34, NORTH_CENTER[1]]}>
        <cylinderGeometry args={[2.28, 2.5, 0.34, 32]} />
        <meshStandardMaterial color={palette.sand} roughness={0.42} />
      </mesh>

      {/* Terraced Pastel Rock Embankment Supporting the Elevated Overlook */}
      <mesh position={[NORTH_CENTER[0], 0.08, NORTH_CENTER[1]]}>
        <cylinderGeometry args={[2.02, 2.24, 0.68, 28]} />
        <meshStandardMaterial color="#DFD4CC" roughness={0.46} />
      </mesh>

      {/* Walkable Pastel Grassy Terrace Plateau (top flush at y = 0.52) */}
      <mesh
        position={[NORTH_CENTER[0], TERRACE_TOP_Y - 0.1, NORTH_CENTER[1]]}
        onPointerDown={drag.onPointerDown}
        onClick={handleTerraceGroundClick}
      >
        <cylinderGeometry args={[1.96, 2.08, 0.2, 32]} />
        <meshStandardMaterial color={palette.grass} roughness={0.38} />
      </mesh>

      {/* Stepping-Stone Trail Climbing Smoothly from Main North Shore [0.55, -5.2] to Terrace [0.65, -7.0] */}
      <group onPointerDown={drag.onPointerDown} onClick={handleTrailClick}>
        {steppingStones.map((st, idx) => (
          <group key={idx} position={[st.x, 0, st.z]} rotation={[0, st.rotY, 0]}>
            {/* Solid mossy earth-stone support riser extending to seabed so stones never float */}
            <mesh position={[0, st.riserCenterY, 0]} scale={[st.scaleX * 0.96, 1, st.scaleZ * 0.96]}>
              <cylinderGeometry args={[1, 1.12, st.riserHeight, 10]} />
              <meshStandardMaterial color="#CFC2B8" roughness={0.48} />
            </mesh>
            {/* Rounded flat pastel stepping stone cap */}
            <mesh position={[0, st.topY, 0]} scale={[st.scaleX, 0.055, st.scaleZ]}>
              <cylinderGeometry args={[1, 1.06, 1, 12]} />
              <meshStandardMaterial color={st.color} roughness={0.42} />
            </mesh>
          </group>
        ))}

        {/* Generous invisible trail collider */}
        <mesh position={[0.6, 0.42, -6.05]}>
          <boxGeometry args={[1.05, 0.55, 1.95]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Locked State: Cute Wooden Blossom Gate & Rope Barrier at Trail Base [0.55, 0.12, -5.45] */}
      {!unlocked && (
        <group
          position={[0.55, 0, -5.45]}
          onPointerDown={drag.onPointerDown}
          onClick={handleUnlockTap}
        >
          {/* Twin wooden gate posts anchored cleanly through hill slope */}
          {[-0.44, 0.44].map((xOff, i) => (
            <group key={i} position={[xOff, 0, 0]}>
              <mesh position={[0, gateMetrics.postCenterY, 0]}>
                <cylinderGeometry args={[0.048, 0.058, gateMetrics.postHeight, 8]} />
                <meshStandardMaterial color="#C8966E" roughness={0.44} />
              </mesh>
              {/* Blossom finial */}
              <mesh position={[0, gateMetrics.postTopY + 0.03, 0]}>
                <sphereGeometry args={[0.072, 8, 8]} />
                <meshStandardMaterial color="#FFB3CF" roughness={0.3} />
              </mesh>
            </group>
          ))}

          {/* Pastel blossom crossbar & hanging rope barrier */}
          <mesh position={[0, gateMetrics.ropeBaseY + 0.22, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.026, 0.026, 0.88, 8]} />
            <meshStandardMaterial color="#FF9BC0" roughness={0.34} />
          </mesh>
          <mesh position={[0, gateMetrics.ropeBaseY + 0.07, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.022, 0.022, 0.88, 8]} />
            <meshStandardMaterial color="#FFF5E8" roughness={0.36} />
          </mesh>

          {/* Cute Blossom Signpost Board facing South (+Z) */}
          <group position={[0, gateMetrics.postTopY - 0.02, 0.04]}>
            <mesh>
              <boxGeometry args={[0.72, 0.34, 0.055]} />
              <meshStandardMaterial color="#FFF6EC" roughness={0.34} />
            </mesh>
            <mesh position={[0, 0, 0.032]}>
              <boxGeometry args={[0.6, 0.24, 0.015]} />
              <meshStandardMaterial color="#FFB8D4" roughness={0.3} />
            </mesh>
            {/* Golden unlock star emblem */}
            <mesh position={[0, 0.23, 0]}>
              <octahedronGeometry args={[0.078, 0]} />
              <meshStandardMaterial
                color="#FFE47D"
                emissive="#FFCF52"
                emissiveIntensity={0.68}
                roughness={0.22}
              />
            </mesh>
          </group>

          {/* Generous invisible mobile tap target */}
          <mesh position={[0, gateMetrics.ropeBaseY + 0.35, 0]}>
            <boxGeometry args={[1.18, 1.05, 0.78]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
      )}

      {/* Unlocked State: Waterfall Cliff, Splash Pool, Sakura Arch & 2-Person Swing */}
      {unlocked && (
        <group>
          {/* Pastel Sakura Flower Arch Framing Terrace Entrance at [0.65, 0.52, -6.38] */}
          <group position={[0.65, TERRACE_TOP_Y, -6.38]}>
            {[-0.64, 0.64].map((xOff, i) => (
              <mesh key={i} position={[xOff, 0.62, 0]}>
                <cylinderGeometry args={[0.048, 0.06, 1.24, 8]} />
                <meshStandardMaterial color="#D4A682" roughness={0.42} />
              </mesh>
            ))}
            {/* Curved pastel arch crown */}
            <mesh position={[0, 1.22, 0]}>
              <torusGeometry args={[0.64, 0.052, 8, 20, Math.PI]} />
              <meshStandardMaterial color="#DFB390" roughness={0.4} />
            </mesh>
            {/* Sakura blossom clusters along arch */}
            {[
              { pos: [-0.58, 1.46, 0.04], r: 0.16, c: '#FFB3D1' },
              { pos: [-0.3, 1.78, -0.02], r: 0.18, c: '#FFCBE0' },
              { pos: [0.0, 1.88, 0.05], r: 0.2, c: '#FF9EC4' },
              { pos: [0.32, 1.77, -0.02], r: 0.18, c: '#FFCBE0' },
              { pos: [0.58, 1.46, 0.04], r: 0.16, c: '#FFB3D1' },
            ].map((bl, idx) => (
              <mesh key={idx} position={bl.pos as [number, number, number]}>
                <sphereGeometry args={[bl.r, 10, 8]} />
                <meshStandardMaterial color={bl.c} roughness={0.34} />
              </mesh>
            ))}
          </group>

          {/* Rounded Waterfall Cliff Rock & Cascading Pastel Aqua Waterfall at [0.65, 0.52, -9.38] */}
          <group position={[0.65, TERRACE_TOP_Y, -9.38]}>
            {/* Main rounded cliff rock body */}
            <mesh position={[0, 0.72, 0]} scale={[1.25, 1.15, 0.78]}>
              <sphereGeometry args={[0.88, 14, 12]} />
              <meshStandardMaterial color="#D7CCD2" roughness={0.48} />
            </mesh>
            {/* Flanking smooth pastel boulders */}
            <mesh position={[-0.86, 0.42, 0.2]} scale={[0.92, 0.85, 0.75]}>
              <sphereGeometry args={[0.58, 12, 10]} />
              <meshStandardMaterial color="#E1D8DC" roughness={0.46} />
            </mesh>
            <mesh position={[0.88, 0.46, 0.18]} scale={[0.95, 0.88, 0.75]}>
              <sphereGeometry args={[0.6, 12, 10]} />
              <meshStandardMaterial color="#CFC4CC" roughness={0.48} />
            </mesh>
            {/* Mossy grassy cap & mini sakura tufts on cliff summit */}
            <mesh position={[0, 1.56, -0.06]} scale={[1.15, 0.42, 0.72]}>
              <sphereGeometry args={[0.62, 12, 8]} />
              <meshStandardMaterial color={palette.grass} roughness={0.4} />
            </mesh>
            <mesh position={[-0.45, 1.66, -0.04]}>
              <sphereGeometry args={[0.26, 10, 8]} />
              <meshStandardMaterial color="#FFB6D2" roughness={0.34} />
            </mesh>
            <mesh position={[0.48, 1.62, -0.08]}>
              <sphereGeometry args={[0.24, 10, 8]} />
              <meshStandardMaterial color="#FFCDE2" roughness={0.34} />
            </mesh>

            {/* Upper Aqua Spring Pool Rim at Waterfall Crest */}
            <mesh position={[0, 1.38, 0.42]} scale={[1.1, 0.22, 0.75]}>
              <cylinderGeometry args={[0.38, 0.42, 0.2, 14]} />
              <meshStandardMaterial
                color="#84ECFA"
                emissive="#62D8EE"
                emissiveIntensity={0.22}
                roughness={0.2}
              />
            </mesh>

            {/* Cascading Pastel Aqua Waterfall Ribbon */}
            <mesh position={[0, 0.68, 0.62]} rotation={[0.08, 0, 0]}>
              <boxGeometry args={[0.56, 1.38, 0.1]} />
              <meshStandardMaterial
                color="#88ECFA"
                emissive="#64DAEE"
                emissiveIntensity={0.26}
                roughness={0.18}
              />
            </mesh>
            {/* Animated flowing white-aqua shimmer streaks */}
            <group ref={waterfallFlowRef} position={[0, 0, 0.68]}>
              {[-0.18, -0.05, 0.08, 0.19].map((xOff, i) => (
                <mesh key={i} position={[xOff, 0.8, 0]}>
                  <boxGeometry args={[0.065, 0.34, 0.025]} />
                  <meshBasicMaterial color="#FFFFFF" transparent opacity={0.78} />
                </mesh>
              ))}
            </group>

            {/* Sparkling Mini Splash Pool at Base of Waterfall (world z = -8.72, clean gap behind swing) */}
            <group position={[0, 0.015, 0.66]}>
              <mesh position={[0, 0.012, 0]}>
                <cylinderGeometry args={[0.52, 0.55, 0.025, 22]} />
                <meshStandardMaterial
                  color="#7FEAFA"
                  emissive="#58D6EC"
                  emissiveIntensity={0.26}
                  roughness={0.18}
                />
              </mesh>
              <mesh ref={splashRippleRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.028, 0]}>
                <ringGeometry args={[0.18, 0.24, 20]} />
                <meshBasicMaterial color="#FFFFFF" transparent opacity={0.7} depthWrite={false} />
              </mesh>
              {splashStones.map((st, idx) => (
                <mesh key={idx} position={st.pos} rotation={[0, st.rot, 0]} scale={st.scale}>
                  <sphereGeometry args={[1, 8, 6]} />
                  <meshStandardMaterial color={st.color} roughness={0.44} />
                </mesh>
              ))}
              {/* Rising Translucent Foam Bubbles */}
              <group ref={bubblesRef}>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <mesh key={i}>
                    <sphereGeometry args={[1, 8, 6]} />
                    <meshBasicMaterial
                      color="#FFFFFF"
                      transparent
                      opacity={0.76}
                      depthWrite={false}
                    />
                  </mesh>
                ))}
              </group>
            </group>
          </group>

          {/* Cozy 2-Person Pastel Swing/Bench at [0.65, 0.52, -7.85] */}
          <group position={[0.65, TERRACE_TOP_Y, -7.85]}>
            {/* A-Frame Wooden Support Legs (Left & Right) */}
            {[-0.64, 0.64].map((xOff, i) => (
              <group key={i} position={[xOff, 0, 0]}>
                <mesh position={[0, 0.52, -0.14]} rotation={[0.2, 0, 0]}>
                  <cylinderGeometry args={[0.036, 0.044, 1.08, 8]} />
                  <meshStandardMaterial color="#D4A680" roughness={0.42} />
                </mesh>
                <mesh position={[0, 0.52, 0.14]} rotation={[-0.2, 0, 0]}>
                  <cylinderGeometry args={[0.036, 0.044, 1.08, 8]} />
                  <meshStandardMaterial color="#D4A680" roughness={0.42} />
                </mesh>
                <mesh position={[0, 1.05, 0]}>
                  <sphereGeometry args={[0.052, 8, 8]} />
                  <meshStandardMaterial color="#FFF6EA" roughness={0.32} />
                </mesh>
              </group>
            ))}

            {/* Top Wooden Crossbar + Tiny Pastel Canopy Trim */}
            <mesh position={[0, 1.04, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.04, 0.04, 1.42, 8]} />
              <meshStandardMaterial color="#C89872" roughness={0.42} />
            </mesh>
            {/* Pastel pink & cream blossom garland along swing crossbar */}
            {[-0.45, -0.15, 0.15, 0.45].map((xOff, i) => (
              <mesh key={i} position={[xOff, 1.09, 0.03]}>
                <sphereGeometry args={[0.075, 8, 6]} />
                <meshStandardMaterial
                  color={i % 2 === 0 ? '#FFB5D2' : '#FFF4E6'}
                  roughness={0.32}
                />
              </mesh>
            ))}

            {/* Gently Swaying Suspended 2-Person Pastel Bench */}
            <group ref={swingSeatRef} position={[0, 1.02, 0]}>
              {/* Left & right cream suspension ropes */}
              {[-0.5, 0.5].map((xOff, i) => (
                <mesh key={i} position={[xOff, -0.39, 0]}>
                  <cylinderGeometry args={[0.012, 0.012, 0.78, 6]} />
                  <meshStandardMaterial color="#FFF4E6" roughness={0.4} />
                </mesh>
              ))}
              {/* Bench seat plank (world y ≈ 0.74, matching SIT_SPOTS y = 0.72) */}
              <mesh position={[0, -0.78, 0.02]}>
                <boxGeometry args={[1.1, 0.075, 0.36]} />
                <meshStandardMaterial color="#FFF6EC" roughness={0.36} />
              </mesh>
              {/* Pastel berry-pink bench backrest */}
              <mesh position={[0, -0.62, -0.14]} rotation={[-0.14, 0, 0]}>
                <boxGeometry args={[1.08, 0.26, 0.06]} />
                <meshStandardMaterial color="#FFBCD6" roughness={0.34} />
              </mesh>
              {/* Two plump pastel seat cushions */}
              <mesh position={[-0.3, -0.72, 0.03]} scale={[1.1, 0.42, 0.95]}>
                <sphereGeometry args={[0.18, 10, 8]} />
                <meshStandardMaterial color="#FFE6A8" roughness={0.38} />
              </mesh>
              <mesh position={[0.3, -0.72, 0.03]} scale={[1.1, 0.42, 0.95]}>
                <sphereGeometry args={[0.18, 10, 8]} />
                <meshStandardMaterial color="#D8C2FF" roughness={0.38} />
              </mesh>
            </group>
          </group>

          {/* Subtle Pulsing Sit-Hint Rings & Generous Tappable Colliders for Swing Left / Right */}
          <group ref={sitRingsRef}>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[swingLeft[0], 0.79, swingLeft[2]]}>
              <ringGeometry args={[0.15, 0.19, 16]} />
              <meshBasicMaterial color="#FFFDF9" transparent opacity={0.5} depthWrite={false} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[swingRight[0], 0.79, swingRight[2]]}>
              <ringGeometry args={[0.15, 0.19, 16]} />
              <meshBasicMaterial color="#FFFDF9" transparent opacity={0.5} depthWrite={false} />
            </mesh>
          </group>

          <mesh
            position={[swingLeft[0], 0.88, swingLeft[2]]}
            onPointerDown={drag.onPointerDown}
            onClick={(e) => handleSwingSit('waterfall-swing-left', e)}
          >
            <boxGeometry args={[0.56, 0.62, 0.56]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
          <mesh
            position={[swingRight[0], 0.88, swingRight[2]]}
            onPointerDown={drag.onPointerDown}
            onClick={(e) => handleSwingSit('waterfall-swing-right', e)}
          >
            <boxGeometry args={[0.56, 0.62, 0.56]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* ───────────────────── 2. WEST LIGHTHOUSE & TIDEPOOL COVE ───────────────────── */

const WEST_CENTER: [number, number] = [-8.35, -0.55];
const LIGHTHOUSE_POS: [number, number] = [-8.85, -0.95];
const TIDEPOOL_POS: [number, number] = [-7.85, 0.16];

function WestLighthouseCove({
  palette,
  tod,
  unlocked,
  soundEnabled,
  onUnlock,
  onWalkTo,
}: {
  palette: IslandPalette;
  tod: TimeOfDay;
  unlocked: boolean;
  soundEnabled: boolean;
  onUnlock: () => boolean;
  onWalkTo: (target: [number, number, number]) => void;
}) {
  const drag = useMemo(() => createDragChecker(), []);
  const foamRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Group>(null);
  const tideRippleRef = useRef<THREE.Mesh>(null);

  const isletCfg = useMemo(
    () => ISLET_CONFIGS.find((c) => c.id === 'west-lighthouse'),
    []
  );

  // Boardwalk from main west shore [-5.55, -0.35] to islet [-7.15, -0.45]
  // Samples getIslandSurfaceY across the FULL plank footprint so planks never clip Far-Left Hill
  // and pilings always extend cleanly to seabed y = -0.55.
  const { planks, pilings, stringers, barrierPos } = useMemo(() => {
    const count = 8;
    const xStart = -5.55;
    const zStart = -0.35;
    const xEnd = -7.15;
    const zEnd = -0.45;
    const bridgeYaw = -Math.atan2(zEnd - zStart, xEnd - xStart);

    const sampleDeckY = (x: number, z: number, frac: number): number => {
      let maxSurf = 0.01;
      for (const sx of [x - 0.1, x, x + 0.1]) {
        for (const sz of [z - 0.48, z - 0.24, z, z + 0.24, z + 0.48]) {
          const sy = getIslandSurfaceY(sx, sz);
          if (sy > maxSurf) maxSurf = sy;
        }
      }
      const arch = Math.sin(frac * Math.PI) * 0.065;
      return Math.max(maxSurf + 0.055, 0.038 + arch);
    };

    const rawPlanks = Array.from({ length: count }, (_, i) => {
      const frac = i / (count - 1);
      const x = xStart + frac * (xEnd - xStart);
      const z = zStart + frac * (zEnd - zStart);
      return {
        x,
        z,
        y: sampleDeckY(x, z, frac),
        rotY: bridgeYaw,
        color: i % 2 === 0 ? '#DFB892' : '#E9C5A0',
      };
    });

    // Gentle monotonic slope down from main shore (i=0) to islet (i=count-1)
    // strictly preserving clearance above every hill sample
    for (let i = count - 2; i >= 0; i--) {
      rawPlanks[i].y = Math.max(rawPlanks[i].y, rawPlanks[i + 1].y + 0.015);
    }

    const yBottom = -0.55;
    const pilingIndices = [0, 2, 4, 6, 7];
    const builtPilings = pilingIndices.map((idx) => {
      const pl = rawPlanks[idx];
      const yTop = pl.y - 0.015;
      const height = Math.max(0.2, yTop - yBottom);
      return {
        x: pl.x,
        z: pl.z,
        centerY: (yTop + yBottom) / 2,
        height,
      };
    });

    const builtStringers = rawPlanks.slice(0, -1).map((a, i) => {
      const b = rawPlanks[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const horiz = Math.hypot(dx, dz);
      return {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2 - 0.042,
        z: (a.z + b.z) / 2,
        length: Math.hypot(horiz, dy) + 0.04,
        rotY: -Math.atan2(dz, dx),
        // Local +X points from a -> b (westward), pitch by atan2(dy, horiz)
        rotZ: Math.atan2(dy, horiz),
      };
    });

    return {
      planks: rawPlanks,
      pilings: builtPilings,
      stringers: builtStringers,
      barrierPos: [rawPlanks[0].x, rawPlanks[0].y + 0.025, rawPlanks[0].z] as [
        number,
        number,
        number,
      ],
    };
  }, []);

  // Tidepool stones
  const tideStones = useMemo(() => {
    const colors = ['#EDE4DA', '#D2DADF', '#F0E6DC', '#D8D0DC'];
    return Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2;
      const r = 0.56 + (i % 2) * 0.04;
      return {
        pos: [Math.cos(a) * r, 0.04, Math.sin(a) * r] as [number, number, number],
        scale: [0.13 + (i % 3) * 0.025, 0.065 + (i % 2) * 0.02, 0.1] as [number, number, number],
        rot: a + 0.5,
        color: colors[i % colors.length],
      };
    });
  }, []);

  // Curved seaside lookout rail posts along the southwest/west edge of cove
  const lookoutPosts = useMemo(() => {
    const angles = [Math.PI * 0.66, Math.PI * 0.84, Math.PI * 1.02, Math.PI * 1.2];
    const radius = 1.56;
    return angles.map((a) => ({
      x: WEST_CENTER[0] + Math.cos(a) * radius,
      z: WEST_CENTER[1] + Math.sin(a) * radius,
    }));
  }, []);

  const lookoutRails = useMemo(() => {
    return lookoutPosts.slice(0, -1).map((a, i) => {
      const b = lookoutPosts[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      return {
        x: (a.x + b.x) / 2,
        z: (a.z + b.z) / 2,
        length: Math.hypot(dx, dz),
        rotY: -Math.atan2(dz, dx),
      };
    });
  }, [lookoutPosts]);

  // Single lightweight useFrame for West Lighthouse & Tidepool Cove
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (foamRef.current) {
      const p = 1 + Math.sin(t * 1.38 + 2.4) * 0.019;
      foamRef.current.scale.set(p, p, 1);
    }
    if (beamRef.current) {
      beamRef.current.rotation.y = t * 0.62;
    }
    if (tideRippleRef.current) {
      const s = 0.9 + Math.sin(t * 1.55) * 0.09;
      tideRippleRef.current.scale.set(s, s, 1);
    }
  });

  const handleUnlockTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    onUnlock();
  };

  const handleBoardwalkClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    if (!unlocked) {
      playCozyChime(soundEnabled);
      onUnlock();
      return;
    }
    const x = THREE.MathUtils.clamp(e.point.x, -7.25, -5.35);
    const z = THREE.MathUtils.clamp(e.point.z, -0.75, -0.08);
    onWalkTo([x, 0, z]);
  };

  const handleCoveGroundClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    if (!unlocked) {
      playCozyChime(soundEnabled);
      onUnlock();
      return;
    }
    let x = e.point.x;
    let z = e.point.z;
    const dx = x - WEST_CENTER[0];
    const dz = z - WEST_CENTER[1];
    const dist = Math.hypot(dx, dz);
    if (dist > 1.5) {
      x = WEST_CENTER[0] + (dx / dist) * 1.5;
      z = WEST_CENTER[1] + (dz / dist) * 1.5;
    }
    // Gently nudge clear of the Lighthouse base [-8.85, -0.95]
    const dl = Math.hypot(x - LIGHTHOUSE_POS[0], z - LIGHTHOUSE_POS[1]);
    if (dl < 0.78) {
      const nx = dl > 0.001 ? (x - LIGHTHOUSE_POS[0]) / dl : 0.72;
      const nz = dl > 0.001 ? (z - LIGHTHOUSE_POS[1]) / dl : 0.69;
      x = LIGHTHOUSE_POS[0] + nx * 0.78;
      z = LIGHTHOUSE_POS[1] + nz * 0.78;
    }
    onWalkTo([x, 0, z]);
  };

  const isNight = tod === 'night';
  const isSunset = tod === 'sunset';
  const isDawn = tod === 'dawn';
  const beamOpacity = isNight ? 0.42 : isSunset ? 0.28 : isDawn ? 0.18 : 0.11;
  const bulbEmissive = isNight ? 1.55 : isSunset ? 1.15 : isDawn ? 0.85 : 0.55;

  return (
    <group name={isletCfg?.name ?? 'West Lighthouse Cove'}>
      {/* Soft Ocean Foam Ring */}
      <mesh
        ref={foamRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[WEST_CENTER[0], -0.39, WEST_CENTER[1]]}
      >
        <ringGeometry args={[1.98, 2.18, 36]} />
        <meshBasicMaterial color={palette.waterFoam} transparent opacity={0.76} />
      </mesh>

      {/* Sandy Beach Rim */}
      <mesh position={[WEST_CENTER[0], -0.34, WEST_CENTER[1]]}>
        <cylinderGeometry args={[1.96, 2.14, 0.34, 32]} />
        <meshStandardMaterial color={palette.sand} roughness={0.42} />
      </mesh>

      {/* Walkable Sandy-Grass Cove Plateau (radius 1.75, top flush at y = 0.01) */}
      <mesh
        position={[WEST_CENTER[0], -0.14, WEST_CENTER[1]]}
        onPointerDown={drag.onPointerDown}
        onClick={handleCoveGroundClick}
      >
        <cylinderGeometry args={[1.75, 1.92, 0.3, 32]} />
        <meshStandardMaterial color={palette.grass} roughness={0.38} />
      </mesh>

      {/* Short Pastel Wooden Boardwalk Bridging Main West Shore [-5.55, -0.35] to Islet [-7.15, -0.45] */}
      <group onPointerDown={drag.onPointerDown} onClick={handleBoardwalkClick}>
        {planks.map((pl, idx) => (
          <mesh key={idx} position={[pl.x, pl.y, pl.z]} rotation={[0, pl.rotY, 0]}>
            <boxGeometry args={[0.17, 0.055, 0.92]} />
            <meshStandardMaterial color={pl.color} roughness={0.42} />
          </mesh>
        ))}

        {/* Connecting Side Stringers */}
        {stringers.map((st, idx) => (
          <group key={`str-${idx}`}>
            {[-0.4, 0.4].map((zOff, sIdx) => (
              <mesh
                key={sIdx}
                position={[st.x, st.y, st.z + zOff]}
                rotation={[0, st.rotY, st.rotZ]}
              >
                <boxGeometry args={[st.length, 0.055, 0.065]} />
                <meshStandardMaterial color="#C89B74" roughness={0.44} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Dynamic Pilings Reaching Seabed y = -0.55 */}
        {pilings.map((pil, idx) => (
          <group key={`pil-${idx}`}>
            {[-0.4, 0.4].map((zOff, sIdx) => (
              <mesh key={sIdx} position={[pil.x, pil.centerY, pil.z + zOff]}>
                <cylinderGeometry args={[0.055, 0.065, pil.height, 8]} />
                <meshStandardMaterial color="#C29570" roughness={0.46} />
              </mesh>
            ))}
          </group>
        ))}

        {/* Cute Boardwalk Rail Posts */}
        {[0, 3, 7].map((plIdx) => {
          const pl = planks[plIdx];
          return (
            <group key={`post-${plIdx}`}>
              {[-0.44, 0.44].map((zOff, sIdx) => (
                <group key={sIdx} position={[pl.x, pl.y, pl.z + zOff]}>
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

        {/* Invisible Clickable Boardwalk Deck Collider */}
        <mesh position={[-6.35, 0.28, -0.4]}>
          <boxGeometry args={[1.72, 0.46, 1.05]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Locked State: Cute Rope Barrier + Coastal Signpost on Boardwalk */}
      {!unlocked && (
        <group
          position={barrierPos}
          onPointerDown={drag.onPointerDown}
          onClick={handleUnlockTap}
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

          {/* Berry-red & cream coastal barrier ropes */}
          <mesh position={[0, 0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.026, 0.026, 0.84, 8]} />
            <meshStandardMaterial color="#F27A96" roughness={0.36} />
          </mesh>
          <mesh position={[0, 0.21, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.022, 0.022, 0.84, 8]} />
            <meshStandardMaterial color="#FFF5E6" roughness={0.38} />
          </mesh>

          {/* Coastal Signpost Board facing East (+X toward main island) */}
          <group position={[0.08, 0.52, 0]} rotation={[0, Math.PI / 2, 0]}>
            <mesh>
              <boxGeometry args={[0.62, 0.34, 0.055]} />
              <meshStandardMaterial color="#FFF6E8" roughness={0.34} />
            </mesh>
            <mesh position={[0, 0, 0.032]}>
              <boxGeometry args={[0.52, 0.24, 0.015]} />
              <meshStandardMaterial color="#9FD8FF" roughness={0.32} />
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

          {/* Generous invisible mobile tap target */}
          <mesh position={[0, 0.42, 0]}>
            <boxGeometry args={[0.72, 0.96, 1.15]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
      )}

      {/* Unlocked State: Sandy Cove Inlay, Berry-and-Cream Striped Lighthouse, Glowing Tidepool & Seaside Rail */}
      {unlocked && (
        <group>
          {/* Warm Sandy Tidepool Cove Inlay */}
          <mesh
            position={[-8.0, 0.018, 0.02]}
            onPointerDown={drag.onPointerDown}
            onClick={handleCoveGroundClick}
          >
            <cylinderGeometry args={[1.08, 1.14, 0.022, 24]} />
            <meshStandardMaterial color={palette.sand} roughness={0.44} />
          </mesh>

          {/* Adorable Red/Berry-and-Cream Striped Low-Poly Lighthouse at [-8.85, 0, -0.95] */}
          <group position={[LIGHTHOUSE_POS[0], 0.01, LIGHTHOUSE_POS[1]]} rotation={[0, 0.65, 0]}>
            {/* Stone Foundation Plinth */}
            <mesh position={[0, 0.09, 0]}>
              <cylinderGeometry args={[0.56, 0.64, 0.18, 14]} />
              <meshStandardMaterial color="#E6DCD3" roughness={0.44} />
            </mesh>

            {/* 4 Alternating Berry-Red & Warm Cream Striped Tower Segments */}
            <mesh position={[0, 0.4, 0]}>
              <cylinderGeometry args={[0.45, 0.5, 0.46, 14]} />
              <meshStandardMaterial color="#EE6B88" roughness={0.34} />
            </mesh>
            <mesh position={[0, 0.86, 0]}>
              <cylinderGeometry args={[0.4, 0.45, 0.46, 14]} />
              <meshStandardMaterial color="#FFF9F2" roughness={0.34} />
            </mesh>
            <mesh position={[0, 1.32, 0]}>
              <cylinderGeometry args={[0.35, 0.4, 0.46, 14]} />
              <meshStandardMaterial color="#EE6B88" roughness={0.34} />
            </mesh>
            <mesh position={[0, 1.76, 0]}>
              <cylinderGeometry args={[0.31, 0.35, 0.42, 14]} />
              <meshStandardMaterial color="#FFF9F2" roughness={0.34} />
            </mesh>

            {/* Cute Arched Coastal Door at Base */}
            <group position={[0, 0.36, 0.47]}>
              <mesh>
                <boxGeometry args={[0.24, 0.34, 0.08]} />
                <meshStandardMaterial color="#88CCF8" roughness={0.32} />
              </mesh>
              <mesh position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.12, 0.12, 0.08, 10]} />
                <meshStandardMaterial color="#88CCF8" roughness={0.32} />
              </mesh>
              <mesh position={[0.06, -0.02, 0.05]}>
                <sphereGeometry args={[0.022, 6, 6]} />
                <meshStandardMaterial color="#FFD166" roughness={0.25} />
              </mesh>
            </group>

            {/* Two Warm Glowing Porthole Windows */}
            {[
              { pos: [0, 0.92, 0.42] as [number, number, number], rotY: 0 },
              { pos: [0.34, 1.38, 0.16] as [number, number, number], rotY: 1.1 },
            ].map((w, idx) => (
              <group key={idx} position={w.pos} rotation={[0, w.rotY, 0]}>
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.095, 0.095, 0.05, 10]} />
                  <meshStandardMaterial color="#FFF4E6" roughness={0.34} />
                </mesh>
                <mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.068, 0.068, 0.03, 10]} />
                  <meshStandardMaterial
                    color="#FFF2B8"
                    emissive="#FFD86B"
                    emissiveIntensity={isNight || isSunset ? 0.95 : 0.45}
                    roughness={0.2}
                  />
                </mesh>
              </group>
            ))}

            {/* Gallery Deck Platform & Ring Railing */}
            <mesh position={[0, 2.0, 0]}>
              <cylinderGeometry args={[0.42, 0.38, 0.08, 14]} />
              <meshStandardMaterial color="#EE6B88" roughness={0.34} />
            </mesh>
            <mesh position={[0, 2.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.39, 0.018, 6, 16]} />
              <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
            </mesh>

            {/* Glass Lantern Room */}
            <mesh position={[0, 2.22, 0]}>
              <cylinderGeometry args={[0.26, 0.26, 0.36, 12]} />
              <meshStandardMaterial
                color="#E4F8FF"
                transparent
                opacity={0.48}
                roughness={0.14}
              />
            </mesh>
            {/* Glowing Golden Lantern Core */}
            <mesh position={[0, 2.22, 0]}>
              <sphereGeometry args={[0.14, 10, 8]} />
              <meshStandardMaterial
                color="#FFF6C4"
                emissive="#FFDF72"
                emissiveIntensity={bulbEmissive}
                roughness={0.18}
              />
            </mesh>

            {/* Slowly Rotating Soft Golden Light Cone (Brighter at Sunset/Night!) */}
            <group ref={beamRef} position={[0, 2.22, 0]}>
              <mesh position={[0, 0, 1.35]} rotation={[-Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.62, 2.6, 12, 1, true]} />
                <meshBasicMaterial
                  color="#FFF2A6"
                  transparent
                  opacity={beamOpacity}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
              <mesh position={[0, 0, -1.35]} rotation={[Math.PI / 2, 0, 0]}>
                <coneGeometry args={[0.62, 2.6, 12, 1, true]} />
                <meshBasicMaterial
                  color="#FFF2A6"
                  transparent
                  opacity={beamOpacity}
                  side={THREE.DoubleSide}
                  depthWrite={false}
                />
              </mesh>
            </group>

            {/* Berry-Red Conical Lighthouse Cap Roof & Golden Finial */}
            <mesh position={[0, 2.58, 0]}>
              <coneGeometry args={[0.36, 0.38, 12]} />
              <meshStandardMaterial color="#EE6B88" roughness={0.32} />
            </mesh>
            <mesh position={[0, 2.8, 0]}>
              <sphereGeometry args={[0.065, 8, 8]} />
              <meshStandardMaterial color="#FFE082" roughness={0.24} />
            </mesh>
          </group>

          {/* Glowing Aqua Tidepool with Pastel Starfish & Smooth Stones at [-7.85, 0.02, 0.16] */}
          <group position={[TIDEPOOL_POS[0], 0.02, TIDEPOOL_POS[1]]}>
            <mesh position={[0, 0.012, 0]}>
              <cylinderGeometry args={[0.56, 0.58, 0.024, 24]} />
              <meshStandardMaterial
                color="#7DEEF4"
                emissive="#54D8E8"
                emissiveIntensity={isNight ? 0.45 : 0.22}
                roughness={0.18}
              />
            </mesh>
            <mesh ref={tideRippleRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.028, 0]}>
              <ringGeometry args={[0.24, 0.29, 20]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.6} depthWrite={false} />
            </mesh>
            {/* Smooth Tidepool Rim Stones */}
            {tideStones.map((st, idx) => (
              <mesh key={idx} position={st.pos} rotation={[0, st.rot, 0]} scale={st.scale}>
                <sphereGeometry args={[1, 8, 6]} />
                <meshStandardMaterial color={st.color} roughness={0.44} />
              </mesh>
            ))}
            {/* Cute Pastel Starfish (Coral-Pink & Lemon-Gold) */}
            {[
              { pos: [-0.22, 0.032, 0.14] as [number, number, number], color: '#FF98B6', rotY: 0.4 },
              { pos: [0.24, 0.032, -0.12] as [number, number, number], color: '#FFE084', rotY: 1.8 },
            ].map((sf, sIdx) => (
              <group key={sIdx} position={sf.pos} rotation={[0, sf.rotY, 0]}>
                {[0, 1, 2, 3, 4].map((arm) => {
                  const a = (arm / 5) * Math.PI * 2;
                  return (
                    <mesh
                      key={arm}
                      position={[Math.cos(a) * 0.055, 0, Math.sin(a) * 0.055]}
                      rotation={[0, -a, Math.PI / 2]}
                    >
                      <coneGeometry args={[0.026, 0.09, 5]} />
                      <meshStandardMaterial color={sf.color} roughness={0.34} />
                    </mesh>
                  );
                })}
                <mesh>
                  <sphereGeometry args={[0.032, 7, 6]} />
                  <meshStandardMaterial color={sf.color} roughness={0.34} />
                </mesh>
              </group>
            ))}
          </group>

          {/* Curved Seaside Lookout Rail Along Outer Cove Edge */}
          <group>
            {lookoutPosts.map((p, idx) => (
              <group key={idx} position={[p.x, 0.01, p.z]}>
                <mesh position={[0, 0.24, 0]}>
                  <cylinderGeometry args={[0.032, 0.038, 0.48, 8]} />
                  <meshStandardMaterial color="#FFF8F0" roughness={0.34} />
                </mesh>
                <mesh position={[0, 0.5, 0]}>
                  <sphereGeometry args={[0.045, 8, 8]} />
                  <meshStandardMaterial color="#FFE29A" roughness={0.3} />
                </mesh>
              </group>
            ))}
            {lookoutRails.map((r, idx) => (
              <group key={idx} position={[r.x, 0.01, r.z]} rotation={[0, r.rotY, 0]}>
                <mesh position={[0, 0.38, 0]}>
                  <boxGeometry args={[r.length, 0.038, 0.034]} />
                  <meshStandardMaterial color="#FFFDF9" roughness={0.34} />
                </mesh>
                <mesh position={[0, 0.2, 0]}>
                  <boxGeometry args={[r.length, 0.032, 0.028]} />
                  <meshStandardMaterial color="#F7EFE6" roughness={0.36} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      )}
    </group>
  );
}

/* ───────────────────── 3. OUTDOOR DECOR RENDERER & PLACEMENT RINGS ───────────────────── */

function OutdoorDecorRenderer({
  placedOutdoorDecor,
  outdoorDecorOpen,
  selectedOutdoorSlot,
  tod,
  soundEnabled,
  onSelectSlot,
}: {
  placedOutdoorDecor: Partial<Record<OutdoorSlotId, string>>;
  outdoorDecorOpen: boolean;
  selectedOutdoorSlot: OutdoorSlotId | null;
  tod: TimeOfDay;
  soundEnabled: boolean;
  onSelectSlot: (slot: OutdoorSlotId | null) => void;
}) {
  const drag = useMemo(() => createDragChecker(), []);
  const ringsGroupRef = useRef<THREE.Group>(null);
  const chimesRef = useRef<THREE.Group>(null);

  const isEvening = tod === 'sunset' || tod === 'night';

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (outdoorDecorOpen && ringsGroupRef.current) {
      ringsGroupRef.current.children.forEach((ring, idx) => {
        const s = 0.94 + Math.sin(t * 2.8 + idx * 0.9) * 0.08;
        ring.scale.set(s, s, 1);
      });
    }
    if (chimesRef.current) {
      chimesRef.current.rotation.z = Math.sin(t * 2.1) * 0.09;
      chimesRef.current.rotation.x = Math.cos(t * 1.7) * 0.06;
    }
  });

  const handleRingTap = (slotId: OutdoorSlotId, e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    playCozyChime(soundEnabled);
    onSelectSlot(slotId);
  };

  return (
    <group>
      {/* Placed Outdoor Decor Items */}
      {OUTDOOR_SLOTS.map((slot) => {
        const placedId = placedOutdoorDecor[slot.id];
        const item = placedId ? getOutdoorDecorById(placedId) : undefined;
        if (!item) return null;

        const groundY = getIslandSurfaceY(slot.position[0], slot.position[2]);
        return (
          <group
            key={`placed-${slot.id}`}
            position={[slot.position[0], groundY, slot.position[2]]}
            rotation={[0, slot.rotationY, 0]}
            onPointerDown={drag.onPointerDown}
            onClick={(e) => handleRingTap(slot.id, e)}
          >
            <OutdoorDecorMesh
              slotId={slot.id}
              accentColor={item.accentColor}
              isEvening={isEvening}
              chimesRef={slot.id === 'yard-chime' ? chimesRef : undefined}
            />
          </group>
        );
      })}

      {/* Glowing Pastel Placement Rings when Outdoor Decor Sheet is Open */}
      {outdoorDecorOpen && (
        <group>
          <group ref={ringsGroupRef}>
            {OUTDOOR_SLOTS.map((slot) => {
              const groundY = getIslandSurfaceY(slot.position[0], slot.position[2]);
              const isSelected = selectedOutdoorSlot === slot.id;
              return (
                <group
                  key={`ring-${slot.id}`}
                  position={[slot.position[0], groundY + 0.04, slot.position[2]]}
                >
                  <mesh rotation={[-Math.PI / 2, 0, 0]}>
                    <ringGeometry args={[0.38, isSelected ? 0.54 : 0.48, 24]} />
                    <meshBasicMaterial
                      color={isSelected ? '#FF78A8' : '#9FD8FF'}
                      transparent
                      opacity={isSelected ? 0.92 : 0.72}
                      depthWrite={false}
                    />
                  </mesh>
                  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
                    <circleGeometry args={[0.38, 20]} />
                    <meshBasicMaterial
                      color={isSelected ? '#FFD6E6' : '#FFFDF9'}
                      transparent
                      opacity={isSelected ? 0.36 : 0.22}
                      depthWrite={false}
                    />
                  </mesh>
                </group>
              );
            })}
          </group>

          {/* Generous Tappable Ring Colliders */}
          {OUTDOOR_SLOTS.map((slot) => {
            const groundY = getIslandSurfaceY(slot.position[0], slot.position[2]);
            return (
              <mesh
                key={`tap-${slot.id}`}
                position={[slot.position[0], groundY + 0.24, slot.position[2]]}
                onPointerDown={drag.onPointerDown}
                onClick={(e) => handleRingTap(slot.id, e)}
              >
                <cylinderGeometry args={[0.58, 0.58, 0.5, 10]} />
                <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
}

function OutdoorDecorMesh({
  slotId,
  accentColor,
  isEvening,
  chimesRef,
}: {
  slotId: OutdoorSlotId;
  accentColor: string;
  isEvening: boolean;
  chimesRef?: React.RefObject<THREE.Group | null>;
}) {
  switch (slotId) {
    case 'yard-arch':
      return (
        <group>
          {/* Twin cream wooden trellis pillars */}
          {[-0.58, 0.58].map((xOff, i) => (
            <group key={i} position={[xOff, 0, 0]}>
              <mesh position={[0, 0.56, 0]}>
                <cylinderGeometry args={[0.045, 0.055, 1.12, 8]} />
                <meshStandardMaterial color="#FFF6EC" roughness={0.36} />
              </mesh>
              <mesh position={[0, 0.05, 0]}>
                <cylinderGeometry args={[0.095, 0.11, 0.1, 8]} />
                <meshStandardMaterial color="#E6D5C6" roughness={0.42} />
              </mesh>
            </group>
          ))}
          {/* Curved trellis arch */}
          <mesh position={[0, 1.12, 0]}>
            <torusGeometry args={[0.58, 0.048, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#FFF6EC" roughness={0.36} />
          </mesh>
          {/* Leafy & floral puffs tinted with accentColor */}
          {[
            { pos: [-0.52, 1.32, 0.04], r: 0.14, c: '#8AD69B' },
            { pos: [-0.26, 1.62, -0.02], r: 0.16, c: accentColor },
            { pos: [0, 1.72, 0.04], r: 0.18, c: accentColor },
            { pos: [0.28, 1.62, -0.02], r: 0.16, c: accentColor },
            { pos: [0.52, 1.32, 0.04], r: 0.14, c: '#8AD69B' },
          ].map((p, idx) => (
            <mesh key={idx} position={p.pos as [number, number, number]}>
              <sphereGeometry args={[p.r, 9, 8]} />
              <meshStandardMaterial color={p.c} roughness={0.32} />
            </mesh>
          ))}
          {/* Hanging golden star charm */}
          <mesh position={[0, 1.5, 0]}>
            <octahedronGeometry args={[0.068, 0]} />
            <meshStandardMaterial
              color="#FFE688"
              emissive="#FFD152"
              emissiveIntensity={isEvening ? 0.95 : 0.45}
              roughness={0.22}
            />
          </mesh>
        </group>
      );

    case 'yard-lamp':
      return (
        <group>
          {/* Rounded base collar */}
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.11, 0.15, 0.14, 10]} />
            <meshStandardMaterial color={accentColor} roughness={0.34} />
          </mesh>
          {/* Slender cream lamp post */}
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.032, 0.044, 1.08, 8]} />
            <meshStandardMaterial color="#FFF8F0" roughness={0.34} />
          </mesh>
          {/* Curved shepherd arm */}
          <mesh position={[0.11, 1.15, 0]} rotation={[0, 0, -0.45]}>
            <cylinderGeometry args={[0.022, 0.026, 0.28, 7]} />
            <meshStandardMaterial color="#FFF8F0" roughness={0.34} />
          </mesh>
          {/* Painted lamp hood */}
          <mesh position={[0.2, 1.14, 0]}>
            <coneGeometry args={[0.15, 0.13, 10]} />
            <meshStandardMaterial color={accentColor} roughness={0.3} />
          </mesh>
          {/* Warm Glowing Glass Orb */}
          <mesh position={[0.2, 1.01, 0]}>
            <sphereGeometry args={[0.105, 10, 8]} />
            <meshStandardMaterial
              color="#FFF4C2"
              emissive="#FFD66B"
              emissiveIntensity={isEvening ? 1.35 : 0.5}
              roughness={0.18}
            />
          </mesh>
        </group>
      );

    case 'yard-bench':
      return (
        <group>
          {/* Warm cream bench legs */}
          {[
            [-0.42, 0.14, -0.14],
            [0.42, 0.14, -0.14],
            [-0.42, 0.14, 0.14],
            [0.42, 0.14, 0.14],
          ].map((pos, i) => (
            <mesh key={i} position={pos as [number, number, number]}>
              <boxGeometry args={[0.065, 0.28, 0.065]} />
              <meshStandardMaterial color="#FFF4E6" roughness={0.38} />
            </mesh>
          ))}
          {/* Cozy wooden seat slab */}
          <mesh position={[0, 0.29, 0.02]}>
            <boxGeometry args={[0.98, 0.065, 0.36]} />
            <meshStandardMaterial color="#E6BE96" roughness={0.4} />
          </mesh>
          {/* Pastel tinted backrest */}
          <mesh position={[0, 0.5, -0.14]} rotation={[-0.12, 0, 0]}>
            <boxGeometry args={[0.96, 0.28, 0.055]} />
            <meshStandardMaterial color={accentColor} roughness={0.34} />
          </mesh>
          {/* Side armrests */}
          {[-0.46, 0.46].map((xOff, i) => (
            <mesh key={i} position={[xOff, 0.4, 0]}>
              <boxGeometry args={[0.055, 0.05, 0.36]} />
              <meshStandardMaterial color="#FFF4E6" roughness={0.36} />
            </mesh>
          ))}
          {/* Plump cream throw pillow */}
          <mesh position={[-0.26, 0.4, -0.02]} rotation={[0.12, 0.25, 0.1]} scale={[1.1, 0.72, 0.55]}>
            <sphereGeometry args={[0.12, 10, 8]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.36} />
          </mesh>
        </group>
      );

    case 'yard-umbrella':
      return (
        <group>
          {/* Weighted pastel base */}
          <mesh position={[0, 0.05, 0]}>
            <cylinderGeometry args={[0.22, 0.26, 0.1, 12]} />
            <meshStandardMaterial color="#E7DDD4" roughness={0.44} />
          </mesh>
          {/* Wooden umbrella pole */}
          <mesh position={[0, 0.72, 0]}>
            <cylinderGeometry args={[0.032, 0.038, 1.38, 8]} />
            <meshStandardMaterial color="#D4A680" roughness={0.42} />
          </mesh>
          {/* Cute Striped Umbrella Canopy (8 alternating slices) */}
          <group position={[0, 1.28, 0]}>
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <mesh
                key={i}
                rotation={[0, (i / 8) * Math.PI * 2, 0]}
              >
                <coneGeometry
                  args={[0.78, 0.34, 2, 1, false, 0, (Math.PI * 2) / 8 + 0.02]}
                />
                <meshStandardMaterial
                  color={i % 2 === 0 ? accentColor : '#FFFDF8'}
                  roughness={0.32}
                  side={THREE.DoubleSide}
                />
              </mesh>
            ))}
            {/* Top finial */}
            <mesh position={[0, 0.2, 0]}>
              <sphereGeometry args={[0.052, 8, 8]} />
              <meshStandardMaterial color="#FFE29A" roughness={0.28} />
            </mesh>
          </group>
          {/* Tiny round side drink table */}
          <group position={[0.38, 0, 0.22]}>
            <mesh position={[0, 0.18, 0]}>
              <cylinderGeometry args={[0.028, 0.038, 0.36, 7]} />
              <meshStandardMaterial color="#FFF6EC" roughness={0.36} />
            </mesh>
            <mesh position={[0, 0.36, 0]}>
              <cylinderGeometry args={[0.17, 0.17, 0.035, 12]} />
              <meshStandardMaterial color="#FFF6EC" roughness={0.34} />
            </mesh>
            <mesh position={[0.02, 0.42, -0.02]}>
              <cylinderGeometry args={[0.04, 0.032, 0.09, 8]} />
              <meshStandardMaterial color={accentColor} roughness={0.28} />
            </mesh>
          </group>
        </group>
      );

    case 'yard-lantern':
      return (
        <group>
          {/* Mossy stone pedestal base */}
          <mesh position={[0, 0.07, 0]}>
            <cylinderGeometry args={[0.24, 0.29, 0.14, 10]} />
            <meshStandardMaterial color="#DDD6D2" roughness={0.48} />
          </mesh>
          {/* Tapered stone column */}
          <mesh position={[0, 0.28, 0]}>
            <cylinderGeometry args={[0.11, 0.15, 0.3, 10]} />
            <meshStandardMaterial color="#E6E0DC" roughness={0.46} />
          </mesh>
          {/* Lantern platform */}
          <mesh position={[0, 0.46, 0]}>
            <cylinderGeometry args={[0.22, 0.16, 0.08, 8]} />
            <meshStandardMaterial color="#DDD6D2" roughness={0.46} />
          </mesh>
          {/* Glowing warm lantern core */}
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.2, 8]} />
            <meshStandardMaterial
              color="#FFF4C0"
              emissive="#FFD56B"
              emissiveIntensity={isEvening ? 1.45 : 0.55}
              roughness={0.2}
            />
          </mesh>
          {/* 4 corner stone mullions */}
          {[0, 1, 2, 3].map((i) => {
            const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
            return (
              <mesh key={i} position={[Math.cos(a) * 0.15, 0.6, Math.sin(a) * 0.15]}>
                <boxGeometry args={[0.036, 0.22, 0.036]} />
                <meshStandardMaterial color="#DCD4CE" roughness={0.46} />
              </mesh>
            );
          })}
          {/* Pagoda cap tinted with accentColor */}
          <mesh position={[0, 0.78, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[0.31, 0.2, 4]} />
            <meshStandardMaterial color={accentColor} roughness={0.34} />
          </mesh>
          <mesh position={[0, 0.9, 0]}>
            <sphereGeometry args={[0.052, 8, 8]} />
            <meshStandardMaterial color="#FFF6EC" roughness={0.32} />
          </mesh>
        </group>
      );

    case 'yard-chime':
    default:
      return (
        <group>
          {/* Pastel base collar */}
          <mesh position={[0, 0.06, 0]}>
            <cylinderGeometry args={[0.11, 0.14, 0.12, 10]} />
            <meshStandardMaterial color="#E6D8CC" roughness={0.44} />
          </mesh>
          {/* Slender wooden post */}
          <mesh position={[0, 0.68, 0]}>
            <cylinderGeometry args={[0.032, 0.042, 1.24, 8]} />
            <meshStandardMaterial color="#D8AE88" roughness={0.42} />
          </mesh>
          {/* Decorative pastel top finial */}
          <mesh position={[0, 1.32, 0]}>
            <sphereGeometry args={[0.062, 8, 8]} />
            <meshStandardMaterial color={accentColor} roughness={0.3} />
          </mesh>
          {/* Horizontal crossbar */}
          <mesh position={[0.18, 1.22, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.022, 0.024, 0.42, 7]} />
            <meshStandardMaterial color="#D8AE88" roughness={0.42} />
          </mesh>
          {/* Gently swaying pastel wind-chime cluster */}
          <group ref={chimesRef} position={[0.3, 1.2, 0]}>
            {/* Little top chime dome */}
            <mesh position={[0, -0.05, 0]}>
              <sphereGeometry args={[0.088, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.65]} />
              <meshStandardMaterial color={accentColor} roughness={0.28} />
            </mesh>
            {/* 4 hanging pastel metallic tubes */}
            {[
              { x: -0.05, z: 0.04, len: 0.24, c: '#FFFDF8' },
              { x: 0.05, z: 0.04, len: 0.28, c: accentColor },
              { x: -0.04, z: -0.05, len: 0.26, c: '#FFE494' },
              { x: 0.04, z: -0.05, len: 0.22, c: '#FFFDF8' },
            ].map((tube, i) => (
              <mesh key={i} position={[tube.x, -0.08 - tube.len / 2, tube.z]}>
                <cylinderGeometry args={[0.012, 0.012, tube.len, 6]} />
                <meshStandardMaterial color={tube.c} roughness={0.24} metalness={0.2} />
              </mesh>
            ))}
            {/* Cute pastel paper wish-tag tail */}
            <mesh position={[0, -0.44, 0]}>
              <boxGeometry args={[0.068, 0.16, 0.012]} />
              <meshStandardMaterial color={accentColor} roughness={0.32} />
            </mesh>
          </group>
        </group>
      );
  }
}
