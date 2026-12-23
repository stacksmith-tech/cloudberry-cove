import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { ISLANDS } from '../data/catalog';
import { COTTAGE_SLOTS, FURNITURE_CATALOG } from '../data/furnitureCatalog';
import { useGameStore } from '../store/useGameStore';
import type { CottageSlotId, FurnitureItem } from '../types/game';
import { playCozyChime } from '../utils/sound';
import { FurnitureMesh } from './FurnitureMesh';
import { getSkyColors, resolveTimeOfDay, SkyWeather } from './SkyWeather';

const FLOOR_PLANK_COLORS = [
  '#F5DEC4',
  '#F2D6B7',
  '#F7E3CC',
  '#F3D9BC',
  '#F6E0C7',
  '#F2D6B7',
  '#F5DEC4',
];

/** Friendly nearby walk destinations when tapping cozy furniture outside Decorate Mode */
const INTERACT_WALK_TARGETS: Partial<Record<CottageSlotId, [number, number, number]>> = {
  bed: [-0.78, 0, -0.78],
  table: [0.1, 0, 1.15],
  plushie: [-0.82, 0, 0.15],
};

export function CottageInterior() {
  const activeIslandId = useGameStore((s) => s.activeIslandId);
  const cottageState = useGameStore((s) => s.cottageState);
  const decorateMode = useGameStore((s) => s.decorateMode);
  const selectedCottageSlot = useGameStore((s) => s.selectedCottageSlot);
  const soundEnabled = useGameStore((s) => s.soundEnabled);
  const walkMarker = useGameStore((s) => s.walkMarker);
  const worldState = useGameStore((s) => s.worldState);
  const timeOfDayMode = useGameStore((s) => s.timeOfDayMode);
  const setSelectedCottageSlot = useGameStore((s) => s.setSelectedCottageSlot);
  const toggleLamp = useGameStore((s) => s.toggleLamp);
  const setAvatarTarget = useGameStore((s) => s.setAvatarTarget);
  const sitAtSpot = useGameStore((s) => s.sitAtSpot);

  const [todTick, setTodTick] = useState(0);
  useEffect(() => {
    if (timeOfDayMode !== 'auto') return;
    const id = window.setInterval(() => setTodTick((v) => v + 1), 60_000);
    return () => window.clearInterval(id);
  }, [timeOfDayMode]);

  const island = useMemo(
    () => ISLANDS.find((i) => i.id === activeIslandId) ?? ISLANDS[0],
    [activeIslandId]
  );

  const tod = useMemo(
    () => resolveTimeOfDay(timeOfDayMode),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [timeOfDayMode, todTick]
  );

  const windowSky = useMemo(
    () => getSkyColors(island.palette, tod, worldState.weather),
    [island.palette, tod, worldState.weather]
  );

  const furnitureMap = useMemo(() => {
    const map = new Map<string, FurnitureItem>();
    for (const item of FURNITURE_CATALOG) {
      map.set(item.id, item);
    }
    return map;
  }, []);

  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const windowCloudRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (windowCloudRef.current) {
      windowCloudRef.current.position.x = Math.sin(t * 0.35) * 0.18;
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
    return moved > 10;
  };

  const handleFloorClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isDragGesture(e)) return;

    const x = THREE.MathUtils.clamp(e.point.x, -2.05, 2.05);
    const z = THREE.MathUtils.clamp(e.point.z, -1.55, 1.95);
    setAvatarTarget([x, 0, z]);
  };

  const handleSlotTap = (slotId: CottageSlotId, hasItem: boolean, e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (isDragGesture(e)) return;

    if (decorateMode) {
      setSelectedCottageSlot(slotId);
      playCozyChime(soundEnabled);
      return;
    }

    if (slotId === 'lamp') {
      toggleLamp();
      playCozyChime(soundEnabled);
      return;
    }

    if (hasItem && slotId === 'bed') {
      playCozyChime(soundEnabled);
      sitAtSpot('cottage-bed');
      return;
    }

    if (hasItem && slotId === 'table') {
      playCozyChime(soundEnabled);
      sitAtSpot('cottage-tea');
      return;
    }

    if (hasItem && slotId === 'plushie') {
      playCozyChime(soundEnabled);
      const target = INTERACT_WALK_TARGETS[slotId];
      if (target) {
        setAvatarTarget(target);
      }
    }
  };

  // Soft pastel wainscoting color harmonized with active island
  const wainscotColor =
    activeIslandId === 'starlight-lagoon'
      ? '#E7E0FA'
      : activeIslandId === 'matcha-meadow'
        ? '#E2F0DA'
        : '#FBE1EC';

  const curtainColor =
    activeIslandId === 'starlight-lagoon'
      ? '#DDD4FF'
      : activeIslandId === 'matcha-meadow'
        ? '#DFF2D8'
        : '#FFD6E6';

  return (
    <group>
      {/* Dollhouse Diorama Foundation Base */}
      <mesh position={[0, -0.17, 0]}>
        <boxGeometry args={[5.44, 0.24, 5.44]} />
        <meshStandardMaterial color="#E6C6A6" roughness={0.44} />
      </mesh>
      <mesh position={[0, -0.32, 0]}>
        <boxGeometry args={[5.54, 0.08, 5.54]} />
        <meshStandardMaterial color="#FFF3E6" roughness={0.4} />
      </mesh>

      {/* Main Tap-to-Walk Honey-Cream Wooden Floor (5.2 x 5.2, top surface at y = 0) */}
      <mesh
        position={[0, -0.025, 0]}
        onPointerDown={handlePointerDown}
        onClick={handleFloorClick}
      >
        <boxGeometry args={[5.2, 0.05, 5.2]} />
        <meshStandardMaterial color="#F5DEC4" roughness={0.38} />
      </mesh>

      {/* Subtle Wooden Floorboard Plank Strips */}
      {FLOOR_PLANK_COLORS.map((plankColor, idx) => {
        const plankW = 5.2 / FLOOR_PLANK_COLORS.length;
        const x = -2.6 + plankW * (idx + 0.5);
        return (
          <group key={idx}>
            <mesh position={[x, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[plankW - 0.02, 5.16]} />
              <meshStandardMaterial color={plankColor} roughness={0.38} />
            </mesh>
          </group>
        );
      })}

      {/* ─────────────────── BACK CUTAWAY WALL (-Z) ─────────────────── */}
      <group position={[0, 0, -2.61]}>
        {/* Main warm cream wall */}
        <mesh position={[0, 1.42, 0]}>
          <boxGeometry args={[5.42, 2.84, 0.18]} />
          <meshStandardMaterial color="#FFF8EE" roughness={0.36} />
        </mesh>
        {/* Pastel wainscoting lower paneling */}
        <mesh position={[0, 0.44, 0.095]}>
          <boxGeometry args={[5.22, 0.84, 0.025]} />
          <meshStandardMaterial color={wainscotColor} roughness={0.38} />
        </mesh>
        {/* Baseboard & chair rail trim */}
        <mesh position={[0, 0.055, 0.11]}>
          <boxGeometry args={[5.24, 0.11, 0.035]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.87, 0.11]}>
          <boxGeometry args={[5.24, 0.06, 0.04]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.32} />
        </mesh>
        {/* Crown molding cap */}
        <mesh position={[0, 2.85, 0.02]}>
          <boxGeometry args={[5.48, 0.08, 0.24]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
        </mesh>

        {/* Large Arched Bay Window showing active island's pastel sky */}
        <group position={[0.14, 1.72, 0.105]}>
          {/* Outer arched cream frame */}
          <mesh position={[0, -0.18, 0]}>
            <boxGeometry args={[1.68, 0.68, 0.06]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.84, 0.84, 0.06, 24, 1, false, Math.PI / 2, Math.PI]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
          </mesh>

          {/* Soft Pastel Sky Backing (Upper skyTop + Lower skyBottom) */}
          <mesh position={[0, 0.16, 0.028]}>
            <circleGeometry args={[0.74, 24, 0, Math.PI]} />
            <meshBasicMaterial color={windowSky.skyTop} />
          </mesh>
          <mesh position={[0, -0.01, 0.028]}>
            <planeGeometry args={[1.48, 0.34]} />
            <meshBasicMaterial color={windowSky.skyTop} />
          </mesh>
          <mesh position={[0, -0.33, 0.029]}>
            <planeGeometry args={[1.48, 0.3]} />
            <meshBasicMaterial color={windowSky.skyBottom} />
          </mesh>

          {/* Tiny drifting pastel window clouds */}
          <group ref={windowCloudRef} position={[0, 0.24, 0.036]}>
            <mesh position={[-0.24, 0.08, 0]} scale={[1.35, 0.72, 0.3]}>
              <sphereGeometry args={[0.13, 10, 10]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.9} />
            </mesh>
            <mesh position={[0.24, -0.08, 0]} scale={[1.25, 0.68, 0.3]}>
              <sphereGeometry args={[0.11, 10, 10]} />
              <meshBasicMaterial color="#FFFFFF" transparent opacity={0.85} />
            </mesh>
          </group>

          {/* Window muntin crossbars */}
          <mesh position={[0, 0.2, 0.042]}>
            <boxGeometry args={[0.045, 1.38, 0.025]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.14, 0.042]}>
            <boxGeometry args={[1.5, 0.045, 0.025]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
          </mesh>

          {/* Protruding cozy windowsill */}
          <mesh position={[0, -0.54, 0.09]}>
            <boxGeometry args={[1.86, 0.08, 0.22]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.32} />
          </mesh>

          {/* Curtain rod + golden finials */}
          <mesh position={[0, 1.02, 0.09]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.022, 0.022, 2.04, 10]} />
            <meshStandardMaterial color="#E6C387" roughness={0.28} />
          </mesh>
          {[-1.03, 1.03].map((x, i) => (
            <mesh key={i} position={[x, 1.02, 0.09]}>
              <sphereGeometry args={[0.048, 10, 10]} />
              <meshStandardMaterial color="#FFD678" roughness={0.25} />
            </mesh>
          ))}

          {/* Sheer pastel curtains on left & right */}
          {[-0.82, 0.82].map((x, idx) => (
            <group key={idx} position={[x, 0.14, 0.085]}>
              <mesh position={[0, 0.11, 0]}>
                <cylinderGeometry args={[0.1, 0.14, 1.48, 10]} />
                <meshStandardMaterial
                  color={curtainColor}
                  roughness={0.42}
                  transparent
                  opacity={0.92}
                />
              </mesh>
              {/* Cute berry tie-back band */}
              <mesh position={[0, -0.14, 0.03]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.12, 0.022, 6, 14]} />
                <meshStandardMaterial color="#D65A8A" roughness={0.3} />
              </mesh>
            </group>
          ))}
        </group>
      </group>

      {/* ─────────────────── LEFT CUTAWAY WALL (-X) ─────────────────── */}
      <group position={[-2.61, 0, 0]}>
        {/* Main warm cream wall */}
        <mesh position={[0, 1.42, 0]}>
          <boxGeometry args={[0.18, 2.84, 5.24]} />
          <meshStandardMaterial color="#FFF8EE" roughness={0.36} />
        </mesh>
        {/* Pastel wainscoting */}
        <mesh position={[0.095, 0.44, 0]}>
          <boxGeometry args={[0.025, 0.84, 5.2]} />
          <meshStandardMaterial color={wainscotColor} roughness={0.38} />
        </mesh>
        {/* Baseboard & chair rail */}
        <mesh position={[0.11, 0.055, 0]}>
          <boxGeometry args={[0.035, 0.11, 5.22]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.32} />
        </mesh>
        <mesh position={[0.11, 0.87, 0]}>
          <boxGeometry args={[0.04, 0.06, 5.22]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.32} />
        </mesh>
        {/* Crown molding cap */}
        <mesh position={[0.02, 2.85, 0]}>
          <boxGeometry args={[0.24, 0.08, 5.44]} />
          <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
        </mesh>

        {/* Cozy Framed Pastel Cloudberry Painting on Left Wall */}
        <group position={[0.115, 1.72, -0.35]} rotation={[0, Math.PI / 2, 0]}>
          <mesh>
            <boxGeometry args={[0.92, 0.72, 0.045]} />
            <meshStandardMaterial color="#E6C29F" roughness={0.36} />
          </mesh>
          <mesh position={[0, 0, 0.026]}>
            <planeGeometry args={[0.78, 0.58]} />
            <meshBasicMaterial color={island.palette.skyBottom} />
          </mesh>
          {/* Miniature painted pastel hill + puff cloud */}
          <mesh position={[0, -0.14, 0.03]} scale={[1.6, 0.55, 0.2]}>
            <circleGeometry args={[0.24, 16, 0, Math.PI]} />
            <meshBasicMaterial color={island.palette.grass} />
          </mesh>
          <mesh position={[0.16, 0.12, 0.032]}>
            <circleGeometry args={[0.085, 12]} />
            <meshBasicMaterial color="#FFF4B8" />
          </mesh>
        </group>

        {/* Small Pastel Wall Garland Pennants */}
        {[-1.4, -1.05, -0.7, 0.45, 0.8, 1.15].map((zPos, i) => (
          <mesh
            key={i}
            position={[0.11, 2.38 - Math.abs(i - 2.5) * 0.04, zPos]}
            rotation={[Math.PI, Math.PI / 2, 0]}
          >
            <coneGeometry args={[0.09, 0.16, 3]} />
            <meshStandardMaterial
              color={i % 3 === 0 ? '#FFB8D2' : i % 3 === 1 ? '#FFE49E' : '#B5E6D3'}
              roughness={0.36}
            />
          </mesh>
        ))}
      </group>

      {/* Subtle Wooden Welcome Mat & Door Threshold Hint on Front-Right Edge */}
      <group position={[1.55, 0.012, 2.28]}>
        {/* Wooden threshold sill strip */}
        <mesh position={[0, 0.015, 0.28]}>
          <boxGeometry args={[1.18, 0.038, 0.14]} />
          <meshStandardMaterial color="#DFB895" roughness={0.4} />
        </mesh>
        {/* Cozy woven pastel welcome mat */}
        <mesh position={[0, 0.008, -0.06]}>
          <boxGeometry args={[0.92, 0.02, 0.52]} />
          <meshStandardMaterial color="#F7C2D5" roughness={0.44} />
        </mesh>
        <mesh position={[0, 0.014, -0.06]}>
          <boxGeometry args={[0.78, 0.018, 0.38]} />
          <meshStandardMaterial color="#FFF7F2" roughness={0.44} />
        </mesh>
        {/* Cute mini doorway side trim posts (low cutaway hint) */}
        {[-0.56, 0.56].map((x, idx) => (
          <mesh key={idx} position={[x, 0.18, 0.28]}>
            <boxGeometry args={[0.09, 0.34, 0.12]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.34} />
          </mesh>
        ))}
      </group>

      {/* ─────────────────── 8 SNAP-GRID FURNITURE SLOTS ─────────────────── */}
      {COTTAGE_SLOTS.map((slot) => {
        const placed = cottageState.placed[slot.id];
        const item = placed ? furnitureMap.get(placed.itemId) : undefined;
        const isSelected = selectedCottageSlot === slot.id;
        // Layer table ring slightly above rug ring so both concentric slots are effortlessly tappable
        const ringY = slot.id === 'rug' ? 0.028 : slot.id === 'table' ? 0.056 : 0.035;

        return (
          <group key={slot.id} position={slot.position}>
            {/* Placed Furniture 3D Mesh */}
            {placed && item && (
              <group
                rotation={[0, (placed.rotation * Math.PI) / 180, 0]}
                onPointerDown={handlePointerDown}
                onClick={(e) => handleSlotTap(slot.id, true, e)}
              >
                <FurnitureMesh item={item} lampOn={cottageState.lampOn} />
              </group>
            )}

            {/* Glowing Snap-Grid Slot Ring in Decorate Mode */}
            {decorateMode && (
              <SlotSnapRing
                radius={slot.radius}
                y={ringY}
                selected={isSelected}
                occupied={Boolean(placed && item)}
                onPointerDown={handlePointerDown}
                onClick={(e) => handleSlotTap(slot.id, Boolean(placed && item), e)}
              />
            )}
          </group>
        );
      })}

      {/* Tap-to-Walk Floor Ripple Feedback */}
      {walkMarker && (
        <CottageWalkRipple x={walkMarker.x} z={walkMarker.z} nonce={walkMarker.nonce} />
      )}

      {/* Cozy Rain Streaks Visible Outside the Arched Bay Window */}
      <SkyWeather palette={island.palette} tod={tod} weather={worldState.weather} indoors />
    </group>
  );
}

