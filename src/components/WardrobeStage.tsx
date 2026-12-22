import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import {
  Crown,
  Footprints,
  RotateCcw,
  Shirt,
  Sparkles,
} from 'lucide-react';
import { AvatarRig } from '../scene/AvatarRig';
import type { AvatarSpecies, EquippedOutfit, OutfitSlot } from '../types/game';

export interface WardrobeStageProps {
  species?: AvatarSpecies;
  activeSlot: OutfitSlot | null;
  onSelectSlot: (slot: OutfitSlot | null) => void;
  equippedOutfit: EquippedOutfit;
  previewOutfit: EquippedOutfit | null;
  previewLabel?: string | null;
  onClearPreview?: () => void;
  pearls: number;
}

const STAGE_SLOTS: {
  id: OutfitSlot;
  label: string;
  Icon: typeof Crown;
}[] = [
  { id: 'hat', label: 'Hat', Icon: Crown },
  { id: 'top', label: 'Top', Icon: Shirt },
  { id: 'bottom', label: 'Bottom', Icon: Footprints },
  { id: 'accessory', label: 'Accessory', Icon: Sparkles },
];

interface FloatingDot {
  angle: number;
  radius: number;
  baseY: number;
  speed: number;
  bobSpeed: number;
  phase: number;
  size: number;
  color: string;
}

const STAGE_SPARKLE_COLORS = [
  '#FFD678',
  '#FFA3C5',
  '#8ECBF8',
  '#9AE0C2',
  '#D2B6FA',
];

function PastelPedestal() {
  return (
    <group position={[0, 0, 0]}>
      {/* Main cream cushion pedestal */}
      <mesh position={[0, -0.055, 0]}>
        <cylinderGeometry args={[0.76, 0.82, 0.09, 28]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.36} metalness={0.02} />
      </mesh>

      {/* Soft blush scalloped rim */}
      <mesh position={[0, -0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.78, 0.03, 10, 32]} />
        <meshStandardMaterial color="#FFD4E5" roughness={0.3} metalness={0.04} />
      </mesh>

      {/* Subtle pastel top stage ring */}
      <mesh position={[0, -0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.44, 0.68, 28]} />
        <meshBasicMaterial color="#FFE9F2" transparent opacity={0.62} />
      </mesh>

      {/* Lower sky-pastel tier */}
      <mesh position={[0, -0.13, 0]}>
        <cylinderGeometry args={[0.86, 0.92, 0.065, 28]} />
        <meshStandardMaterial color="#D8EEFF" roughness={0.42} metalness={0.02} />
      </mesh>
    </group>
  );
}

function FloatingStageSparkles() {
  const groupRef = useRef<THREE.Group>(null);

  const dots = useMemo<FloatingDot[]>(
    () =>
      Array.from({ length: 8 }, (_, idx) => ({
        angle: (idx / 8) * Math.PI * 2,
        radius: 0.88 + (idx % 3) * 0.14,
        baseY: 0.28 + (idx % 4) * 0.28,
        speed: 0.22 + (idx % 3) * 0.07,
        bobSpeed: 1.4 + (idx % 3) * 0.45,
        phase: idx * 0.9,
        size: 0.028 + (idx % 2) * 0.014,
        color: STAGE_SPARKLE_COLORS[idx % STAGE_SPARKLE_COLORS.length],
      })),
    []
  );

  useFrame(({ clock }) => {
    const group = groupRef.current;
    if (!group) return;
    const t = clock.elapsedTime;
    group.children.forEach((child, idx) => {
      const dot = dots[idx];
      if (!dot) return;
      const a = dot.angle + t * dot.speed;
      child.position.set(
        Math.cos(a) * dot.radius,
        dot.baseY + Math.sin(t * dot.bobSpeed + dot.phase) * 0.075,
        Math.sin(a) * dot.radius
      );
      const twinkle = 0.78 + Math.sin(t * 2.6 + dot.phase) * 0.28;
      child.scale.setScalar(twinkle);
      child.rotation.y = t * 1.4 + dot.phase;
    });
  });

  return (
    <group ref={groupRef}>
      {dots.map((dot, idx) => (
        <mesh key={idx} position={[dot.radius, dot.baseY, 0]}>
          <octahedronGeometry args={[dot.size, 0]} />
          <meshStandardMaterial
            color={dot.color}
            emissive={dot.color}
            emissiveIntensity={0.35}
            roughness={0.25}
          />
        </mesh>
      ))}
    </group>
  );
}

