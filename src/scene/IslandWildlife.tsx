import { useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import type { IslandId, IslandPalette } from '../types/game';
import { playCozyChime } from '../utils/sound';
import { getIslandSurfaceY } from './IslandLandmarks';

interface IslandWildlifeProps {
  islandId: IslandId;
  palette: IslandPalette;
}

interface ButterflyConfig {
  center: [number, number];
  baseY: number;
  radiusX: number;
  radiusZ: number;
  speed: number;
  phase: number;
  wingColorIdx: 0 | 1 | 2 | 3;
}

const BUTTERFLIES: ButterflyConfig[] = [
  { center: [-2.1, 1.2], baseY: 0.82, radiusX: 0.62, radiusZ: 0.42, speed: 0.72, phase: 0.3, wingColorIdx: 0 },
  { center: [2.0, 0.85], baseY: 0.92, radiusX: 0.58, radiusZ: 0.44, speed: 0.66, phase: 1.9, wingColorIdx: 1 },
  { center: [-0.5, 2.7], baseY: 0.78, radiusX: 0.66, radiusZ: 0.4, speed: 0.78, phase: 3.5, wingColorIdx: 2 },
  { center: [3.45, 2.05], baseY: 0.98, radiusX: 0.64, radiusZ: 0.46, speed: 0.62, phase: 5.1, wingColorIdx: 3 },
];

interface GroundBirdConfig {
  home: [number, number];
  bodyColor: string;
  bellyColor: string;
  wingColor: string;
  phase: number;
  initialYaw: number;
}

const GROUND_BIRDS: GroundBirdConfig[] = [
  {
    home: [-1.35, 2.95],
    bodyColor: '#FFC0A8',
    bellyColor: '#FFF3EC',
    wingColor: '#F39C82',
    phase: 0.7,
    initialYaw: 0.55,
  },
  {
    home: [1.45, -1.45],
    bodyColor: '#FFE89A',
    bellyColor: '#FFFDF0',
    wingColor: '#F4CF67',
    phase: 2.9,
    initialYaw: -0.65,
  },
];

interface AmbientParticleSpec {
  baseX: number;
  baseZ: number;
  radius: number;
  startY: number;
  fallSpeed: number;
  swayFreq: number;
  swayAmp: number;
  phase: number;
  scale: number;
  colorIdx: number;
  isPondFirefly: boolean;
}

const PARTICLE_COUNT = 15;

const AMBIENT_PARTICLES: AmbientParticleSpec[] = Array.from({ length: PARTICLE_COUNT }, (_, i) => {
  const isPondFirefly = i >= 11;
  if (isPondFirefly) {
    const angle = ((i - 11) / 4) * Math.PI * 2 + 0.4;
    const dist = 0.55 + (i % 2) * 0.45;
    return {
      baseX: 3.45 + Math.cos(angle) * dist,
      baseZ: 2.05 + Math.sin(angle) * dist,
      radius: 0.48,
      startY: 0.45 + (i % 3) * 0.45,
      fallSpeed: 0.24 + (i % 3) * 0.05,
      swayFreq: 0.75 + (i % 4) * 0.14,
      swayAmp: 0.36,
      phase: i * 1.43,
      scale: 0.85 + (i % 3) * 0.14,
      colorIdx: i % 3,
      isPondFirefly: true,
    };
  }
  const angle = (i / 11) * Math.PI * 2 + 0.28;
  const dist = 1.15 + ((i * 1.37) % 3.85);
  return {
    baseX: Math.cos(angle) * dist,
    baseZ: Math.sin(angle) * dist,
    radius: 0.65,
    startY: 0.6 + ((i * 0.73) % 3.1),
    fallSpeed: 0.22 + (i % 4) * 0.045,
    swayFreq: 0.62 + (i % 5) * 0.12,
    swayAmp: 0.45 + (i % 3) * 0.14,
    phase: i * 1.17,
    scale: 0.82 + (i % 3) * 0.16,
    colorIdx: i % 4,
    isPondFirefly: false,
  };
});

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

function clampToSafeGrass(x: number, z: number): [number, number] {
  let nx = x;
  let nz = z;

  const dist = Math.hypot(nx, nz);
  if (dist > 5.2) {
    nx = (nx / dist) * 5.2;
    nz = (nz / dist) * 5.2;
  }

  // Keep outside cottage footprint [-1.55, -2.0]
  const dc = Math.hypot(nx + 1.55, nz + 2.0);
  if (dc < 1.8) {
    const ux = dc > 0.001 ? (nx + 1.55) / dc : 0.6;
    const uz = dc > 0.001 ? (nz + 2.0) / dc : 0.8;
    nx = -1.55 + ux * 1.85;
    nz = -2.0 + uz * 1.85;
  }

  // Keep outside lily-pad pond [3.45, 2.05]
  const dp = Math.hypot(nx - 3.45, nz - 2.05);
  if (dp < 1.48) {
    const ux = dp > 0.001 ? (nx - 3.45) / dp : -0.8;
    const uz = dp > 0.001 ? (nz - 2.05) / dp : -0.6;
    nx = 3.45 + ux * 1.52;
    nz = 2.05 + uz * 1.52;
  }

  return [nx, nz];
}

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

export function IslandWildlife({ islandId, palette }: IslandWildlifeProps) {
  const soundEnabled = useGameStore((s) => s.soundEnabled);

  const butterflyColors = useMemo(
    () => [
      palette.flowerColors[0],
      '#9ED8FF',
      palette.flowerColors[1],
      palette.flowerColors[2],
    ],
    [palette]
  );

  return (
    <group>
      {/* 1. Four Pastel Butterflies */}
      {BUTTERFLIES.map((bf, idx) => (
        <PastelButterfly
          key={idx}
          config={bf}
          wingColor={butterflyColors[bf.wingColorIdx]}
          accentColor="#FFFDF5"
          soundEnabled={soundEnabled}
        />
      ))}

      {/* 2. Three Plump Pastel Songbirds */}
      <PerchedSongbird soundEnabled={soundEnabled} />
      {GROUND_BIRDS.map((bird, idx) => (
        <GroundSongbird key={idx} config={bird} soundEnabled={soundEnabled} />
      ))}

      {/* 3. Chibi Cloud-Squirrel on Left Meadow */}
      <ChibiCloudSquirrel soundEnabled={soundEnabled} />

      {/* 4. Water & Pond Life */}
      <PondDuck soundEnabled={soundEnabled} />
      <MiniSailboat palette={palette} soundEnabled={soundEnabled} />

      {/* 5. Island-Specific Ambient Particles */}
      <IslandAmbientParticles islandId={islandId} palette={palette} />
    </group>
  );
}

function PastelButterfly({
  config,
  wingColor,
  accentColor,
  soundEnabled,
}: {
  config: ButterflyConfig;
  wingColor: string;
  accentColor: string;
  soundEnabled: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);
  const boostRef = useRef(0);
  const drag = useMemo(() => createDragChecker(), []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const root = rootRef.current;
    if (!root) return;

    if (boostRef.current > 0) {
      boostRef.current = Math.max(0, boostRef.current - delta * 0.92);
    }
    const boost = boostRef.current;
    const boostLift = Math.sin(boost * Math.PI) * 0.48;

    const u = t * config.speed + config.phase;
    const x = config.center[0] + Math.sin(u) * config.radiusX;
    const z = config.center[1] + Math.sin(u * 2) * config.radiusZ;
    const y = config.baseY + Math.sin(t * 1.85 + config.phase) * 0.14 + boostLift;

    // Analytic tangent along figure-8 for smooth forward heading
    const dx = Math.cos(u) * config.radiusX * config.speed;
    const dz = Math.cos(u * 2) * 2 * config.radiusZ * config.speed;
    const targetYaw = Math.atan2(dx, dz);

    root.position.set(x, y, z);
    root.rotation.y = lerpAngle(root.rotation.y, targetYaw + boost * 1.4, Math.min(1, delta * 8));
    root.rotation.x = -0.14 - boostLift * 0.35;

    const flapFreq = 11.5 + boost * 9.5;
    const flap = 0.22 + Math.sin(t * flapFreq + config.phase) * 0.72;
    if (leftWingRef.current) leftWingRef.current.rotation.z = flap;
    if (rightWingRef.current) rightWingRef.current.rotation.z = -flap;
  });

  const handleTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    boostRef.current = 1;
    playCozyChime(soundEnabled);
  };

  return (
    <group
      ref={rootRef}
      position={[config.center[0], config.baseY, config.center[1]]}
      onPointerDown={drag.onPointerDown}
      onClick={handleTap}
    >
      {/* Tiny plump pastel-cocoa body */}
      <mesh rotation={[Math.PI / 2, 0, 0]} scale={[0.75, 1.35, 0.75]}>
        <sphereGeometry args={[0.022, 8, 6]} />
        <meshStandardMaterial color="#5E4A5C" roughness={0.42} />
      </mesh>
      <mesh position={[0, 0.008, 0.032]}>
        <sphereGeometry args={[0.016, 8, 6]} />
        <meshStandardMaterial color="#5E4A5C" roughness={0.42} />
      </mesh>

      {/* Left Wing Pair (tilted forewing + hindwing) */}
      <group ref={leftWingRef} position={[-0.012, 0.006, 0]}>
        <mesh position={[-0.068, 0.01, 0.024]} rotation={[0.15, 0.22, 0.14]} scale={[1.15, 0.14, 0.88]}>
          <sphereGeometry args={[0.056, 8, 6]} />
          <meshStandardMaterial color={wingColor} roughness={0.28} />
        </mesh>
        <mesh position={[-0.052, 0.004, -0.034]} rotation={[-0.1, -0.18, 0.12]} scale={[0.92, 0.14, 0.78]}>
          <sphereGeometry args={[0.044, 8, 6]} />
          <meshStandardMaterial color={wingColor} roughness={0.3} />
        </mesh>
        <mesh position={[-0.072, 0.018, 0.026]} scale={[1, 0.25, 1]}>
          <sphereGeometry args={[0.018, 6, 6]} />
          <meshBasicMaterial color={accentColor} />
        </mesh>
      </group>

      {/* Right Wing Pair */}
      <group ref={rightWingRef} position={[0.012, 0.006, 0]}>
        <mesh position={[0.068, 0.01, 0.024]} rotation={[0.15, -0.22, -0.14]} scale={[1.15, 0.14, 0.88]}>
          <sphereGeometry args={[0.056, 8, 6]} />
          <meshStandardMaterial color={wingColor} roughness={0.28} />
        </mesh>
        <mesh position={[0.052, 0.004, -0.034]} rotation={[-0.1, 0.18, -0.12]} scale={[0.92, 0.14, 0.78]}>
          <sphereGeometry args={[0.044, 8, 6]} />
          <meshStandardMaterial color={wingColor} roughness={0.3} />
        </mesh>
        <mesh position={[0.072, 0.018, 0.026]} scale={[1, 0.25, 1]}>
          <sphereGeometry args={[0.018, 6, 6]} />
          <meshBasicMaterial color={accentColor} />
        </mesh>
      </group>

      {/* Generous invisible mobile tap target */}
      <mesh>
        <sphereGeometry args={[0.3, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

function SongbirdMesh({
  bodyColor,
  bellyColor,
  wingColor,
  headRef,
  leftWingRef,
  rightWingRef,
}: {
  bodyColor: string;
  bellyColor: string;
  wingColor: string;
  headRef?: React.RefObject<THREE.Group | null>;
  leftWingRef?: React.RefObject<THREE.Group | null>;
  rightWingRef?: React.RefObject<THREE.Group | null>;
}) {
  return (
    <group>
      {/* Tiny orange feet resting cleanly on ground/post */}
      <mesh position={[-0.032, 0.008, 0.015]}>
        <cylinderGeometry args={[0.008, 0.01, 0.052, 6]} />
        <meshStandardMaterial color="#F79B52" roughness={0.38} />
      </mesh>
      <mesh position={[0.032, 0.008, 0.015]}>
        <cylinderGeometry args={[0.008, 0.01, 0.052, 6]} />
        <meshStandardMaterial color="#F79B52" roughness={0.38} />
      </mesh>

      {/* Plump round chibi body */}
      <mesh position={[0, 0.115, -0.01]} scale={[1.02, 0.92, 1.14]}>
        <sphereGeometry args={[0.095, 12, 10]} />
        <meshStandardMaterial color={bodyColor} roughness={0.34} />
      </mesh>
      {/* Soft cream belly patch */}
      <mesh position={[0, 0.098, 0.048]} scale={[0.82, 0.78, 0.7]}>
        <sphereGeometry args={[0.072, 10, 8]} />
        <meshStandardMaterial color={bellyColor} roughness={0.36} />
      </mesh>

      {/* Perky upturned tail feather */}
      <mesh position={[0, 0.125, -0.125]} rotation={[-0.58, 0, 0]} scale={[1.05, 0.32, 1.15]}>
        <coneGeometry args={[0.044, 0.11, 6]} />
        <meshStandardMaterial color={wingColor} roughness={0.34} />
      </mesh>

      {/* Left & Right folded chibi wings */}
      <group ref={leftWingRef} position={[-0.088, 0.12, -0.008]}>
        <mesh position={[-0.012, -0.01, -0.01]} rotation={[0.1, 0, 0.24]} scale={[0.42, 0.72, 1.12]}>
          <sphereGeometry args={[0.058, 8, 8]} />
          <meshStandardMaterial color={wingColor} roughness={0.32} />
        </mesh>
      </group>
      <group ref={rightWingRef} position={[0.088, 0.12, -0.008]}>
        <mesh position={[0.012, -0.01, -0.01]} rotation={[0.1, 0, -0.24]} scale={[0.42, 0.72, 1.12]}>
          <sphereGeometry args={[0.058, 8, 8]} />
          <meshStandardMaterial color={wingColor} roughness={0.32} />
        </mesh>
      </group>

      {/* Expressive chibi head */}
      <group ref={headRef} position={[0, 0.2, 0.042]}>
        <mesh>
          <sphereGeometry args={[0.074, 12, 10]} />
          <meshStandardMaterial color={bodyColor} roughness={0.32} />
        </mesh>
        {/* Tiny crown feather tuft */}
        <mesh position={[0, 0.072, -0.005]} rotation={[-0.25, 0, 0]}>
          <coneGeometry args={[0.018, 0.042, 6]} />
          <meshStandardMaterial color={wingColor} roughness={0.34} />
        </mesh>
        {/* Tiny bright orange beak */}
        <mesh position={[0, -0.006, 0.082]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.022, 0.048, 6]} />
          <meshStandardMaterial color="#FF9642" roughness={0.3} />
        </mesh>
        {/* Dark glossy eyes */}
        <mesh position={[-0.036, 0.012, 0.058]}>
          <sphereGeometry args={[0.013, 8, 8]} />
          <meshStandardMaterial color="#2A202D" roughness={0.18} />
        </mesh>
        <mesh position={[0.036, 0.012, 0.058]}>
          <sphereGeometry args={[0.013, 8, 8]} />
          <meshStandardMaterial color="#2A202D" roughness={0.18} />
        </mesh>
        {/* Rosy cheeks */}
        <mesh position={[-0.048, -0.01, 0.046]} scale={[1, 0.65, 0.6]}>
          <sphereGeometry args={[0.015, 6, 6]} />
          <meshBasicMaterial color="#FF9EBC" />
        </mesh>
        <mesh position={[0.048, -0.01, 0.046]} scale={[1, 0.65, 0.6]}>
          <sphereGeometry args={[0.015, 6, 6]} />
          <meshBasicMaterial color="#FF9EBC" />
        </mesh>
      </group>
    </group>
  );
}

/** Bird 1: Sky-blue chibi songbird perched atop the picket fence post at [-2.75, 0.56, -0.65] */
function PerchedSongbird({ soundEnabled }: { soundEnabled: boolean }) {
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);
  const hopRef = useRef(0);
  const drag = useMemo(() => createDragChecker(), []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;

    if (hopRef.current > 0) {
      hopRef.current = Math.max(0, hopRef.current - delta * 2.1);
    }
    const hop = hopRef.current;
    const hopY = Math.sin(hop * Math.PI) * 0.14;

    if (bodyRef.current) {
      bodyRef.current.position.y = hopY + Math.sin(t * 2.6) * 0.008;
      bodyRef.current.rotation.z = Math.sin(t * 1.4) * 0.045;
    }
    if (headRef.current) {
      // Curious little head turns & tilts
      const lookWave = Math.sin(t * 0.85);
      headRef.current.rotation.y = Math.sign(lookWave) * Math.pow(Math.abs(lookWave), 2.2) * 0.52;
      headRef.current.rotation.z = Math.sin(t * 1.7 + 0.5) * 0.12;
      headRef.current.rotation.x = Math.sin(t * 2.6) * 0.06;
    }
    const wingFlutter = hop > 0 ? Math.sin(hop * Math.PI * 5) * 0.65 : Math.max(0, Math.sin(t * 2.2) - 0.85) * 1.2;
    if (leftWingRef.current) leftWingRef.current.rotation.z = wingFlutter;
    if (rightWingRef.current) rightWingRef.current.rotation.z = -wingFlutter;
  });

  const handleTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    hopRef.current = 1;
    playCozyChime(soundEnabled);
  };

  return (
    <group
      position={[-2.75, 0.56, -0.65]}
      rotation={[0, 0.42, 0]}
      onPointerDown={drag.onPointerDown}
      onClick={handleTap}
    >
      <group ref={bodyRef}>
        <SongbirdMesh
          bodyColor="#9DD6FF"
          bellyColor="#F0F9FF"
          wingColor="#72B9F0"
          headRef={headRef}
          leftWingRef={leftWingRef}
          rightWingRef={rightWingRef}
        />
      </group>
      {/* Generous invisible tap target */}
      <mesh position={[0, 0.16, 0]}>
        <sphereGeometry args={[0.28, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/** Birds 2 & 3: Plump pastel grass birds doing cute periodic hops & scurrying aside near avatarTarget or on tap */
function GroundSongbird({
  config,
  soundEnabled,
}: {
  config: GroundBirdConfig;
  soundEnabled: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const drag = useMemo(() => createDragChecker(), []);

  const simRef = useRef({
    x: config.home[0],
    z: config.home[1],
    targetX: config.home[0],
    targetZ: config.home[1],
    yaw: config.initialYaw,
    nextHopTimer: 1.4 + (config.phase % 1.8),
    scurryBoost: 0,
    hopPhase: 0,
  });

  const triggerScurry = (awayFromX: number, awayFromZ: number) => {
    const sim = simRef.current;
    const dx = sim.x - awayFromX;
    const dz = sim.z - awayFromZ;
    const len = Math.hypot(dx, dz);
    const dirX = len > 0.05 ? dx / len : Math.cos(sim.yaw + 1.2);
    const dirZ = len > 0.05 ? dz / len : Math.sin(sim.yaw + 1.2);
    const scurryDist = 0.95;
    const [tx, tz] = clampToSafeGrass(sim.x + dirX * scurryDist, sim.z + dirZ * scurryDist);
    sim.targetX = tx;
    sim.targetZ = tz;
    sim.scurryBoost = 1;
    sim.nextHopTimer = 2.6;
  };

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const root = rootRef.current;
    if (!root) return;

    const sim = simRef.current;
    const avatarTarget = useGameStore.getState().avatarTarget;

    // Check if avatarTarget is approaching this grass bird
    const distToAvatar = Math.hypot(sim.x - avatarTarget[0], sim.z - avatarTarget[2]);
    if (distToAvatar < 1.25 && sim.scurryBoost < 0.25) {
      triggerScurry(avatarTarget[0], avatarTarget[2]);
    }

    if (sim.scurryBoost > 0) {
      sim.scurryBoost = Math.max(0, sim.scurryBoost - delta * 0.72);
    }

    const distToGoal = Math.hypot(sim.targetX - sim.x, sim.targetZ - sim.z);
    if (distToGoal > 0.04) {
      const moveSpeed = sim.scurryBoost > 0 ? 1.85 : 0.78;
      const step = Math.min(distToGoal, moveSpeed * delta);
      const ux = (sim.targetX - sim.x) / distToGoal;
      const uz = (sim.targetZ - sim.z) / distToGoal;
      sim.x += ux * step;
      sim.z += uz * step;
      sim.yaw = lerpAngle(sim.yaw, Math.atan2(ux, uz), Math.min(1, delta * 10));
      sim.hopPhase += delta * (sim.scurryBoost > 0 ? 14.5 : 9.5);
    } else {
      // Smoothly finish the current hop arc back to the ground
      if (sim.hopPhase % Math.PI > 0.08) {
        sim.hopPhase += delta * 10;
      } else {
        sim.hopPhase = 0;
      }

      sim.nextHopTimer -= delta;
      if (sim.nextHopTimer <= 0) {
        // Occasionally wander near home; return toward home if scurried far away
        const distHome = Math.hypot(sim.x - config.home[0], sim.z - config.home[1]);
        const avatarFarFromHome =
          Math.hypot(avatarTarget[0] - config.home[0], avatarTarget[2] - config.home[1]) > 1.7;

        if (distHome > 0.65 && avatarFarFromHome) {
          sim.targetX = config.home[0] + Math.sin(t + config.phase) * 0.22;
          sim.targetZ = config.home[1] + Math.cos(t + config.phase) * 0.22;
        } else {
          const hopAngle = t * 1.7 + config.phase * 2.3;
          const [tx, tz] = clampToSafeGrass(
            config.home[0] + Math.cos(hopAngle) * 0.38,
            config.home[1] + Math.sin(hopAngle) * 0.38
          );
          sim.targetX = tx;
          sim.targetZ = tz;
        }
        sim.nextHopTimer = 2.0 + Math.abs(Math.sin(t * 0.9 + config.phase)) * 1.9;
      }
    }

    const hopArc = distToGoal > 0.04 || sim.hopPhase > 0.01 ? Math.abs(Math.sin(sim.hopPhase)) : 0;
    const hopHeight = hopArc * (sim.scurryBoost > 0 ? 0.16 : 0.1);

    root.position.set(sim.x, getIslandSurfaceY(sim.x, sim.z) + 0.01, sim.z);
    root.rotation.y = sim.yaw;

    if (bodyRef.current) {
      bodyRef.current.position.y = hopHeight;
      bodyRef.current.rotation.x = distToGoal > 0.04 ? 0.12 : Math.sin(t * 2.1 + config.phase) * 0.04;
    }
    if (headRef.current) {
      headRef.current.rotation.y =
        distToGoal > 0.04 ? 0 : Math.sin(t * 1.3 + config.phase) * 0.38;
      // Cute occasional pecking nod when idle
      const peck = distToGoal <= 0.04 ? Math.max(0, Math.sin(t * 2.6 + config.phase) - 0.72) * 1.1 : 0;
      headRef.current.rotation.x = peck;
    }
    const wingAngle = hopArc * (sim.scurryBoost > 0 ? 0.85 : 0.42);
    if (leftWingRef.current) leftWingRef.current.rotation.z = wingAngle;
    if (rightWingRef.current) rightWingRef.current.rotation.z = -wingAngle;

    if (shadowRef.current) {
      const s = 1 - hopHeight * 1.8;
      shadowRef.current.scale.setScalar(Math.max(0.55, s));
    }
  });

  const handleTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    const avatarTarget = useGameStore.getState().avatarTarget;
    triggerScurry(avatarTarget[0], avatarTarget[2]);
    playCozyChime(soundEnabled);
  };

  return (
    <group
      ref={rootRef}
      position={[config.home[0], getIslandSurfaceY(config.home[0], config.home[1]) + 0.01, config.home[1]]}
      rotation={[0, config.initialYaw, 0]}
      onPointerDown={drag.onPointerDown}
      onClick={handleTap}
    >
      {/* Soft blob shadow */}
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]}>
        <circleGeometry args={[0.13, 12]} />
        <meshBasicMaterial color="#7C5E72" transparent opacity={0.14} depthWrite={false} />
      </mesh>

      <group ref={bodyRef}>
        <SongbirdMesh
          bodyColor={config.bodyColor}
          bellyColor={config.bellyColor}
          wingColor={config.wingColor}
          headRef={headRef}
          leftWingRef={leftWingRef}
          rightWingRef={rightWingRef}
        />
      </group>

      {/* Generous invisible tap target */}
      <mesh position={[0, 0.16, 0]}>
        <sphereGeometry args={[0.28, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/** 3. Chibi Cloud-Squirrel scurrying on flat left meadow [-3.12, 1.15] <-> [-3.05, 0.05] and nibbling its acorn */
function ChibiCloudSquirrel({ soundEnabled }: { soundEnabled: boolean }) {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const acornRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const excitedRef = useRef(0);
  const drag = useMemo(() => createDragChecker(), []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const root = rootRef.current;
    if (!root) return;

    if (excitedRef.current > 0) {
      excitedRef.current = Math.max(0, excitedRef.current - delta * 1.15);
    }
    const excited = excitedRef.current;

    // 11s cozy loop: scurry A->B (3s), nibble at B (2.5s), scurry B->A (3s), nibble at A (2.5s)
    const cycle = t % 11.0;
    const ax = -3.12;
    const az = 1.15;
    const bx = -3.05;
    const bz = 0.05;

    let x = ax;
    let z = az;
    let targetYaw = 0.5;
    let isRunning = false;
    let runBounce = 0;

    if (cycle < 3.0) {
      const p = cycle / 3.0;
      const smooth = p * p * (3 - 2 * p);
      x = ax + (bx - ax) * smooth + Math.sin(smooth * Math.PI) * 0.1;
      z = az + (bz - az) * smooth;
      const dx = (bx - ax) + Math.cos(smooth * Math.PI) * Math.PI * 0.1;
      const dz = bz - az;
      targetYaw = Math.atan2(dx, dz);
      isRunning = true;
      runBounce = Math.abs(Math.sin(p * Math.PI * 6));
    } else if (cycle < 5.5) {
      x = bx;
      z = bz;
      targetYaw = 0.85; // Turn warmly toward the courtyard while nibbling
    } else if (cycle < 8.5) {
      const p = (cycle - 5.5) / 3.0;
      const smooth = p * p * (3 - 2 * p);
      x = bx + (ax - bx) * smooth - Math.sin(smooth * Math.PI) * 0.08;
      z = bz + (az - bz) * smooth;
      const dx = (ax - bx) - Math.cos(smooth * Math.PI) * Math.PI * 0.08;
      const dz = az - bz;
      targetYaw = Math.atan2(dx, dz);
      isRunning = true;
      runBounce = Math.abs(Math.sin(p * Math.PI * 6));
    } else {
      x = ax;
      z = az;
      targetYaw = 0.65;
    }

    const excitedHop = excited > 0 ? Math.abs(Math.sin(excited * Math.PI * 2)) * 0.24 : 0;
    const hopY = runBounce * 0.12 + excitedHop;

    root.position.set(x, getIslandSurfaceY(x, z) + 0.01, z);
    root.rotation.y = lerpAngle(
      root.rotation.y,
      targetYaw + (excited > 0 ? Math.sin(excited * Math.PI * 2) * 0.45 : 0),
      Math.min(1, delta * 9)
    );

    if (bodyRef.current) {
      bodyRef.current.position.y = hopY;
      bodyRef.current.rotation.x = isRunning ? 0.16 : 0;
    }

    if (headRef.current) {
      if (!isRunning && excited <= 0.05) {
        // Cute rapid acorn nibbling nod
        headRef.current.rotation.x = 0.12 + Math.sin(t * 14) * 0.075;
        headRef.current.rotation.y = Math.sin(t * 1.8) * 0.14;
      } else {
        headRef.current.rotation.x = -0.05;
        headRef.current.rotation.y = 0;
      }
    }

    if (acornRef.current) {
      if (!isRunning) {
        acornRef.current.position.y = 0.165 + Math.sin(t * 14) * 0.012;
        acornRef.current.rotation.z = Math.sin(t * 14) * 0.12;
      } else {
        acornRef.current.position.y = 0.145;
        acornRef.current.rotation.z = 0;
      }
    }

    if (tailRef.current) {
      const wagSpeed = excited > 0 ? 18 : isRunning ? 10 : 3.2;
      const wagAmp = excited > 0 ? 0.28 : isRunning ? 0.16 : 0.08;
      tailRef.current.rotation.z = Math.sin(t * wagSpeed) * wagAmp;
      tailRef.current.rotation.x = (isRunning ? -0.18 : 0) + Math.cos(t * 3.5) * 0.06;
    }

    if (shadowRef.current) {
      shadowRef.current.scale.setScalar(Math.max(0.55, 1 - hopY * 1.4));
    }
  });

  const handleTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    excitedRef.current = 1;
    playCozyChime(soundEnabled);
  };

  return (
    <group
      ref={rootRef}
      position={[-3.12, getIslandSurfaceY(-3.12, 1.15) + 0.01, 1.15]}
      rotation={[0, 0.65, 0]}
      onPointerDown={drag.onPointerDown}
      onClick={handleTap}
    >
      {/* Soft blob shadow */}
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, -0.02]}>
        <circleGeometry args={[0.19, 14]} />
        <meshBasicMaterial color="#7C5E72" transparent opacity={0.15} depthWrite={false} />
      </mesh>

      <group ref={bodyRef}>
        {/* Little back feet */}
        <mesh position={[-0.055, 0.024, 0.03]} scale={[0.9, 0.55, 1.45]}>
          <sphereGeometry args={[0.036, 8, 6]} />
          <meshStandardMaterial color="#C88A60" roughness={0.42} />
        </mesh>
        <mesh position={[0.055, 0.024, 0.03]} scale={[0.9, 0.55, 1.45]}>
          <sphereGeometry args={[0.036, 8, 6]} />
          <meshStandardMaterial color="#C88A60" roughness={0.42} />
        </mesh>

        {/* Plump warm cinnamon-pastel body */}
        <mesh position={[0, 0.135, 0]} scale={[0.98, 1.12, 0.96]}>
          <sphereGeometry args={[0.112, 12, 10]} />
          <meshStandardMaterial color="#DC9B70" roughness={0.36} />
        </mesh>
        {/* Cream tummy patch */}
        <mesh position={[0, 0.125, 0.056]} scale={[0.78, 0.95, 0.65]}>
          <sphereGeometry args={[0.082, 10, 8]} />
          <meshStandardMaterial color="#FFF3E4" roughness={0.38} />
        </mesh>

        {/* Big curled upright fluffy cloud-tail */}
        <group ref={tailRef} position={[0, 0.1, -0.095]}>
          <mesh position={[0, 0.04, -0.045]} scale={[0.95, 1.05, 0.95]}>
            <sphereGeometry args={[0.082, 10, 8]} />
            <meshStandardMaterial color="#D48D60" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.155, -0.075]} scale={[1.08, 1.15, 1.0]}>
            <sphereGeometry args={[0.098, 12, 10]} />
            <meshStandardMaterial color="#E2A47A" roughness={0.36} />
          </mesh>
          <mesh position={[0, 0.27, -0.045]} scale={[1.1, 1.0, 1.05]}>
            <sphereGeometry args={[0.094, 12, 10]} />
            <meshStandardMaterial color="#F2C29E" roughness={0.35} />
          </mesh>
          {/* Soft cream curled tail tip */}
          <mesh position={[0, 0.305, 0.025]} scale={[0.95, 0.85, 0.95]}>
            <sphereGeometry args={[0.068, 10, 8]} />
            <meshStandardMaterial color="#FFF2E2" roughness={0.35} />
          </mesh>
        </group>

        {/* Little paws & Acorn held in front */}
        <group ref={acornRef} position={[0, 0.155, 0.125]}>
          {/* Left & right little paws */}
          <mesh position={[-0.046, 0, -0.02]} scale={[0.8, 0.7, 1.1]}>
            <sphereGeometry args={[0.026, 8, 6]} />
            <meshStandardMaterial color="#DC9B70" roughness={0.38} />
          </mesh>
          <mesh position={[0.046, 0, -0.02]} scale={[0.8, 0.7, 1.1]}>
            <sphereGeometry args={[0.026, 8, 6]} />
            <meshStandardMaterial color="#DC9B70" roughness={0.38} />
          </mesh>
          {/* Acorn nut */}
          <mesh position={[0, -0.008, 0.006]} scale={[0.92, 1.15, 0.92]}>
            <sphereGeometry args={[0.036, 8, 8]} />
            <meshStandardMaterial color="#C8874B" roughness={0.36} />
          </mesh>
          {/* Acorn cap */}
          <mesh position={[0, 0.022, 0.006]} scale={[1.08, 0.62, 1.08]}>
            <sphereGeometry args={[0.038, 8, 8]} />
            <meshStandardMaterial color="#7C4E34" roughness={0.44} />
          </mesh>
          {/* Tiny acorn stem */}
          <mesh position={[0, 0.046, 0.006]}>
            <cylinderGeometry args={[0.006, 0.008, 0.024, 6]} />
            <meshStandardMaterial color="#6A402A" roughness={0.44} />
          </mesh>
        </group>

        {/* Chibi squirrel head */}
        <group ref={headRef} position={[0, 0.275, 0.028]}>
          <mesh scale={[1.06, 0.96, 1.0]}>
            <sphereGeometry args={[0.095, 12, 10]} />
            <meshStandardMaterial color="#DC9B70" roughness={0.34} />
          </mesh>
          {/* Soft cream muzzle */}
          <mesh position={[0, -0.022, 0.075]} scale={[1.05, 0.78, 0.75]}>
            <sphereGeometry args={[0.042, 8, 8]} />
            <meshStandardMaterial color="#FFF3E4" roughness={0.36} />
          </mesh>
          {/* Tiny dark nose */}
          <mesh position={[0, -0.008, 0.104]}>
            <sphereGeometry args={[0.014, 6, 6]} />
            <meshStandardMaterial color="#4A3232" roughness={0.25} />
          </mesh>
          {/* Tiny rounded ears + pink inner ear */}
          <group position={[-0.062, 0.076, -0.008]} rotation={[0, 0, 0.24]}>
            <mesh scale={[0.85, 1.15, 0.65]}>
              <sphereGeometry args={[0.036, 8, 8]} />
              <meshStandardMaterial color="#D48D60" roughness={0.36} />
            </mesh>
            <mesh position={[0, 0, 0.015]} scale={[0.6, 0.8, 0.4]}>
              <sphereGeometry args={[0.026, 6, 6]} />
              <meshStandardMaterial color="#FFB4C8" roughness={0.35} />
            </mesh>
          </group>
          <group position={[0.062, 0.076, -0.008]} rotation={[0, 0, -0.24]}>
            <mesh scale={[0.85, 1.15, 0.65]}>
              <sphereGeometry args={[0.036, 8, 8]} />
              <meshStandardMaterial color="#D48D60" roughness={0.36} />
            </mesh>
            <mesh position={[0, 0, 0.015]} scale={[0.6, 0.8, 0.4]}>
              <sphereGeometry args={[0.026, 6, 6]} />
              <meshStandardMaterial color="#FFB4C8" roughness={0.35} />
            </mesh>
          </group>
          {/* Glossy dark eyes */}
          <mesh position={[-0.042, 0.014, 0.078]}>
            <sphereGeometry args={[0.016, 8, 8]} />
            <meshStandardMaterial color="#2A202D" roughness={0.18} />
          </mesh>
          <mesh position={[0.042, 0.014, 0.078]}>
            <sphereGeometry args={[0.016, 8, 8]} />
            <meshStandardMaterial color="#2A202D" roughness={0.18} />
          </mesh>
          {/* Rosy cheeks */}
          <mesh position={[-0.064, -0.014, 0.064]} scale={[1.1, 0.68, 0.6]}>
            <sphereGeometry args={[0.02, 8, 6]} />
            <meshBasicMaterial color="#FF9AB8" />
          </mesh>
          <mesh position={[0.064, -0.014, 0.064]} scale={[1.1, 0.68, 0.6]}>
            <sphereGeometry args={[0.02, 8, 6]} />
            <meshBasicMaterial color="#FF9AB8" />
          </mesh>
        </group>
      </group>

      {/* Generous invisible tap target */}
      <mesh position={[0, 0.22, 0]}>
        <sphereGeometry args={[0.35, 8, 6]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/** 4a. Cute tiny pastel Pond Duck paddling slowly in a circle inside the Lily-Pad Pond */
function PondDuck({ soundEnabled }: { soundEnabled: boolean }) {
  const duckRef = useRef<THREE.Group>(null);
  const wakeRef = useRef<THREE.Mesh>(null);
  const bobBoostRef = useRef(0);
  const drag = useMemo(() => createDragChecker(), []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const duck = duckRef.current;
    if (!duck) return;

    if (bobBoostRef.current > 0) {
      bobBoostRef.current = Math.max(0, bobBoostRef.current - delta * 1.4);
    }
    const boost = bobBoostRef.current;

    const cx = 3.45;
    const cz = 2.05;
    const r = 0.48;
    const angle = t * 0.42;

    const x = cx + Math.cos(angle) * r;
    const z = cz + Math.sin(angle) * r;
    const bob = Math.sin(t * 3.1) * 0.012 + Math.sin(boost * Math.PI * 2) * 0.045;

    // Tangent direction for counter-clockwise / clockwise swim heading
    const dx = -Math.sin(angle);
    const dz = Math.cos(angle);

    duck.position.set(x, 0.06 + bob, z);
    duck.rotation.y = Math.atan2(dx, dz);
    duck.rotation.z = Math.sin(t * 2.8) * 0.07;
    duck.rotation.x = Math.cos(t * 2.4) * 0.04 - boost * 0.12;

    if (wakeRef.current) {
      wakeRef.current.position.set(x, 0.044, z);
      const pulse = 1 + ((t * 0.75) % 1) * 0.42 + boost * 0.28;
      wakeRef.current.scale.set(pulse, pulse, 1);
      const mat = wakeRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = Math.max(0.08, (1 - ((t * 0.75) % 1)) * 0.45);
    }
  });

  const handleTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    bobBoostRef.current = 1;
    playCozyChime(soundEnabled);
  };

  return (
    <group>
      {/* Subtle concentric pond ripple around the duck */}
      <mesh ref={wakeRef} rotation={[-Math.PI / 2, 0, 0]} position={[3.93, 0.044, 2.05]}>
        <ringGeometry args={[0.13, 0.165, 18]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.42} depthWrite={false} />
      </mesh>

      <group
        ref={duckRef}
        position={[3.93, 0.06, 2.05]}
        onPointerDown={drag.onPointerDown}
        onClick={handleTap}
      >
        {/* Plump oval pastel-yellow duck body */}
        <mesh position={[0, 0.055, -0.01]} scale={[1.0, 0.78, 1.32]}>
          <sphereGeometry args={[0.105, 12, 10]} />
          <meshStandardMaterial color="#FFE88A" roughness={0.3} />
        </mesh>
        {/* Cute upturned tail */}
        <mesh position={[0, 0.095, -0.14]} rotation={[-0.68, 0, 0]}>
          <coneGeometry args={[0.042, 0.09, 6]} />
          <meshStandardMaterial color="#FFE88A" roughness={0.3} />
        </mesh>
        {/* Soft folded side wings */}
        <mesh position={[-0.095, 0.068, -0.015]} rotation={[0.08, 0, 0.18]} scale={[0.38, 0.65, 1.15]}>
          <sphereGeometry args={[0.065, 8, 8]} />
          <meshStandardMaterial color="#FFF5C4" roughness={0.32} />
        </mesh>
        <mesh position={[0.095, 0.068, -0.015]} rotation={[0.08, 0, -0.18]} scale={[0.38, 0.65, 1.15]}>
          <sphereGeometry args={[0.065, 8, 8]} />
          <meshStandardMaterial color="#FFF5C4" roughness={0.32} />
        </mesh>
        {/* Round chibi duck head */}
        <group position={[0, 0.165, 0.085]}>
          <mesh>
            <sphereGeometry args={[0.075, 12, 10]} />
            <meshStandardMaterial color="#FFE88A" roughness={0.28} />
          </mesh>
          {/* Rounded orange duck bill */}
          <mesh position={[0, -0.012, 0.082]} scale={[1.15, 0.52, 1.25]}>
            <sphereGeometry args={[0.036, 8, 8]} />
            <meshStandardMaterial color="#FF9B52" roughness={0.3} />
          </mesh>
          {/* Glossy dark eyes */}
          <mesh position={[-0.036, 0.014, 0.058]}>
            <sphereGeometry args={[0.013, 8, 8]} />
            <meshStandardMaterial color="#2A202D" roughness={0.18} />
          </mesh>
          <mesh position={[0.036, 0.014, 0.058]}>
            <sphereGeometry args={[0.013, 8, 8]} />
            <meshStandardMaterial color="#2A202D" roughness={0.18} />
          </mesh>
          {/* Rosy cheeks */}
          <mesh position={[-0.052, -0.008, 0.044]} scale={[1, 0.65, 0.6]}>
            <sphereGeometry args={[0.015, 6, 6]} />
            <meshBasicMaterial color="#FFA0BD" />
          </mesh>
          <mesh position={[0.052, -0.008, 0.044]} scale={[1, 0.65, 0.6]}>
            <sphereGeometry args={[0.015, 6, 6]} />
            <meshBasicMaterial color="#FFA0BD" />
          </mesh>
        </group>

        {/* Generous invisible tap target */}
        <mesh position={[0, 0.12, 0]}>
          <sphereGeometry args={[0.32, 8, 6]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

/** 4b. Miniature pastel Sailboat rocking gently in the ocean beside the wooden pier at [5.25, -0.34, 6.85] */
function MiniSailboat({
  palette,
  soundEnabled,
}: {
  palette: IslandPalette;
  soundEnabled: boolean;
}) {
  const boatRef = useRef<THREE.Group>(null);
  const pennantRef = useRef<THREE.Group>(null);
  const foamRef = useRef<THREE.Mesh>(null);
  const rockBoostRef = useRef(0);
  const drag = useMemo(() => createDragChecker(), []);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const boat = boatRef.current;
    if (!boat) return;

    if (rockBoostRef.current > 0) {
      rockBoostRef.current = Math.max(0, rockBoostRef.current - delta * 0.9);
    }
    const boost = rockBoostRef.current;

    boat.position.y = -0.34 + Math.sin(t * 1.45) * 0.032 + Math.sin(boost * Math.PI * 2) * 0.045;
    boat.rotation.z = Math.sin(t * 1.25 + 0.4) * 0.075 + Math.sin(boost * Math.PI * 3) * 0.14;
    boat.rotation.x = Math.cos(t * 1.05) * 0.045;
    boat.rotation.y = -0.58 + Math.sin(t * 0.55) * 0.06;

    if (pennantRef.current) {
      pennantRef.current.rotation.y = Math.sin(t * 4.5) * 0.24;
    }
    if (foamRef.current) {
      const s = 1 + Math.sin(t * 1.7) * 0.045;
      foamRef.current.scale.set(s, s, 1);
    }
  });

  const handleTap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (drag.isDrag(e)) return;
    rockBoostRef.current = 1;
    playCozyChime(soundEnabled);
  };

  return (
    <group>
      {/* Gentle water ripple ring around the hull */}
      <mesh
        ref={foamRef}
        rotation={[-Math.PI / 2, 0, -0.58]}
        position={[5.25, -0.402, 6.85]}
        scale={[0.82, 1.32, 1]}
      >
        <ringGeometry args={[0.42, 0.54, 20]} />
        <meshBasicMaterial color={palette.waterFoam} transparent opacity={0.62} depthWrite={false} />
      </mesh>

      <group
        ref={boatRef}
        position={[5.25, -0.34, 6.85]}
        rotation={[0, -0.58, 0]}
        onPointerDown={drag.onPointerDown}
        onClick={handleTap}
      >
        {/* Pastel cream rounded lower hull */}
        <mesh position={[0, 0.02, 0]} scale={[0.92, 0.58, 1.65]}>
          <sphereGeometry args={[0.32, 14, 10, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58]} />
          <meshStandardMaterial color="#FFF9F0" roughness={0.34} />
        </mesh>
        {/* Pastel hull accent stripe & gunwale */}
        <mesh position={[0, 0.045, 0]} scale={[0.94, 0.22, 1.66]}>
          <cylinderGeometry args={[0.315, 0.285, 0.42, 14]} />
          <meshStandardMaterial color={palette.roof} roughness={0.32} />
        </mesh>
        {/* Warm honey-wood deck & seat bench */}
        <mesh position={[0, 0.095, 0]} scale={[0.88, 1, 1.56]}>
          <cylinderGeometry args={[0.295, 0.295, 0.04, 14]} />
          <meshStandardMaterial color="#E5BE98" roughness={0.42} />
        </mesh>
        <mesh position={[0, 0.135, -0.14]}>
          <boxGeometry args={[0.38, 0.04, 0.14]} />
          <meshStandardMaterial color="#D4A47C" roughness={0.44} />
        </mesh>
        {/* Cute curved white rim trim */}
        <mesh position={[0, 0.125, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.92, 1.62, 1]}>
          <torusGeometry args={[0.295, 0.028, 8, 18]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
        </mesh>

        {/* Wooden mast & boom */}
        <mesh position={[0, 0.58, 0.04]}>
          <cylinderGeometry args={[0.022, 0.028, 0.96, 8]} />
          <meshStandardMaterial color="#C89872" roughness={0.44} />
        </mesh>
        <mesh position={[0, 0.28, -0.16]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.46, 6]} />
          <meshStandardMaterial color="#C89872" roughness={0.44} />
        </mesh>

        {/* Main pastel sail (cream with gentle berry/island-accent stripe) */}
        <mesh position={[0.015, 0.62, -0.13]} rotation={[0, 0.12, 0]} scale={[0.2, 1.0, 0.72]}>
          <coneGeometry args={[0.36, 0.72, 4]} />
          <meshStandardMaterial color="#FFFDF7" roughness={0.3} />
        </mesh>
        <mesh position={[0.022, 0.44, -0.13]} rotation={[0, 0.12, 0]} scale={[0.24, 0.22, 0.76]}>
          <cylinderGeometry args={[0.28, 0.34, 0.42, 4]} />
          <meshStandardMaterial color={palette.door} roughness={0.32} />
        </mesh>

        {/* Smaller front jib sail */}
        <mesh position={[-0.01, 0.46, 0.23]} rotation={[0.18, -0.1, 0]} scale={[0.16, 0.85, 0.56]}>
          <coneGeometry args={[0.24, 0.52, 4]} />
          <meshStandardMaterial color="#FFEAF2" roughness={0.3} />
        </mesh>

        {/* Tiny fluttering masthead pennant */}
        <group ref={pennantRef} position={[0, 1.03, 0.04]}>
          <mesh position={[0, 0, -0.095]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.35, 1, 0.42]}>
            <coneGeometry args={[0.085, 0.2, 4]} />
            <meshStandardMaterial color={palette.roof} roughness={0.28} />
          </mesh>
        </group>

        {/* Generous invisible mobile tap target */}
        <mesh position={[0, 0.48, 0]}>
          <boxGeometry args={[0.85, 1.15, 1.25]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

/** 5. Island-Specific Ambient Particles (15 lightweight low-poly meshes in a single useFrame loop) */
function IslandAmbientParticles({
  islandId,
  palette,
}: {
  islandId: IslandId;
  palette: IslandPalette;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const isFireflies = islandId === 'starlight-lagoon';

  const petalColors = useMemo(
    () => [
      palette.flowerColors[0],
      palette.treeA,
      palette.flowerColors[2],
      '#FFF8FB',
    ],
    [palette]
  );

  const fireflyColors = useMemo(() => ['#FFE885', '#9DF4FF', '#FFF3B0'], []);

  useFrame((state) => {
    const group = groupRef.current;
    if (!group) return;
    const t = state.clock.elapsedTime;
    const children = group.children;

    for (let i = 0; i < children.length; i++) {
      const mesh = children[i] as THREE.Mesh;
      const spec = AMBIENT_PARTICLES[i];
      if (!mesh || !spec) continue;

      if (isFireflies) {
        // Softly glowing, drifting golden/aqua fireflies over meadow & pond
        const u = t * spec.swayFreq * 0.55 + spec.phase;
        mesh.position.x = spec.baseX + Math.sin(u) * spec.radius;
        mesh.position.z = spec.baseZ + Math.cos(u * 0.85 + spec.phase) * spec.radius;
        mesh.position.y =
          (spec.isPondFirefly ? 0.38 : 0.45) +
          ((spec.startY * 0.45) % 1.45) +
          Math.sin(t * 1.15 + spec.phase) * 0.28;

        const pulse = 0.5 + 0.5 * Math.sin(t * 2.4 + spec.phase * 1.7);
        const s = spec.scale * (0.62 + pulse * 0.62);
        mesh.scale.setScalar(s);
        mesh.rotation.y = t * 1.2 + spec.phase;

        const mat = mesh.material as THREE.MeshStandardMaterial;
        if (mat && 'emissiveIntensity' in mat) {
          mat.emissiveIntensity = 0.55 + pulse * 1.25;
        }
      } else {
        // Softly drifting pastel blossom petals floating gently down over the island
        const fallRange = 3.6;
        const progress = ((t * spec.fallSpeed + spec.startY) % fallRange) / fallRange;
        const y = 3.7 - progress * 3.58; // 3.7 -> 0.12

        // Smooth fade/scale at top spawn and near grass landing so looping has zero pop
        const edgeFade = Math.min(progress * 6, (1 - progress) * 6, 1);
        const s = spec.scale * Math.max(0.01, edgeFade);

        const drift = t * spec.swayFreq + spec.phase;
        mesh.position.x = spec.baseX + Math.sin(drift) * spec.swayAmp;
        mesh.position.z = spec.baseZ + Math.cos(drift * 0.78 + 0.8) * spec.swayAmp;
        mesh.position.y = y;

        mesh.rotation.x = t * 1.3 + spec.phase;
        mesh.rotation.y = t * 1.7 + spec.phase * 0.6;
        mesh.rotation.z = Math.sin(drift * 1.4) * 0.7;
        mesh.scale.set(s * 1.35, s * 0.24, s * 0.82);
      }
    }
  });

  return (
    <group ref={groupRef}>
      {AMBIENT_PARTICLES.map((spec, idx) =>
        isFireflies ? (
          <mesh key={`firefly-${idx}`} position={[spec.baseX, spec.startY, spec.baseZ]}>
            <octahedronGeometry args={[0.044, 0]} />
            <meshStandardMaterial
              color={fireflyColors[spec.colorIdx % fireflyColors.length]}
              emissive={fireflyColors[spec.colorIdx % fireflyColors.length]}
              emissiveIntensity={1.1}
              roughness={0.2}
            />
          </mesh>
        ) : (
          <mesh key={`petal-${idx}`} position={[spec.baseX, spec.startY, spec.baseZ]}>
            <sphereGeometry args={[0.046, 6, 4]} />
            <meshStandardMaterial
              color={petalColors[spec.colorIdx % petalColors.length]}
              roughness={0.32}
            />
          </mesh>
        )
      )}
    </group>
  );
}