function SlotSnapRing({
  radius,
  y,
  selected,
  occupied,
  onPointerDown,
  onClick,
}: {
  radius: number;
  y: number;
  selected: boolean;
  occupied: boolean;
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
  onClick: (e: ThreeEvent<MouseEvent>) => void;
}) {
  const ringRef = useRef<THREE.Mesh>(null);
  const fillRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (ringRef.current) {
      const pulse = selected ? 1 + Math.sin(t * 4.2) * 0.045 : 1 + Math.sin(t * 2.2) * 0.015;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
    if (fillRef.current) {
      const mat = fillRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = selected ? 0.24 + Math.sin(t * 4.2) * 0.08 : occupied ? 0.1 : 0.14;
    }
  });

  const ringColor = selected ? '#D65A8A' : occupied ? '#8ED9B8' : '#FFFDF9';
  const fillColor = selected ? '#FF9CC2' : occupied ? '#B6EED6' : '#FFE8F1';

  return (
    <group position={[0, y, 0]}>
      {/* Tappable translucent disc */}
      <mesh
        ref={fillRef}
        rotation={[-Math.PI / 2, 0, 0]}
        onPointerDown={onPointerDown}
        onClick={onClick}
      >
        <circleGeometry args={[radius, 28]} />
        <meshBasicMaterial color={fillColor} transparent opacity={0.14} depthWrite={false} />
      </mesh>
      {/* Glowing outline ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]}>
        <ringGeometry args={[Math.max(0.18, radius - 0.08), radius, 32]} />
        <meshBasicMaterial
          color={ringColor}
          transparent
          opacity={selected ? 0.95 : 0.78}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

function CottageWalkRipple({ x, z, nonce }: { x: number; z: number; nonce: number }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const ageRef = useRef(0);
  const lastNonce = useRef(nonce);

  useFrame((_, rawDelta) => {
    if (nonce !== lastNonce.current) {
      lastNonce.current = nonce;
      ageRef.current = 0;
    }
    const delta = Math.min(rawDelta, 0.05);
    ageRef.current += delta;
    const mesh = ringRef.current;
    if (!mesh) return;

    const duration = 0.65;
    if (ageRef.current > duration) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    const p = ageRef.current / duration;
    const s = 0.4 + p * 0.85;
    mesh.scale.set(s, s, 1);
    const mat = mesh.material as THREE.MeshBasicMaterial;
    mat.opacity = (1 - p) * 0.8;
  });

  return (
    <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.045, z]}>
      <ringGeometry args={[0.2, 0.28, 22]} />
      <meshBasicMaterial color="#D65A8A" transparent opacity={0.8} depthWrite={false} />
    </mesh>
  );
}