export function WardrobeStage({
  species = 'cloud-pup',
  activeSlot,
  onSelectSlot,
  equippedOutfit,
  previewOutfit,
  previewLabel,
  onClearPreview,
  pearls,
}: WardrobeStageProps) {
  const isPreviewing = previewOutfit !== null;

  return (
    <div
      className="relative h-[195px] w-full overflow-hidden rounded-[22px] border-2 border-white/95 shadow-[0_8px_22px_rgba(154,102,128,0.12)]"
      style={{
        background:
          'linear-gradient(180deg, #DFF1FF 0%, #F4F7FF 48%, #FFF3F7 100%)',
      }}
    >
      {/* Decorative soft bokeh clouds behind the 3D stage */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 right-10 h-20 w-20 rounded-full bg-white/55 blur-xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-2 left-16 h-16 w-24 rounded-full bg-[#FFE3EE]/55 blur-xl"
      />

      {/* Live 3D R3F Turntable Canvas */}
      <div className="canvas-touch-lock absolute inset-0 h-full w-full">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 1.4, 3.22], fov: 35, near: 0.1, far: 30 }}
          gl={{
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
          }}
        >
          {/* Soft pastel hemisphere + warm key & cool sky rim lights */}
          <hemisphereLight args={['#FFF9FD', '#CFE8F9', 1.35]} />
          <directionalLight position={[3.5, 6, 4.5]} intensity={1.15} color="#FFF4E8" />
          <directionalLight position={[-4, 3.5, -3.5]} intensity={0.55} color="#D8EEFF" />

          <PastelPedestal />
          <FloatingStageSparkles />

          <AvatarRig
            turntableMode
            species={species}
            equippedOverride={previewOutfit ?? equippedOutfit}
          />

          <OrbitControls
            makeDefault
            target={[0, 0.72, 0]}
            enableZoom={false}
            enablePan={false}
            enableDamping
            dampingFactor={0.08}
            autoRotate
            autoRotateSpeed={1.2}
            rotateSpeed={0.85}
            minPolarAngle={Math.PI * 0.43}
            maxPolarAngle={Math.PI * 0.43}
          />
        </Canvas>
      </div>

      {/* Left Overlay: 4 Vertical Pastel Pill Slot Toggles */}
      <div
        role="group"
        aria-label="Outfit slot filters"
        className="pointer-events-none absolute top-2.5 bottom-2.5 left-2 z-10 flex flex-col justify-center gap-1.5"
      >
        {STAGE_SLOTS.map(({ id, label, Icon }) => {
          const isActive = activeSlot === id;
          const isEquipped = Boolean(equippedOutfit[id]);
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectSlot(isActive ? null : id)}
              aria-pressed={isActive}
              aria-label={`Filter by ${label}${isEquipped ? ' (equipped)' : ''}`}
              className={`pointer-events-auto flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold shadow-xs backdrop-blur-xs transition active:scale-95 ${
                isActive
                  ? 'border-[#D65A8A] bg-[#D65A8A] text-white'
                  : 'border-white/95 bg-[#FFFDF9]/90 text-[#5B4556] hover:bg-[#FFF5F8]'
              }`}
            >
              <Icon className="h-3 w-3 shrink-0" />
              <span className="leading-none">{label}</span>
              {isEquipped && (
                <span
                  aria-hidden="true"
                  className={`ml-auto h-1.5 w-1.5 shrink-0 rounded-full ${
                    isActive ? 'bg-[#FFF3B0]' : 'bg-[#5EC99A]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Top-Right Overlay: Pearl Balance Pill + Optional Preview/Reset Badge */}
      <div className="pointer-events-none absolute top-2.5 right-2.5 z-10 flex flex-col items-end gap-1.5">
        <div
          aria-label={`${pearls} Pearls`}
          className="pointer-events-auto flex items-center gap-1.5 rounded-full border border-white/95 bg-[#FFFDF9]/92 px-2.5 py-1 shadow-xs backdrop-blur-xs"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-[#CBE7FA] bg-gradient-to-br from-white via-[#F5FBFF] to-[#D6EEFF]"
          >
            <Sparkles className="h-2 w-2 text-[#6DB4E8]" />
          </span>
          <span className="font-display text-[11px] font-bold text-[#4A3846]">
            {pearls}
          </span>
        </div>

        {isPreviewing && (
          <button
            type="button"
            onClick={onClearPreview}
            aria-label="Reset outfit preview"
            title={previewLabel ? `Previewing ${previewLabel} — tap to reset` : 'Reset preview'}
            className="pointer-events-auto flex items-center gap-1 rounded-full border border-[#D8E9FA] bg-[#EEF7FF]/95 px-2.5 py-1 text-[10px] font-bold text-[#3D74A3] shadow-xs backdrop-blur-xs transition active:scale-95"
          >
            <RotateCcw className="h-2.5 w-2.5 shrink-0" />
            <span>Reset</span>
          </button>
        )}
      </div>

      {/* Bottom-Center Preview Label (when trying locked pieces/sets) */}
      {isPreviewing && previewLabel && (
        <div className="pointer-events-none absolute bottom-2 left-1/2 z-10 max-w-[155px] -translate-x-1/2 truncate rounded-full border border-[#D8E9FA] bg-[#FFFDF9]/90 px-2.5 py-0.5 text-[9px] font-bold text-[#3D74A3] shadow-2xs backdrop-blur-xs">
          Preview · {previewLabel}
        </div>
      )}

      {/* Bottom-Right Subtle Turntable Hint */}
      {!isPreviewing && (
        <div className="pointer-events-none absolute right-2.5 bottom-2 z-10 rounded-full bg-[#FFFDF9]/78 px-2 py-0.5 text-[9px] font-bold text-[#8A7383] backdrop-blur-xs">
          360° Drag
        </div>
      )}
    </div>
  );
}
