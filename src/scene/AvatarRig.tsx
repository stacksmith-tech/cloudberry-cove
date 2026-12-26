import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { OUTFIT_CATALOG } from '../data/catalog';
import { SIT_SPOTS } from '../data/worldCatalog';
import { useGameStore } from '../store/useGameStore';
import { localAvatarLive } from './avatarLivePos';
import { ISLAND_HILLS, getIslandSurfaceY } from './IslandLandmarks';
import type {
  AvatarSpecies,
  CoupleInteractionType,
  EquippedOutfit,
  HangoutEmote,
  OutfitPiece,
  SitSpotId,
  SpeechBubbleState,
} from '../types/game';

interface SparkleParticle {
  angle: number;
  radius: number;
  speed: number;
  yOffset: number;
  color: string;
}

interface HeartParticle {
  angle: number;
  radius: number;
  yStart: number;
  rise: number;
  swaySpeed: number;
  phase: number;
  color: string;
}

const SPARKLE_COLORS = ['#FFD166', '#FF9BBF', '#9AD9FF', '#C7A9F5', '#95E3C2'];
const HEART_COLORS = ['#FF7EA8', '#FFA3C5', '#FF6B9E', '#FFB8D0', '#FF93B8'];

type IslandWalkZone =
  | 'main'
  | 'hot-spring'
  | 'cafe-deck'
  | 'north-overlook'
  | 'west-lighthouse';

function getIslandWalkZone(x: number, z: number): IslandWalkZone {
  if (x > 6.55) return 'hot-spring';
  if (x < -6.15 && z > 1.3) return 'cafe-deck';
  if (z < -5.85) return 'north-overlook';
  if (x < -6.15 && z <= 1.3) return 'west-lighthouse';
  return 'main';
}

function buildBridgeWaypoints(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number
): [number, number][] {
  const fromZone = getIslandWalkZone(fromX, fromZ);
  const toZone = getIslandWalkZone(toX, toZ);
  if (fromZone === toZone) return [];

  const points: [number, number][] = [];
  if (fromZone === 'hot-spring') {
    points.push([7.4, -0.55], [5.6, -0.55]);
  } else if (fromZone === 'cafe-deck') {
    points.push([-6.95, 3.25], [-5.2, 2.62]);
  } else if (fromZone === 'north-overlook') {
    points.push([0.65, -6.95], [0.55, -5.15]);
  } else if (fromZone === 'west-lighthouse') {
    points.push([-7.15, -0.45], [-5.25, -0.35]);
  }

  if (toZone === 'hot-spring') {
    points.push([5.6, -0.55], [7.4, -0.55]);
  } else if (toZone === 'cafe-deck') {
    points.push([-5.2, 2.62], [-6.95, 3.25]);
  } else if (toZone === 'north-overlook') {
    points.push([0.55, -5.15], [0.65, -6.95]);
  } else if (toZone === 'west-lighthouse') {
    points.push([-5.25, -0.35], [-7.15, -0.45]);
  }

  return points;
}

function getNorthOverlookGroundY(z: number, isHomeIsland: boolean): number {
  if (!isHomeIsland || z >= -5.3) return 0;
  const t = THREE.MathUtils.clamp((-5.3 - z) / (-5.3 - -6.75), 0, 1);
  const smooth = t * t * (3 - 2 * t);
  return smooth * 0.52;
}

function getWalkGroundY(x: number, z: number, isHomeIsland: boolean): number {
  if (!isHomeIsland) return 0;
  if (z < -5.3) return getNorthOverlookGroundY(z, true);
  if (x > 2.2 && z > 5.05) {
    const t = THREE.MathUtils.clamp((z - 5.05) / 0.85, 0, 1);
    return t * -0.06;
  }
  const hillY = getIslandSurfaceY(x, z);
  return hillY > 0.02 ? hillY - 0.01 : 0;
}

/** Keeps walking avatar from cutting straight through rounded hill mounds */
function pushOutOfIslandHills(x: number, z: number): [number, number] {
  // Allow bridge & North Overlook trail corridors to pass unobstructed
  if (x > 5.0 && Math.abs(z + 0.55) < 0.95) return [x, z];
  if (x < -4.7 && Math.abs(z + 0.38) < 0.95) return [x, z];
  if (z < -4.9 && Math.abs(x - 0.55) < 1.0) return [x, z];

  let nx = x;
  let nz = z;
  for (const hill of ISLAND_HILLS) {
    const hx = hill.position[0];
    const hz = hill.position[2];
    const rx = hill.scale[0] + 0.12;
    const rz = hill.scale[2] + 0.12;
    const dx = (nx - hx) / rx;
    const dz = (nz - hz) / rz;
    const u = dx * dx + dz * dz;
    if (u < 1 && u > 0.0001) {
      const len = Math.sqrt(u);
      nx = hx + (dx / len) * rx;
      nz = hz + (dz / len) * rz;
    }
  }
  return [nx, nz];
}

export interface AvatarRigProps {
  /** Character species: signature Cloud-Pup or adorable chibi Boy Bear */
  species?: AvatarSpecies;
  /** Movement & interaction mode */
  controlMode?: 'local' | 'remote' | 'static-buddy' | 'turntable';
  /** Optional static buddy mode for Partner Mode companion (backwards-compatible) */
  isPartnerBuddy?: boolean;
  buddyPosition?: [number, number, number];
  /** Target world position when controlMode === 'remote' */
  remoteTarget?: [number, number, number];
  /** Centered wardrobe turntable preview mode (backwards-compatible) */
  turntableMode?: boolean;
  /** Optional outfit override for live wardrobe preview or peer avatar */
  equippedOverride?: EquippedOutfit;
  /** Live hangout emote */
  emote?: HangoutEmote | null;
  /** Incrementing nonce to trigger emote playback */
  emoteNonce?: number;
  /** Optional active sit/soak/nap spot */
  sitSpot?: SitSpotId | null;
  /** Live couple interaction burst */
  coupleInteraction?: CoupleInteractionType | null;
  /** Incrementing nonce to trigger couple interaction burst */
  coupleNonce?: number;
  /** Optional floating 3D speech bubble */
  speechBubble?: SpeechBubbleState | null;
  /** Subtle peer name tag shown when no speech bubble is active */
  nameTag?: string | null;
  /** Online indicator dot for peer name tag */
  isOnline?: boolean;
  /** Optional sibling DOM overlay element updated directly in useFrame for 3D-tracked bubbles/tags */
  overlayRef?: RefObject<HTMLDivElement | null>;
}

export function AvatarRig({
  species = 'cloud-pup',
  controlMode,
  isPartnerBuddy = false,
  buddyPosition = [0.95, 0, -0.55],
  remoteTarget,
  turntableMode = false,
  equippedOverride,
  emote = null,
  emoteNonce = 0,
  sitSpot = null,
  coupleInteraction = null,
  coupleNonce = 0,
  overlayRef,
}: AvatarRigProps) {
  const effectiveMode: 'local' | 'remote' | 'static-buddy' | 'turntable' =
    controlMode ?? (turntableMode ? 'turntable' : isPartnerBuddy ? 'static-buddy' : 'local');
  const isBear = species === 'bear';

  const rootRef = useRef<THREE.Group>(null);
  const bodyBounceRef = useRef<THREE.Group>(null);
  const headGroupRef = useRef<THREE.Group>(null);
  const leftEarRef = useRef<THREE.Group>(null);
  const rightEarRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Mesh>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const snackGroupRef = useRef<THREE.Group>(null);
  const fishingRodRef = useRef<THREE.Group>(null);
  const sparkleGroupRef = useRef<THREE.Group>(null);
  const heartGroupRef = useRef<THREE.Group>(null);
  const projVecRef = useRef(new THREE.Vector3());

  const avatarTarget = useGameStore((s) => s.avatarTarget);
  const celebrateNonce = useGameStore((s) => s.celebrateNonce);
  const eatNonce = useGameStore((s) => s.eatNonce);
  const storeEquippedOutfit = useGameStore((s) => s.equippedOutfit);
  const sceneLocation = useGameStore((s) => s.sceneLocation);
  const fishingPhase = useGameStore((s) => s.fishing.phase);

  const sceneLocationRef = useRef(sceneLocation);
  sceneLocationRef.current = sceneLocation;

  const fishingPhaseRef = useRef(fishingPhase);
  fishingPhaseRef.current = fishingPhase;

  const avatarTargetRef = useRef<[number, number, number]>(avatarTarget);
  avatarTargetRef.current = avatarTarget;

  const remoteTargetRef = useRef<[number, number, number]>(remoteTarget ?? buddyPosition);
  remoteTargetRef.current = remoteTarget ?? buddyPosition;

  const buddyPositionRef = useRef<[number, number, number]>(buddyPosition);
  buddyPositionRef.current = buddyPosition;

  const activeSitSpot =
    effectiveMode !== 'turntable' && sitSpot ? (SIT_SPOTS[sitSpot] ?? null) : null;
  const sitSpotRef = useRef(activeSitSpot);
  sitSpotRef.current = activeSitSpot;
  const seatBlendRef = useRef(activeSitSpot ? 1 : 0);

  const initialPos = useMemo<[number, number, number]>(() => {
    const isHomeIsland = sceneLocation === 'island';
    if (effectiveMode === 'turntable') return [0, 0, 0];
    if (activeSitSpot) {
      return [activeSitSpot.position[0], activeSitSpot.position[1], activeSitSpot.position[2]];
    }
    if (effectiveMode === 'remote') {
      const target = remoteTarget ?? buddyPosition;
      return [target[0], getNorthOverlookGroundY(target[2], isHomeIsland), target[2]];
    }
    if (effectiveMode === 'static-buddy') {
      return [
        buddyPosition[0],
        getNorthOverlookGroundY(buddyPosition[2], isHomeIsland),
        buddyPosition[2],
      ];
    }
    return [
      avatarTarget[0],
      getNorthOverlookGroundY(avatarTarget[2], isHomeIsland),
      avatarTarget[2],
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentPos = useRef(new THREE.Vector3(initialPos[0], initialPos[1], initialPos[2]));
  const waypointsRef = useRef<[number, number][]>([]);
  const lastWalkGoalRef = useRef<[number, number]>([initialPos[0], initialPos[2]]);
  const currentYaw = useRef(
    activeSitSpot
      ? activeSitSpot.yaw
      : effectiveMode === 'turntable'
        ? 0
        : effectiveMode === 'static-buddy'
          ? -0.35
          : 0
  );
  const jumpTimer = useRef(0);
  const lastCelebrate = useRef(celebrateNonce);
  const eatTimerRef = useRef(0);
  const lastEatNonceRef = useRef(eatNonce);

  const activeEmoteRef = useRef<HangoutEmote | null>(null);
  const emoteTimerRef = useRef(0);
  const emoteDurationRef = useRef(1.8);
  const lastEmoteNonceRef = useRef(emoteNonce);

  const activeCoupleRef = useRef<CoupleInteractionType | null>(null);
  const coupleTimerRef = useRef(0);
  const coupleDurationRef = useRef(2.0);
  const lastCoupleNonceRef = useRef(coupleNonce);

  useEffect(() => {
    if (effectiveMode !== 'local' && effectiveMode !== 'turntable') {
      lastCelebrate.current = celebrateNonce;
      return;
    }
    if (celebrateNonce !== lastCelebrate.current) {
      lastCelebrate.current = celebrateNonce;
      jumpTimer.current = 1.25;
    }
  }, [celebrateNonce, effectiveMode]);

  useEffect(() => {
    if (effectiveMode !== 'local') {
      lastEatNonceRef.current = eatNonce;
      return;
    }
    if (eatNonce !== lastEatNonceRef.current) {
      lastEatNonceRef.current = eatNonce;
      eatTimerRef.current = 2.2;
    }
  }, [eatNonce, effectiveMode]);

  useEffect(() => {
    if (!emote || !emoteNonce || emoteNonce === lastEmoteNonceRef.current) return;
    lastEmoteNonceRef.current = emoteNonce;
    activeEmoteRef.current = emote;
    const duration =
      emote === 'wave' ? 1.8 : emote === 'heart' ? 2.0 : emote === 'jump' ? 1.5 : 2.8;
    emoteDurationRef.current = duration;
    emoteTimerRef.current = duration;
  }, [emote, emoteNonce]);

  useEffect(() => {
    if (
      !coupleInteraction ||
      !coupleNonce ||
      coupleNonce === lastCoupleNonceRef.current
    ) {
      return;
    }
    lastCoupleNonceRef.current = coupleNonce;
    activeCoupleRef.current = coupleInteraction;
    const duration =
      coupleInteraction === 'hug'
        ? 2.1
        : coupleInteraction === 'high-five'
          ? 1.65
          : 2.2;
    coupleDurationRef.current = duration;
    coupleTimerRef.current = duration;
  }, [coupleInteraction, coupleNonce]);

  const activeEquipped = equippedOverride ?? storeEquippedOutfit;

  const equippedPieces = useMemo(() => {
    const resolve = (id: string | null | undefined): OutfitPiece | null =>
      id ? (OUTFIT_CATALOG.find((p) => p.id === id) ?? null) : null;

    if (effectiveMode === 'static-buddy' && !equippedOverride) {
      return {
        hat: null,
        top: resolve('lullaby-top'),
        bottom: resolve('lullaby-bottom'),
        accessory: resolve('rose-atelier-accessory'),
      };
    }

    return {
      hat: resolve(activeEquipped.hat),
      top: resolve(activeEquipped.top),
      bottom: resolve(activeEquipped.bottom),
      accessory: resolve(activeEquipped.accessory),
    };
  }, [activeEquipped, effectiveMode, equippedOverride]);

  const sparkles = useMemo<SparkleParticle[]>(
    () =>
      Array.from({ length: 10 }, (_, idx) => ({
        angle: (idx / 10) * Math.PI * 2,
        radius: 0.48 + (idx % 3) * 0.16,
        speed: 1.5 + (idx % 4) * 0.35,
        yOffset: 0.35 + (idx % 3) * 0.28,
        color: SPARKLE_COLORS[idx % SPARKLE_COLORS.length],
      })),
    []
  );

  const heartParticles = useMemo<HeartParticle[]>(
    () =>
      Array.from({ length: 8 }, (_, idx) => ({
        angle: (idx / 8) * Math.PI * 2 + 0.3,
        radius: 0.22 + (idx % 3) * 0.14,
        yStart: 0.62 + (idx % 3) * 0.18,
        rise: 0.92 + (idx % 2) * 0.25,
        swaySpeed: 2.2 + (idx % 3) * 0.6,
        phase: idx * 0.85,
        color: HEART_COLORS[idx % HEART_COLORS.length],
      })),
    []
  );

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const root = rootRef.current;
    const bounce = bodyBounceRef.current;
    if (!root || !bounce) return;

    let isWalking = false;
    let isSeated = false;
    let isFishingAtPier = false;
    const spot = sitSpotRef.current;
    const isHomeIsland = sceneLocationRef.current === 'island';

    if (effectiveMode === 'turntable') {
      currentPos.current.set(0, 0, 0);
      currentYaw.current = 0;
    } else if (spot && (effectiveMode === 'local' || effectiveMode === 'remote')) {
      const [sx, sy, sz] = spot.position;

      if (
        Math.abs(sx - lastWalkGoalRef.current[0]) > 0.02 ||
        Math.abs(sz - lastWalkGoalRef.current[1]) > 0.02
      ) {
        lastWalkGoalRef.current = [sx, sz];
        waypointsRef.current = isHomeIsland
          ? buildBridgeWaypoints(currentPos.current.x, currentPos.current.z, sx, sz)
          : [];
      }

      const distToSeat = Math.hypot(sx - currentPos.current.x, sz - currentPos.current.z);

      if (effectiveMode === 'remote' && distToSeat > 16) {
        waypointsRef.current = [];
        currentPos.current.set(sx, sy, sz);
        isSeated = true;
      } else {
        while (waypointsRef.current.length > 0) {
          const [wx, wz] = waypointsRef.current[0];
          if (Math.hypot(wx - currentPos.current.x, wz - currentPos.current.z) <= 0.18) {
            waypointsRef.current.shift();
          } else {
            break;
          }
        }

        if (waypointsRef.current.length > 0 || distToSeat > 0.16) {
          // Walk smoothly to the sit/soak/nap spot instead of teleporting!
          const [stepTargetX, stepTargetZ] =
            waypointsRef.current.length > 0 ? waypointsRef.current[0] : [sx, sz];
          const dx = stepTargetX - currentPos.current.x;
          const dz = stepTargetZ - currentPos.current.z;
          const dist = Math.hypot(dx, dz);

          if (dist > 0.04) {
            isWalking = true;
            const speed = 2.85;
            const step = Math.min(dist, speed * delta);
            let nextX = currentPos.current.x + (dx / dist) * step;
            let nextZ = currentPos.current.z + (dz / dist) * step;
            if (isHomeIsland) {
              [nextX, nextZ] = pushOutOfIslandHills(nextX, nextZ);
            }
            currentPos.current.x = nextX;
            currentPos.current.z = nextZ;

            const desiredYaw = Math.atan2(dx, dz);
            let diff = desiredYaw - currentYaw.current;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            currentYaw.current += diff * Math.min(1, delta * 10);
          }

          const desiredGroundY = getWalkGroundY(
            currentPos.current.x,
            currentPos.current.z,
            isHomeIsland
          );
          currentPos.current.y += (desiredGroundY - currentPos.current.y) * Math.min(1, delta * 12);
        } else {
          // Arrived at seat — gently settle into exact seat coordinates and face spot.yaw
          isSeated = true;
          const lerpRate = Math.min(1, delta * 10);
          currentPos.current.x += (sx - currentPos.current.x) * lerpRate;
          currentPos.current.y += (sy - currentPos.current.y) * lerpRate;
          currentPos.current.z += (sz - currentPos.current.z) * lerpRate;

          let yawDiff = spot.yaw - currentYaw.current;
          while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
          while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          currentYaw.current += yawDiff * Math.min(1, delta * 10);
        }
      }
    } else if (spot) {
      const [sx, sy, sz] = spot.position;
      currentPos.current.set(sx, sy, sz);
      currentYaw.current = spot.yaw;
      isSeated = true;
    } else if (effectiveMode === 'local' || effectiveMode === 'remote') {
      const target = effectiveMode === 'local' ? avatarTargetRef.current : remoteTargetRef.current;
      const targetX = target[0];
      const targetZ = target[2];

      if (
        Math.abs(targetX - lastWalkGoalRef.current[0]) > 0.02 ||
        Math.abs(targetZ - lastWalkGoalRef.current[1]) > 0.02
      ) {
        lastWalkGoalRef.current = [targetX, targetZ];
        waypointsRef.current = isHomeIsland
          ? buildBridgeWaypoints(
              currentPos.current.x,
              currentPos.current.z,
              targetX,
              targetZ
            )
          : [];
      }

      const finalDist = Math.hypot(targetX - currentPos.current.x, targetZ - currentPos.current.z);

      if (effectiveMode === 'remote' && finalDist > 16) {
        // Snap across large scene jumps
        waypointsRef.current = [];
        currentPos.current.set(
          targetX,
          getWalkGroundY(targetX, targetZ, isHomeIsland),
          targetZ
        );
      } else {
        while (waypointsRef.current.length > 0) {
          const [wx, wz] = waypointsRef.current[0];
          if (Math.hypot(wx - currentPos.current.x, wz - currentPos.current.z) <= 0.18) {
            waypointsRef.current.shift();
          } else {
            break;
          }
        }

        const [stepTargetX, stepTargetZ] =
          waypointsRef.current.length > 0 ? waypointsRef.current[0] : [targetX, targetZ];
        const dx = stepTargetX - currentPos.current.x;
        const dz = stepTargetZ - currentPos.current.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.06) {
          isWalking = true;
          const speed = 2.75;
          const step = Math.min(dist, speed * delta);
          let nextX = currentPos.current.x + (dx / dist) * step;
          let nextZ = currentPos.current.z + (dz / dist) * step;
          if (isHomeIsland) {
            [nextX, nextZ] = pushOutOfIslandHills(nextX, nextZ);
          }
          currentPos.current.x = nextX;
          currentPos.current.z = nextZ;

          const desiredYaw = Math.atan2(dx, dz);
          let diff = desiredYaw - currentYaw.current;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          currentYaw.current += diff * Math.min(1, delta * 10);
        } else if (
          effectiveMode === 'local' &&
          fishingPhaseRef.current !== 'idle' &&
          waypointsRef.current.length === 0
        ) {
          // Arrived at the pier tip — turn toward the water and hold the fishing rod!
          isFishingAtPier = true;
          const fishingYaw = sceneLocationRef.current === 'mystery' ? 0 : 0.47;
          let yawDiff = fishingYaw - currentYaw.current;
          while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
          while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
          currentYaw.current += yawDiff * Math.min(1, delta * 10);
        }

        const desiredGroundY = getWalkGroundY(
          currentPos.current.x,
          currentPos.current.z,
          isHomeIsland
        );
        currentPos.current.y += (desiredGroundY - currentPos.current.y) * Math.min(1, delta * 12);
      }
    } else {
      // Static buddy: settle gently on buddyPosition and face toward the local avatar
      const isHomeIsland = sceneLocationRef.current === 'island';
      const bp = buddyPositionRef.current;
      currentPos.current.x += (bp[0] - currentPos.current.x) * Math.min(1, delta * 6);
      const buddyGroundY = getNorthOverlookGroundY(currentPos.current.z, isHomeIsland);
      currentPos.current.y += (buddyGroundY - currentPos.current.y) * Math.min(1, delta * 8);
      currentPos.current.z += (bp[2] - currentPos.current.z) * Math.min(1, delta * 6);

      const localTarget = avatarTargetRef.current;
      const desiredYaw = Math.atan2(
        localTarget[0] - currentPos.current.x,
        localTarget[2] - currentPos.current.z
      );
      let diff = desiredYaw - currentYaw.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      currentYaw.current += diff * Math.min(1, delta * 3);
    }

    root.position.set(currentPos.current.x, currentPos.current.y, currentPos.current.z);
    root.rotation.y = currentYaw.current;

    if (effectiveMode === 'local') {
      localAvatarLive.x = currentPos.current.x;
      localAvatarLive.y = currentPos.current.y;
      localAvatarLive.z = currentPos.current.z;
      localAvatarLive.isWalking = isWalking;
      localAvatarLive.sceneLocation = sceneLocationRef.current;
    }

    const targetSeatBlend = isSeated ? 1 : 0;
    seatBlendRef.current += (targetSeatBlend - seatBlendRef.current) * Math.min(1, delta * 10);
    const seatBlend = seatBlendRef.current;

    // Happy jump celebration animation
    let jumpY = 0;
    let jumpSpin = 0;
    let squashY = 1;

    if (jumpTimer.current > 0) {
      jumpTimer.current = Math.max(0, jumpTimer.current - delta);
      const progress = 1 - jumpTimer.current / 1.25; // 0..1
      const hopWave = Math.abs(Math.sin(progress * Math.PI * 2));
      jumpY = hopWave * (effectiveMode === 'turntable' ? 0.42 : 0.72) * (1 - progress * 0.25);
      jumpSpin =
        effectiveMode === 'turntable'
          ? progress * Math.PI * 2
          : Math.sin(progress * Math.PI * 2) * 0.35;
      squashY = 1 + hopWave * 0.1 - (1 - hopWave) * 0.05;
    }

    // Live hangout emotes
    let emoteY = 0;
    let emoteSpin = 0;
    let emoteTilt = 0;
    let emoteHeadTilt = 0;
    let emoteSquashY = 1;
    let emoteCheer = 0;
    let isWaving = false;
    let emoteSparkles = false;
    let emoteSparkleProgress = 0;
    let emoteHearts = false;
    let emoteHeartProgress = 0;

    if (emoteTimerRef.current > 0 && activeEmoteRef.current) {
      emoteTimerRef.current = Math.max(0, emoteTimerRef.current - delta);
      const progress = 1 - emoteTimerRef.current / emoteDurationRef.current;
      const env =
        Math.sin(Math.min(1, progress * 5) * (Math.PI / 2)) *
        Math.sin(Math.min(1, (1 - progress) * 5) * (Math.PI / 2));

      switch (activeEmoteRef.current) {
        case 'wave':
          isWaving = true;
          emoteHeadTilt = -0.2 * env;
          emoteTilt = 0.05 * env;
          emoteY = Math.abs(Math.sin(progress * Math.PI * 3)) * 0.065 * env;
          break;
        case 'heart': {
          const hopWave = Math.abs(Math.sin(progress * Math.PI * 2));
          emoteY = hopWave * 0.44 * (1 - progress * 0.22);
          emoteSquashY = 1 + hopWave * 0.09 - (1 - hopWave) * 0.04;
          emoteCheer = -0.85 * env;
          emoteHeadTilt = Math.sin(progress * Math.PI * 2) * 0.12;
          emoteHearts = true;
          emoteHeartProgress = progress;
          break;
        }
        case 'jump': {
          const hopWave = Math.abs(Math.sin(progress * Math.PI * 2));
          emoteY = hopWave * (effectiveMode === 'turntable' ? 0.44 : 0.7) * (1 - progress * 0.18);
          emoteSpin = progress * Math.PI * 2;
          emoteSquashY = 1 + hopWave * 0.11 - (1 - hopWave) * 0.05;
          emoteCheer = -1.1 * env;
          emoteSparkles = true;
          emoteSparkleProgress = progress;
          break;
        }
        case 'chill': {
          const sway = Math.sin(progress * Math.PI * 4);
          emoteTilt = sway * 0.13 * env;
          emoteHeadTilt = Math.sin(progress * Math.PI * 4 - 0.55) * 0.11 * env;
          emoteY = Math.sin(progress * Math.PI * 8) * 0.025 * env;
          break;
        }
      }
    }

    // Live couple interaction bursts ('hug', 'high-five', 'share-tea')
    let coupleY = 0;
    let coupleLeanX = 0;
    let coupleTilt = 0;
    let coupleHeadTilt = 0;
    let coupleSquashY = 1;
    let isHugging = false;
    let hugEnv = 0;
    let isHighFive = false;
    let highFiveProgress = 0;
    let isShareTea = false;
    let coupleSparkles = false;
    let coupleSparkleProgress = 0;
    let coupleHearts = false;
    let coupleHeartProgress = 0;

    if (coupleTimerRef.current > 0 && activeCoupleRef.current) {
      coupleTimerRef.current = Math.max(0, coupleTimerRef.current - delta);
      const progress = 1 - coupleTimerRef.current / coupleDurationRef.current;
      const env =
        Math.sin(Math.min(1, progress * 5) * (Math.PI / 2)) *
        Math.sin(Math.min(1, (1 - progress) * 5) * (Math.PI / 2));

      switch (activeCoupleRef.current) {
        case 'hug':
          isHugging = true;
          hugEnv = env;
          coupleLeanX = 0.24 * env;
          coupleY = Math.abs(Math.sin(progress * Math.PI * 2.5)) * 0.16 * env;
          coupleSquashY = 1 + Math.sin(progress * Math.PI * 5) * 0.06 * env;
          coupleHeadTilt = 0.12 * env;
          coupleHearts = true;
          coupleHeartProgress = progress;
          break;
        case 'high-five': {
          const hopWave = Math.abs(Math.sin(progress * Math.PI * 1.5));
          isHighFive = true;
          highFiveProgress = progress;
          coupleY = hopWave * 0.68 * (1 - progress * 0.15);
          coupleSquashY = 1 + hopWave * 0.12 - (1 - hopWave) * 0.05;
          coupleTilt = -0.14 * env;
          coupleHeadTilt = -0.1 * env;
          coupleSparkles = true;
          coupleSparkleProgress = progress;
          break;
        }
        case 'share-tea':
          isShareTea = true;
          coupleTilt = Math.sin(progress * Math.PI * 4) * 0.13 * env;
          coupleHeadTilt = Math.sin(progress * Math.PI * 4 - 0.5) * 0.12 * env;
          coupleY = Math.abs(Math.sin(progress * Math.PI * 4)) * 0.05 * env;
          coupleSparkles = true;
          coupleSparkleProgress = progress;
          break;
      }
    }

    // Cute seated picnic snack eating / tea sipping animation (3 happy bites/sips!)
    let eatBiteWave = 0;
    let eatHeadNod = 0;
    let eatHeadTilt = 0;
    let eatSquashY = 1;
    let eatHearts = false;
    let eatHeartProgress = 0;

    if (eatTimerRef.current > 0) {
      if (!isSeated) {
        eatTimerRef.current = 0;
      } else {
        eatTimerRef.current = Math.max(0, eatTimerRef.current - delta);
        const progress = 1 - eatTimerRef.current / 2.2;
        const env =
          Math.sin(Math.min(1, progress * 6) * (Math.PI / 2)) *
          Math.sin(Math.min(1, (1 - progress) * 6) * (Math.PI / 2));
        eatBiteWave = Math.abs(Math.sin(progress * Math.PI * 3)) * env;
        eatHeadNod = eatBiteWave * 0.17;
        eatHeadTilt = Math.sin(progress * Math.PI * 6) * 0.1 * env;
        eatSquashY = 1 + eatBiteWave * 0.075 - (1 - eatBiteWave) * 0.025 * env;
        if (progress > 0.25) {
          eatHearts = true;
          eatHeartProgress = (progress - 0.25) / 0.75;
        }
      }
    }

    const totalJumpY = Math.max(jumpY, emoteY, coupleY);
    const totalSquashY =
      jumpTimer.current > 0
        ? squashY
        : coupleTimerRef.current > 0
          ? coupleSquashY
          : eatTimerRef.current > 0
            ? eatSquashY
            : emoteSquashY;
    const totalSquashX = 1 / Math.sqrt(totalSquashY);

    // Seated / soaking / napping body offsets & sleepy sway
    const isNapping = Boolean(spot && spot.prop === 'nap');
    const isSoaking = Boolean(spot && spot.prop === 'soak');
    const isHoldingSnack = Boolean(spot && (spot.prop === 'tea' || spot.prop === 'berry'));
    const seatDropY = (isSoaking ? -0.2 : -0.11) * seatBlend;
    const napSway = isNapping ? Math.sin(t * 1.45) * 0.06 * seatBlend : 0;
    const napHeadTilt = isNapping
      ? (0.22 + Math.sin(t * 1.45 - 0.4) * 0.06) * seatBlend
      : 0;
    const napHeadNod = isNapping
      ? (0.14 + Math.sin(t * 1.45) * 0.04) * seatBlend
      : 0;

    const idlePhase = effectiveMode === 'static-buddy' || effectiveMode === 'remote' ? 1.4 : 0;
    const idleBobAmp = isSeated ? (isSoaking || isNapping ? 0.014 : 0.018) : 0.035;
    const idleBob = Math.sin(t * (isNapping ? 1.8 : 2.8) + idlePhase) * idleBobAmp;
    const walkBounce = isWalking ? Math.abs(Math.sin(t * 11)) * 0.095 : 0;
    const walkTilt = isWalking ? Math.sin(t * 11) * 0.09 : 0;

    bounce.position.y = seatDropY + idleBob + walkBounce + totalJumpY;
    bounce.rotation.x = coupleLeanX;
    bounce.rotation.z = walkTilt + emoteTilt + coupleTilt + napSway;
    bounce.rotation.y = jumpSpin + emoteSpin;
    bounce.scale.set(totalSquashX, totalSquashY, totalSquashX);

    if (headGroupRef.current) {
      headGroupRef.current.rotation.z =
        emoteHeadTilt + coupleHeadTilt + napHeadTilt + eatHeadTilt;
      headGroupRef.current.rotation.x = napHeadNod + eatHeadNod;
    }

    // Ears: round teddy ears perk gently; Cloud-Pup ears flop softly
    if (isBear) {
      const bearEarWiggle =
        Math.sin(t * 2.8 + 0.6) * 0.025 +
        (isWalking ? Math.sin(t * 11) * 0.055 : 0) +
        (totalJumpY > 0.05 ? 0.12 * Math.min(1, totalJumpY * 1.4) : 0);
      if (leftEarRef.current) leftEarRef.current.rotation.z = bearEarWiggle;
      if (rightEarRef.current) rightEarRef.current.rotation.z = -bearEarWiggle;
    } else {
      const earFlop =
        -0.22 +
        Math.sin(t * 2.8 + 0.6) * 0.05 +
        (isWalking ? Math.sin(t * 11) * 0.14 : 0) +
        (totalJumpY > 0.05 ? 0.55 * Math.min(1, totalJumpY * 1.5) : 0);
      if (leftEarRef.current) leftEarRef.current.rotation.z = -earFlop;
      if (rightEarRef.current) rightEarRef.current.rotation.z = earFlop;
    }

    // Limbs swing while waddling, tuck forward when seated, cheer/hug/high-five/wave
    const limbSwing = isWalking ? Math.sin(t * 11) * 0.55 : 0;
    const seatedLegX = -1.15;
    const cheerLift = jumpY > 0.04 ? -1.05 : emoteCheer;

    if (leftLegRef.current) {
      leftLegRef.current.rotation.x = THREE.MathUtils.lerp(limbSwing, seatedLegX, seatBlend);
    }
    if (rightLegRef.current) {
      rightLegRef.current.rotation.x = THREE.MathUtils.lerp(-limbSwing, seatedLegX, seatBlend);
    }
    if (leftArmRef.current) {
      if (isHugging) {
        leftArmRef.current.rotation.x = -0.95 * hugEnv;
        leftArmRef.current.rotation.z = 0.42 - 0.35 * hugEnv;
      } else if (isHoldingSnack && cheerLift === 0) {
        leftArmRef.current.rotation.x = (-0.58 - eatBiteWave * 0.42) * seatBlend;
        leftArmRef.current.rotation.z = THREE.MathUtils.lerp(0.42, 0.2, seatBlend);
      } else {
        leftArmRef.current.rotation.x = -limbSwing * 0.7;
        leftArmRef.current.rotation.z = 0.42 + cheerLift;
      }
    }
    if (rightArmRef.current) {
      if (isHighFive) {
        rightArmRef.current.rotation.x = -0.45 + Math.sin(highFiveProgress * Math.PI * 4) * 0.16;
        rightArmRef.current.rotation.z = -2.65;
      } else if (isHugging) {
        rightArmRef.current.rotation.x = -0.95 * hugEnv;
        rightArmRef.current.rotation.z = -0.42 + 0.35 * hugEnv;
      } else if (isWaving) {
        rightArmRef.current.rotation.x = -0.35;
        rightArmRef.current.rotation.z = -2.32 + Math.sin(t * 16) * 0.42;
      } else if (isShareTea) {
        rightArmRef.current.rotation.x = -0.82 + Math.sin(t * 8) * 0.12;
        rightArmRef.current.rotation.z = -0.26;
      } else if (isFishingAtPier && cheerLift === 0) {
        const biteTug =
          fishingPhaseRef.current === 'biting'
            ? Math.sin(t * 18) * 0.22
            : fishingPhaseRef.current === 'caught'
              ? -0.35
              : Math.sin(t * 2.5) * 0.04;
        rightArmRef.current.rotation.x = -0.78 + biteTug;
        rightArmRef.current.rotation.z = -0.22;
      } else if (isHoldingSnack && cheerLift === 0) {
        rightArmRef.current.rotation.x = (-0.58 - eatBiteWave * 0.42) * seatBlend;
        rightArmRef.current.rotation.z = THREE.MathUtils.lerp(-0.42, -0.2, seatBlend);
      } else {
        rightArmRef.current.rotation.x = limbSwing * 0.7;
        rightArmRef.current.rotation.z = -0.42 - cheerLift;
      }
    }

    if (shadowRef.current) {
      shadowRef.current.visible = !(isSoaking && seatBlend > 0.6);
    }
    if (snackGroupRef.current) {
      const showSnack = isSeated && seatBlend > 0.55;
      snackGroupRef.current.visible = showSnack;
      if (showSnack) {
        snackGroupRef.current.position.set(0, eatBiteWave * 0.24, -eatBiteWave * 0.08);
        snackGroupRef.current.rotation.x = -eatBiteWave * 0.34;
      }
    }
    if (fishingRodRef.current) {
      fishingRodRef.current.visible = isFishingAtPier;
      if (isFishingAtPier) {
        const rodBounce =
          fishingPhaseRef.current === 'biting'
            ? Math.sin(t * 18) * 0.18
            : fishingPhaseRef.current === 'caught'
              ? -0.32
              : Math.sin(t * 2.5) * 0.035;
        fishingRodRef.current.rotation.x = 0.42 + rodBounce;
      }
    }

    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * (isWalking ? 12 : 4.2)) * (isBear ? 0.16 : 0.25);
    }

    // 3D Sparkles burst during celebration, 'jump' emote, or 'high-five'/'share-tea' couple interaction
    if (sparkleGroupRef.current) {
      const active = jumpTimer.current > 0 || emoteSparkles || coupleSparkles;
      sparkleGroupRef.current.visible = active;
      if (active) {
        const progress =
          jumpTimer.current > 0
            ? 1 - jumpTimer.current / 1.25
            : coupleSparkles
              ? coupleSparkleProgress
              : emoteSparkleProgress;
        sparkleGroupRef.current.children.forEach((child, i) => {
          const sp = sparkles[i];
          if (!sp) return;
          const a = sp.angle + progress * sp.speed * 2.2;
          const r = sp.radius * (0.5 + progress * 0.95);
          child.position.set(
            Math.cos(a) * r,
            sp.yOffset + progress * 0.85,
            Math.sin(a) * r
          );
          const s = Math.sin(progress * Math.PI) * 0.13;
          child.scale.setScalar(Math.max(0.001, s));
          child.rotation.y = progress * 5;
          child.rotation.x = progress * 3;
        });
      }
    }

    // Rising pink pastel heart/octahedron burst during 'heart' emote, 'hug', or happy picnic eating
    if (heartGroupRef.current) {
      const heartsActive = emoteHearts || coupleHearts || eatHearts;
      heartGroupRef.current.visible = heartsActive;
      if (heartsActive) {
        const p = coupleHearts
          ? coupleHeartProgress
          : eatHearts
            ? eatHeartProgress
            : emoteHeartProgress;
        heartGroupRef.current.children.forEach((child, i) => {
          const hp = heartParticles[i];
          if (!hp) return;
          const a = hp.angle + Math.sin(p * Math.PI * hp.swaySpeed + hp.phase) * 0.45;
          const r = hp.radius * (0.65 + p * 0.8);
          child.position.set(
            Math.cos(a) * r,
            hp.yStart + p * hp.rise,
            Math.sin(a) * r
          );
          const scale = Math.sin(p * Math.PI) * 0.115;
          child.scale.setScalar(Math.max(0.001, scale));
          child.rotation.y = p * 3.2 + hp.phase;
        });
      }
    }

    // Project 3D head anchor onto sibling DOM overlay (zero React re-renders per frame)
    const overlayEl = overlayRef?.current;
    if (overlayEl && effectiveMode !== 'turntable') {
      const v = projVecRef.current;
      v.set(
        currentPos.current.x,
        currentPos.current.y + 1.85 + Math.max(-0.22, bounce.position.y),
        currentPos.current.z
      );
      v.project(state.camera);
      const inFront = v.z >= -1 && v.z <= 1;
      if (!inFront) {
        overlayEl.style.opacity = '0';
      } else {
        const rawX = (v.x * 0.5 + 0.5) * state.size.width;
        const rawY = (-v.y * 0.5 + 0.5) * state.size.height;
        const margin = Math.min(72, state.size.width * 0.2);
        const clampedX = Math.max(margin, Math.min(state.size.width - margin, rawX));
        const clampedY = Math.max(58, Math.min(state.size.height - 20, rawY));
        overlayEl.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate3d(-50%, -100%, 0)`;
        overlayEl.style.opacity = '1';
      }
    }
  });

  const furColor = isBear ? '#D8AF88' : '#FFFFFF';
  const earAccent = isBear ? '#F7DFC4' : '#AEE0FF';
  const collarColor = isBear ? '#7CC4A8' : '#9FD8FF';
  const eyeColor = isBear ? '#3B2621' : '#3F2D3A';
  const blushColor = isBear ? '#F6A58F' : '#FFA8C8';

  return (
    <group ref={rootRef} position={initialPos}>
      {/* Lightweight blob shadow on the ground (hidden only once soaking in hot spring) */}
      <mesh
        ref={shadowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.02, 0]}
      >
        <circleGeometry args={[0.42, 20]} />
        <meshBasicMaterial color="#7C5E72" transparent opacity={0.18} depthWrite={false} />
      </mesh>

      <group ref={bodyBounceRef}>
        {/* Rounded plump chibi torso */}
        <mesh position={[0, 0.4, 0]} scale={[1.02, 1.05, 0.95]}>
          <sphereGeometry args={[0.32, 20, 18]} />
          <meshStandardMaterial color={furColor} roughness={isBear ? 0.38 : 0.32} metalness={0.02} />
        </mesh>

        {/* Soft cream tummy oval patch for Boy Bear (shown cleanly when no top covers torso) */}
        {isBear && !equippedPieces.top && (
          <mesh position={[0, 0.39, 0.255]} scale={[0.85, 0.96, 0.32]}>
            <sphereGeometry args={[0.185, 14, 14]} />
            <meshStandardMaterial color="#FFF2DF" roughness={0.36} />
          </mesh>
        )}

        {/* Default pastel neck accessory when no top covers neck */}
        {!equippedPieces.top && (
          <>
            <mesh position={[0, 0.57, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.21, 0.045, 10, 22]} />
              <meshStandardMaterial color={collarColor} roughness={0.3} metalness={0.04} />
            </mesh>
            {isBear ? (
              <>
                {/* Cozy sage-sky neckerchief front triangle */}
                <mesh position={[0, 0.51, 0.245]} rotation={[0.18, 0, Math.PI / 4]}>
                  <boxGeometry args={[0.1, 0.1, 0.045]} />
                  <meshStandardMaterial color={collarColor} roughness={0.3} />
                </mesh>
                {/* Tiny gold charm */}
                <mesh position={[0, 0.535, 0.275]}>
                  <sphereGeometry args={[0.036, 10, 10]} />
                  <meshStandardMaterial color="#FFD166" roughness={0.22} metalness={0.18} />
                </mesh>
              </>
            ) : (
              <mesh position={[0, 0.53, 0.24]}>
                <sphereGeometry args={[0.045, 12, 12]} />
                <meshStandardMaterial color="#FFD166" roughness={0.25} metalness={0.15} />
              </mesh>
            )}
          </>
        )}

        {/* Equipped TOP piece */}
        {equippedPieces.top && <TopPieceMesh piece={equippedPieces.top} />}

        {/* Equipped BOTTOM piece */}
        {equippedPieces.bottom && <BottomPieceMesh piece={equippedPieces.bottom} />}

        {/* Equipped ACCESSORY piece */}
        {equippedPieces.accessory && <AccessoryPieceMesh piece={equippedPieces.accessory} />}

        {/* Chibi Head */}
        <group ref={headGroupRef} position={[0, 0.9, 0]}>
          <mesh scale={[1.08, 0.96, 1.0]}>
            <sphereGeometry args={[0.37, 22, 20]} />
            <meshStandardMaterial
              color={furColor}
              roughness={isBear ? 0.36 : 0.3}
              metalness={0.02}
            />
          </mesh>

          {isBear ? (
            <>
              {/* Tousled Boy-Bear Forehead Fur Tuft (3 overlapping off-center honey-oat tufts) */}
              <mesh
                position={[0.02, 0.305, 0.215]}
                rotation={[0.32, 0.08, -0.28]}
                scale={[0.85, 1.35, 0.72]}
              >
                <sphereGeometry args={[0.052, 10, 10]} />
                <meshStandardMaterial color={furColor} roughness={0.36} />
              </mesh>
              <mesh
                position={[-0.045, 0.295, 0.225]}
                rotation={[0.38, -0.15, 0.32]}
                scale={[0.78, 1.2, 0.68]}
              >
                <sphereGeometry args={[0.042, 10, 10]} />
                <meshStandardMaterial color={furColor} roughness={0.36} />
              </mesh>
              <mesh
                position={[0.075, 0.285, 0.22]}
                rotation={[0.36, 0.18, -0.48]}
                scale={[0.72, 1.15, 0.65]}
              >
                <sphereGeometry args={[0.038, 10, 10]} />
                <meshStandardMaterial color={furColor} roughness={0.36} />
              </mesh>

              {/* Round Teddy-Bear Left Ear */}
              <group ref={leftEarRef} position={[-0.27, 0.27, 0.02]}>
                <mesh
                  position={[-0.042, 0.006, -0.01]}
                  rotation={[0.06, 0.14, 0.32]}
                  scale={[1.0, 0.96, 0.54]}
                >
                  <sphereGeometry args={[0.106, 14, 14]} />
                  <meshStandardMaterial color={furColor} roughness={0.38} />
                </mesh>
                <mesh
                  position={[-0.042, 0.006, 0.028]}
                  rotation={[0.06, 0.14, 0.32]}
                  scale={[0.92, 0.88, 0.32]}
                >
                  <sphereGeometry args={[0.068, 12, 12]} />
                  <meshStandardMaterial color={earAccent} roughness={0.38} />
                </mesh>
              </group>

              {/* Round Teddy-Bear Right Ear */}
              <group ref={rightEarRef} position={[0.27, 0.27, 0.02]}>
                <mesh
                  position={[0.042, 0.006, -0.01]}
                  rotation={[0.06, -0.14, -0.32]}
                  scale={[1.0, 0.96, 0.54]}
                >
                  <sphereGeometry args={[0.106, 14, 14]} />
                  <meshStandardMaterial color={furColor} roughness={0.38} />
                </mesh>
                <mesh
                  position={[0.042, 0.006, 0.028]}
                  rotation={[0.06, -0.14, -0.32]}
                  scale={[0.92, 0.88, 0.32]}
                >
                  <sphereGeometry args={[0.068, 12, 12]} />
                  <meshStandardMaterial color={earAccent} roughness={0.38} />
                </mesh>
              </group>

              {/* Friendly Expressive Gentle Boy Eyebrows */}
              <mesh
                position={[-0.14, 0.128, 0.326]}
                rotation={[0.08, -0.22, 0.12]}
                scale={[1.45, 0.52, 0.5]}
              >
                <sphereGeometry args={[0.028, 10, 8]} />
                <meshStandardMaterial color="#6E4E42" roughness={0.34} />
              </mesh>
              <mesh
                position={[0.14, 0.128, 0.326]}
                rotation={[0.08, 0.22, -0.12]}
                scale={[1.45, 0.52, 0.5]}
              >
                <sphereGeometry args={[0.028, 10, 8]} />
                <meshStandardMaterial color="#6E4E42" roughness={0.34} />
              </mesh>

              {/* Soft Cream Rounded Muzzle / Snout */}
              <mesh position={[0, -0.055, 0.335]} scale={[1.24, 0.92, 0.72]}>
                <sphereGeometry args={[0.105, 16, 14]} />
                <meshStandardMaterial color="#FFF4E6" roughness={0.36} />
              </mesh>

              {/* Cute Dark Cocoa Oval Bear Nose */}
              <mesh position={[0, -0.018, 0.412]} scale={[1.35, 0.92, 0.72]}>
                <sphereGeometry args={[0.032, 12, 12]} />
                <meshStandardMaterial color="#5C3F37" roughness={0.22} />
              </mesh>

              {/* Tiny Cozy Bear Smile Curve */}
              <mesh position={[0, -0.05, 0.411]}>
                <cylinderGeometry args={[0.0055, 0.0055, 0.034, 6]} />
                <meshStandardMaterial color="#5C3F37" roughness={0.3} />
              </mesh>
              <mesh position={[-0.018, -0.06, 0.4085]} rotation={[0, 0, Math.PI * 1.1]}>
                <torusGeometry args={[0.02, 0.0058, 6, 12, Math.PI * 0.78]} />
                <meshStandardMaterial color="#5C3F37" roughness={0.3} />
              </mesh>
              <mesh position={[0.018, -0.06, 0.4085]} rotation={[0, 0, Math.PI * 1.12]}>
                <torusGeometry args={[0.02, 0.0058, 6, 12, Math.PI * 0.78]} />
                <meshStandardMaterial color="#5C3F37" roughness={0.3} />
              </mesh>
            </>
          ) : (
            <>
              {/* Soft cloud curl tuft on forehead */}
              <mesh position={[0, 0.34, 0.14]} scale={[1.1, 0.85, 0.9]}>
                <sphereGeometry args={[0.095, 12, 12]} />
                <meshStandardMaterial color={furColor} roughness={0.3} />
              </mesh>

              {/* Floppy Left Ear */}
              <group ref={leftEarRef} position={[-0.33, 0.06, 0.02]}>
                <mesh
                  position={[-0.18, -0.15, 0]}
                  rotation={[0, 0, -0.58]}
                  scale={[0.68, 1.55, 0.52]}
                >
                  <sphereGeometry args={[0.19, 14, 14]} />
                  <meshStandardMaterial color={furColor} roughness={0.32} />
                </mesh>
                <mesh
                  position={[-0.17, -0.16, 0.055]}
                  rotation={[0, 0, -0.58]}
                  scale={[0.42, 1.05, 0.28]}
                >
                  <sphereGeometry args={[0.16, 12, 12]} />
                  <meshStandardMaterial color={earAccent} roughness={0.35} />
                </mesh>
              </group>

              {/* Floppy Right Ear */}
              <group ref={rightEarRef} position={[0.33, 0.06, 0.02]}>
                <mesh
                  position={[0.18, -0.15, 0]}
                  rotation={[0, 0, 0.58]}
                  scale={[0.68, 1.55, 0.52]}
                >
                  <sphereGeometry args={[0.19, 14, 14]} />
                  <meshStandardMaterial color={furColor} roughness={0.32} />
                </mesh>
                <mesh
                  position={[0.17, -0.16, 0.055]}
                  rotation={[0, 0, 0.58]}
                  scale={[0.42, 1.05, 0.28]}
                >
                  <sphereGeometry args={[0.16, 12, 12]} />
                  <meshStandardMaterial color={earAccent} roughness={0.35} />
                </mesh>
              </group>

              {/* Tiny Cute Cloud-Pup Nose */}
              <mesh position={[0, -0.025, 0.368]} scale={[1.15, 0.85, 0.7]}>
                <sphereGeometry args={[0.026, 10, 10]} />
                <meshStandardMaterial color="#7C566A" roughness={0.28} />
              </mesh>
            </>
          )}

          {/* Chibi Eyes with Catchlights */}
          <mesh position={[-0.138, isBear ? 0.042 : 0.03, isBear ? 0.338 : 0.33]}>
            <sphereGeometry args={[0.044, 12, 12]} />
            <meshStandardMaterial color={eyeColor} roughness={0.16} />
          </mesh>
          <mesh position={[-0.15, isBear ? 0.058 : 0.046, isBear ? 0.376 : 0.368]}>
            <sphereGeometry args={[0.015, 8, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>

          <mesh position={[0.138, isBear ? 0.042 : 0.03, isBear ? 0.338 : 0.33]}>
            <sphereGeometry args={[0.044, 12, 12]} />
            <meshStandardMaterial color={eyeColor} roughness={0.16} />
          </mesh>
          <mesh position={[0.126, isBear ? 0.058 : 0.046, isBear ? 0.376 : 0.368]}>
            <sphereGeometry args={[0.015, 8, 8]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>

          {/* Blush Cheeks */}
          <mesh position={[-0.222, isBear ? -0.036 : -0.05, 0.304]} scale={[1.25, 0.72, 0.4]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshBasicMaterial color={blushColor} transparent opacity={isBear ? 0.72 : 0.78} />
          </mesh>
          <mesh position={[0.222, isBear ? -0.036 : -0.05, 0.304]} scale={[1.25, 0.72, 0.4]}>
            <sphereGeometry args={[0.055, 10, 10]} />
            <meshBasicMaterial color={blushColor} transparent opacity={isBear ? 0.72 : 0.78} />
          </mesh>

          {/* Equipped HAT piece (perched cleanly between bear ears when species === 'bear') */}
          {equippedPieces.hat && (
            <HatPieceMesh piece={equippedPieces.hat} isBear={isBear} />
          )}
        </group>

        {/* Left & Right Arms */}
        <group ref={leftArmRef} position={[-0.28, 0.47, 0.04]} rotation={[0, 0, 0.42]}>
          <mesh position={[0, -0.09, 0]} scale={[0.75, 1.15, 0.75]}>
            <sphereGeometry args={[0.1, 12, 12]} />
            <meshStandardMaterial color={furColor} roughness={isBear ? 0.38 : 0.32} />
          </mesh>
        </group>
        <group ref={rightArmRef} position={[0.28, 0.47, 0.04]} rotation={[0, 0, -0.42]}>
          <mesh position={[0, -0.09, 0]} scale={[0.75, 1.15, 0.75]}>
            <sphereGeometry args={[0.1, 12, 12]} />
            <meshStandardMaterial color={furColor} roughness={isBear ? 0.38 : 0.32} />
          </mesh>
        </group>

        {/* Left & Right Paws */}
        <group ref={leftLegRef} position={[-0.13, 0.15, 0.02]}>
          <mesh position={[0, -0.05, 0]} scale={[0.88, 1.0, 1.05]}>
            <sphereGeometry args={[0.092, 12, 12]} />
            <meshStandardMaterial color={furColor} roughness={isBear ? 0.38 : 0.32} />
          </mesh>
        </group>
        <group ref={rightLegRef} position={[0.13, 0.15, 0.02]}>
          <mesh position={[0, -0.05, 0]} scale={[0.88, 1.0, 1.05]}>
            <sphereGeometry args={[0.092, 12, 12]} />
            <meshStandardMaterial color={furColor} roughness={isBear ? 0.38 : 0.32} />
          </mesh>
        </group>

        {/* Held cozy teacup or berry snack (shown smoothly once seated at a tea/picnic spot) */}
        <group ref={snackGroupRef} visible={false}>
          {activeSitSpot?.prop === 'tea' && <HeldTeaCupMesh />}
          {activeSitSpot?.prop === 'berry' && <HeldBerrySnackMesh />}
        </group>

        {/* Cute Pastel Bamboo Fishing Rod (shown once avatar arrives on the pier!) */}
        <group ref={fishingRodRef} position={[0.24, 0.44, 0.2]} visible={false}>
          {/* Handle grip */}
          <mesh position={[0, 0.08, 0.06]} rotation={[0.55, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.022, 0.2, 8]} />
            <meshStandardMaterial color="#D65A8A" roughness={0.34} />
          </mesh>
          {/* Tapered bamboo rod shaft */}
          <mesh position={[0, 0.42, 0.34]} rotation={[0.55, 0, 0]}>
            <cylinderGeometry args={[0.008, 0.016, 0.88, 8]} />
            <meshStandardMaterial color="#E5C08D" roughness={0.38} />
          </mesh>
          {/* Golden rod tip ring */}
          <mesh position={[0, 0.78, 0.62]}>
            <sphereGeometry args={[0.018, 8, 8]} />
            <meshStandardMaterial color="#FFE17A" roughness={0.22} />
          </mesh>
        </group>

        {/* Fluffy tail (round teddy tail for bear, cloud puff tail for pup) */}
        <mesh ref={tailRef} position={[0, 0.28, -0.32]} scale={[1, 0.95, 1]}>
          <sphereGeometry args={[isBear ? 0.115 : 0.11, 12, 12]} />
          <meshStandardMaterial color={furColor} roughness={isBear ? 0.38 : 0.3} />
        </mesh>
      </group>

      {/* 3D Celebration / Jump Sparkles */}
      <group ref={sparkleGroupRef} visible={false}>
        {sparkles.map((sp, i) => (
          <mesh key={i}>
            <octahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color={sp.color} />
          </mesh>
        ))}
      </group>

      {/* 3D Rising Pink Pastel Heart/Octahedron Burst for 'heart' emote & 'hug' */}
      <group ref={heartGroupRef} visible={false}>
        {heartParticles.map((hp, i) => (
          <group key={i}>
            {i % 2 === 0 ? (
              <>
                <mesh position={[-0.36, 0.25, 0]}>
                  <sphereGeometry args={[0.45, 8, 8]} />
                  <meshBasicMaterial color={hp.color} />
                </mesh>
                <mesh position={[0.36, 0.25, 0]}>
                  <sphereGeometry args={[0.45, 8, 8]} />
                  <meshBasicMaterial color={hp.color} />
                </mesh>
                <mesh position={[0, -0.25, 0]} rotation={[0, 0, Math.PI]}>
                  <coneGeometry args={[0.68, 0.85, 8]} />
                  <meshBasicMaterial color={hp.color} />
                </mesh>
              </>
            ) : (
              <mesh scale={[0.9, 1.15, 0.7]}>
                <octahedronGeometry args={[0.8, 0]} />
                <meshBasicMaterial color={hp.color} />
              </mesh>
            )}
          </group>
        ))}
      </group>
    </group>
  );
}

function HeldTeaCupMesh() {
  return (
    <group position={[0, 0.37, 0.42]}>
      {/* Pastel cream saucer */}
      <mesh position={[0, -0.04, 0]}>
        <cylinderGeometry args={[0.095, 0.082, 0.016, 14]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.28} />
      </mesh>
      {/* Cute berry-pink teacup */}
      <mesh position={[0, 0.005, 0]}>
        <cylinderGeometry args={[0.064, 0.048, 0.075, 14]} />
        <meshStandardMaterial color="#FFB8D0" roughness={0.28} />
      </mesh>
      {/* Warm honey-tea fill */}
      <mesh position={[0, 0.038, 0]}>
        <cylinderGeometry args={[0.054, 0.054, 0.008, 12]} />
        <meshStandardMaterial color="#D89E6A" roughness={0.2} />
      </mesh>
      {/* Curved handle */}
      <mesh position={[0.064, 0.008, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <torusGeometry args={[0.024, 0.008, 6, 10, Math.PI]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.28} />
      </mesh>
      {/* Gentle steam puff */}
      <mesh position={[0.008, 0.095, 0]}>
        <sphereGeometry args={[0.02, 8, 8]} />
        <meshBasicMaterial color="#FFFFFF" transparent opacity={0.55} />
      </mesh>
    </group>
  );
}

function HeldBerrySnackMesh() {
  return (
    <group position={[0, 0.37, 0.42]}>
      {/* Pastel dessert plate */}
      <mesh position={[0, -0.036, 0]}>
        <cylinderGeometry args={[0.095, 0.082, 0.016, 14]} />
        <meshStandardMaterial color="#FFF6E8" roughness={0.28} />
      </mesh>
      {/* Golden berry tart crust */}
      <mesh position={[0, -0.01, 0]}>
        <cylinderGeometry args={[0.068, 0.056, 0.036, 12]} />
        <meshStandardMaterial color="#F2C28B" roughness={0.38} />
      </mesh>
      {/* Whipped cream puff */}
      <mesh position={[0, 0.016, 0]} scale={[1.15, 0.72, 1.15]}>
        <sphereGeometry args={[0.044, 10, 10]} />
        <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
      </mesh>
      {/* Trio of bright cloudberries */}
      <mesh position={[0, 0.052, 0.004]}>
        <sphereGeometry args={[0.024, 8, 8]} />
        <meshStandardMaterial color="#FF7EA8" roughness={0.25} />
      </mesh>
      <mesh position={[-0.024, 0.038, 0.016]}>
        <sphereGeometry args={[0.02, 8, 8]} />
        <meshStandardMaterial color="#FF9EBB" roughness={0.25} />
      </mesh>
      <mesh position={[0.024, 0.038, 0.014]}>
        <sphereGeometry args={[0.02, 8, 8]} />
        <meshStandardMaterial color="#FF9EBB" roughness={0.25} />
      </mesh>
      {/* Tiny mint leaf garnish */}
      <mesh position={[0.028, 0.056, -0.012]} rotation={[0.2, 0.4, -0.45]} scale={[1.35, 0.45, 0.65]}>
        <sphereGeometry args={[0.018, 8, 8]} />
        <meshStandardMaterial color="#8DD6A5" roughness={0.35} />
      </mesh>
    </group>
  );
}

function HatPieceMesh({ piece, isBear = false }: { piece: OutfitPiece; isBear?: boolean }) {
  switch (piece.style) {
    case 'mail-beret':
      return (
        <group
          position={isBear ? [0, 0.375, 0.01] : [0.04, 0.35, -0.01]}
          rotation={isBear ? [0.06, 0, -0.08] : [0.08, 0, -0.18]}
          scale={isBear ? [0.78, 0.86, 0.82] : [1, 1, 1]}
        >
          {/* Plump berry beret */}
          <mesh scale={[1.18, 0.46, 1.18]}>
            <sphereGeometry args={[0.25, 16, 14]} />
            <meshStandardMaterial color={piece.color} roughness={0.32} />
          </mesh>
          {/* Soft cream band rim */}
          <mesh position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.22, 0.024, 8, 20]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.3} />
          </mesh>
          {/* Beret stem */}
          <mesh position={[0, 0.125, 0]}>
            <cylinderGeometry args={[0.02, 0.026, 0.08, 8]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.3} />
          </mesh>
          {/* Tiny gold cloud-post emblem */}
          <mesh position={[-0.12, 0.01, 0.22]}>
            <octahedronGeometry args={[0.042, 0]} />
            <meshStandardMaterial color="#FFD166" roughness={0.22} metalness={0.18} />
          </mesh>
        </group>
      );

    case 'prince-crown':
      return (
        <group
          position={isBear ? [0, 0.375, 0.01] : [0, 0.36, 0.01]}
          rotation={isBear ? [-0.05, 0, 0] : [-0.06, 0, 0]}
          scale={isBear ? [0.88, 0.92, 0.88] : [1, 1, 1]}
        >
          {/* Golden crown band */}
          <mesh>
            <cylinderGeometry args={[0.21, 0.185, 0.12, 16]} />
            <meshStandardMaterial color={piece.color} roughness={0.22} metalness={0.25} />
          </mesh>
          {/* 5 royal crown spikes + pearl tips */}
          {[0, 1, 2, 3, 4].map((i) => {
            const a = (i / 5) * Math.PI * 2;
            const x = Math.sin(a) * 0.185;
            const z = Math.cos(a) * 0.185;
            return (
              <group key={i} position={[x, 0.1, z]}>
                <mesh>
                  <coneGeometry args={[0.048, 0.11, 8]} />
                  <meshStandardMaterial color={piece.color} roughness={0.22} metalness={0.25} />
                </mesh>
                <mesh position={[0, 0.065, 0]}>
                  <sphereGeometry args={[0.024, 8, 8]} />
                  <meshStandardMaterial color="#FFFDF9" roughness={0.2} />
                </mesh>
              </group>
            );
          })}
          {/* Sky-blue front royal gem */}
          <mesh position={[0, 0.01, 0.205]}>
            <octahedronGeometry args={[0.05, 0]} />
            <meshStandardMaterial
              color={piece.accentColor}
              emissive={piece.accentColor}
              emissiveIntensity={0.25}
              roughness={0.18}
            />
          </mesh>
        </group>
      );

    case 'sailor-cap':
      return (
        <group
          position={isBear ? [0, 0.375, 0.01] : [0, 0.35, 0.01]}
          rotation={isBear ? [-0.06, 0, 0] : [-0.08, 0, 0]}
          scale={isBear ? [0.8, 0.88, 0.82] : [1, 1, 1]}
        >
          <mesh>
            <cylinderGeometry args={[0.26, 0.21, 0.13, 18]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
          </mesh>
          <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.215, 0.032, 10, 20]} />
            <meshStandardMaterial color={piece.color} roughness={0.28} />
          </mesh>
          {/* Gold anchor button */}
          <mesh position={[0, 0.01, 0.22]}>
            <sphereGeometry args={[0.042, 10, 10]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.24} metalness={0.2} />
          </mesh>
          {/* Little sailor ribbon tails at back */}
          <mesh position={[-0.05, -0.06, -0.24]} rotation={[0.45, 0, 0.2]}>
            <boxGeometry args={[0.05, 0.16, 0.015]} />
            <meshStandardMaterial color={piece.color} roughness={0.32} />
          </mesh>
          <mesh position={[0.05, -0.06, -0.24]} rotation={[0.45, 0, -0.2]}>
            <boxGeometry args={[0.05, 0.16, 0.015]} />
            <meshStandardMaterial color={piece.color} roughness={0.32} />
          </mesh>
        </group>
      );

    case 'nightcap':
      return (
        <group
          position={isBear ? [0, 0.365, -0.01] : [0, 0.34, -0.02]}
          rotation={isBear ? [-0.08, 0, 0.08] : [-0.1, 0, 0.16]}
          scale={isBear ? [0.76, 0.86, 0.78] : [1, 1, 1]}
        >
          {/* Cream plush brim cuff */}
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.24, 0.048, 10, 20]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.38} />
          </mesh>
          {/* Soft tilted lavender sleeping cone */}
          <mesh position={[0.04, 0.18, -0.02]} rotation={[0.05, 0, -0.26]}>
            <coneGeometry args={[0.23, 0.42, 16]} />
            <meshStandardMaterial color={piece.color} roughness={0.34} />
          </mesh>
          {/* Drooping tip + starlight pom-pom */}
          <mesh position={[0.18, 0.34, -0.03]} rotation={[0, 0, -0.9]}>
            <coneGeometry args={[0.085, 0.2, 12]} />
            <meshStandardMaterial color={piece.color} roughness={0.34} />
          </mesh>
          <mesh position={[0.28, 0.28, -0.02]}>
            <sphereGeometry args={[0.068, 12, 12]} />
            <meshStandardMaterial
              color={piece.accentColor}
              emissive={piece.accentColor}
              emissiveIntensity={0.28}
              roughness={0.26}
            />
          </mesh>
        </group>
      );

    case 'winter-beanie':
      return (
        <group
          position={isBear ? [0, 0.355, 0.005] : [0, 0.32, 0]}
          scale={isBear ? [0.76, 0.86, 0.78] : [1, 1, 1]}
        >
          {/* Ribbed frost-blue knit dome */}
          <mesh position={[0, 0.06, 0]} scale={[1.05, 0.92, 1.05]}>
            <sphereGeometry args={[0.25, 16, 14]} />
            <meshStandardMaterial color={piece.color} roughness={0.44} />
          </mesh>
          {/* Thick snow-white cuff */}
          <mesh position={[0, -0.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.245, 0.056, 10, 20]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.42} />
          </mesh>
          {/* Fluffy pom-pom on top */}
          <mesh position={[0, 0.31, 0]}>
            <sphereGeometry args={[0.085, 12, 12]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
          </mesh>
          {/* Cozy rosy berry + holly leaf */}
          <mesh position={[0.16, 0.04, 0.2]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.26} />
          </mesh>
          <mesh position={[0.21, 0.05, 0.18]} rotation={[0, 0.4, 0.3]} scale={[1.3, 0.5, 0.5]}>
            <sphereGeometry args={[0.035, 8, 8]} />
            <meshStandardMaterial color="#8BD4A8" roughness={0.35} />
          </mesh>
        </group>
      );

    case 'rose-beret':
    default:
      return (
        <group
          position={isBear ? [0, 0.375, 0.01] : [-0.04, 0.35, 0]}
          rotation={isBear ? [0.06, 0, 0.08] : [0.08, 0, 0.18]}
          scale={isBear ? [0.76, 0.86, 0.8] : [1, 1, 1]}
        >
          {/* Blush rose painter beret */}
          <mesh scale={[1.2, 0.48, 1.18]}>
            <sphereGeometry args={[0.255, 16, 14]} />
            <meshStandardMaterial color={piece.color} roughness={0.32} />
          </mesh>
          {/* Sculpted pastel rosebud on front side */}
          <group position={[0.14, 0.06, 0.18]}>
            <mesh>
              <sphereGeometry args={[0.055, 10, 10]} />
              <meshStandardMaterial color={piece.accentColor} roughness={0.28} />
            </mesh>
            <mesh position={[-0.04, -0.01, 0.02]}>
              <sphereGeometry args={[0.038, 8, 8]} />
              <meshStandardMaterial color="#FFB8CE" roughness={0.3} />
            </mesh>
            <mesh position={[0.04, -0.01, 0.02]}>
              <sphereGeometry args={[0.038, 8, 8]} />
              <meshStandardMaterial color="#FFB8CE" roughness={0.3} />
            </mesh>
            <mesh position={[0.06, -0.03, -0.01]} rotation={[0, 0, -0.4]} scale={[1.4, 0.5, 0.6]}>
              <sphereGeometry args={[0.032, 8, 8]} />
              <meshStandardMaterial color="#8DD6A5" roughness={0.35} />
            </mesh>
          </group>
        </group>
      );
  }
}

function TopPieceMesh({ piece }: { piece: OutfitPiece }) {
  switch (piece.style) {
    case 'mail-coat':
      return (
        <group position={[0, 0.41, 0]}>
          {/* Sky-blue carrier vest */}
          <mesh scale={[1.06, 0.82, 1.01]}>
            <cylinderGeometry args={[0.285, 0.345, 0.34, 18]} />
            <meshStandardMaterial color={piece.color} roughness={0.34} />
          </mesh>
          {/* Cream collar ring */}
          <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.225, 0.038, 10, 20]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.3} />
          </mesh>
          {/* Two golden mail buttons */}
          <mesh position={[0, 0.04, 0.325]}>
            <sphereGeometry args={[0.034, 10, 10]} />
            <meshStandardMaterial color="#FFD166" roughness={0.22} metalness={0.2} />
          </mesh>
          <mesh position={[0, -0.055, 0.335]}>
            <sphereGeometry args={[0.034, 10, 10]} />
            <meshStandardMaterial color="#FFD166" roughness={0.22} metalness={0.2} />
          </mesh>
        </group>
      );

    case 'prince-cape':
      return (
        <group position={[0, 0.45, -0.02]}>
          {/* Royal sky capelet */}
          <mesh>
            <cylinderGeometry args={[0.22, 0.39, 0.3, 18]} />
            <meshStandardMaterial color={piece.color} roughness={0.3} />
          </mesh>
          {/* Golden trim hem */}
          <mesh position={[0, -0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.385, 0.022, 8, 22]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.22} metalness={0.25} />
          </mesh>
          {/* Twin golden shoulder epaulettes */}
          <mesh position={[-0.27, 0.1, 0.02]} scale={[1.2, 0.55, 0.9]}>
            <sphereGeometry args={[0.07, 10, 10]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.22} metalness={0.25} />
          </mesh>
          <mesh position={[0.27, 0.1, 0.02]} scale={[1.2, 0.55, 0.9]}>
            <sphereGeometry args={[0.07, 10, 10]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.22} metalness={0.25} />
          </mesh>
          {/* Star clasp at chest */}
          <mesh position={[0, 0.08, 0.26]}>
            <octahedronGeometry args={[0.055, 0]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.2} metalness={0.25} />
          </mesh>
        </group>
      );

    case 'sailor-collar':
      return (
        <group position={[0, 0.44, 0]}>
          {/* Crisp white nautical tunic */}
          <mesh position={[0, -0.02, 0]} scale={[1.05, 0.8, 1.0]}>
            <cylinderGeometry args={[0.28, 0.34, 0.32, 18]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.32} />
          </mesh>
          {/* Sailor flap collar */}
          <mesh position={[0, 0.09, -0.04]} rotation={[0.18, 0, 0]}>
            <cylinderGeometry args={[0.22, 0.35, 0.16, 16]} />
            <meshStandardMaterial color={piece.color} roughness={0.3} />
          </mesh>
          {/* Coral neckerchief knot + ribbons */}
          <mesh position={[0, 0.02, 0.285]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.095, 0.095, 0.05]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.28} />
          </mesh>
          <mesh position={[-0.04, -0.06, 0.31]} rotation={[0, 0, 0.24]}>
            <boxGeometry args={[0.045, 0.12, 0.03]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.28} />
          </mesh>
          <mesh position={[0.04, -0.06, 0.31]} rotation={[0, 0, -0.24]}>
            <boxGeometry args={[0.045, 0.12, 0.03]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.28} />
          </mesh>
        </group>
      );

    case 'pajama-top':
      return (
        <group position={[0, 0.41, 0]}>
          {/* Soft lavender pajama top */}
          <mesh scale={[1.06, 0.84, 1.01]}>
            <cylinderGeometry args={[0.285, 0.35, 0.34, 18]} />
            <meshStandardMaterial color={piece.color} roughness={0.36} />
          </mesh>
          {/* Cream peter-pan collar */}
          <mesh position={[-0.09, 0.14, 0.19]} scale={[1.2, 0.45, 0.9]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.32} />
          </mesh>
          <mesh position={[0.09, 0.14, 0.19]} scale={[1.2, 0.45, 0.9]}>
            <sphereGeometry args={[0.075, 10, 10]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.32} />
          </mesh>
          {/* Glowing starlight buttons */}
          {[0.05, -0.04].map((yPos, idx) => (
            <mesh key={idx} position={[0, yPos, 0.33]}>
              <octahedronGeometry args={[0.034, 0]} />
              <meshStandardMaterial
                color={piece.accentColor}
                emissive={piece.accentColor}
                emissiveIntensity={0.25}
                roughness={0.24}
              />
            </mesh>
          ))}
        </group>
      );

    case 'knit-sweater':
      return (
        <group position={[0, 0.42, 0]}>
          {/* Chunky frost-mint knit body */}
          <mesh scale={[1.08, 0.84, 1.03]}>
            <cylinderGeometry args={[0.29, 0.355, 0.34, 18]} />
            <meshStandardMaterial color={piece.color} roughness={0.45} />
          </mesh>
          {/* White winter stripe band */}
          <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.335, 0.026, 8, 20]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
          </mesh>
          {/* Cozy wrapped coral winter scarf */}
          <mesh position={[0, 0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.235, 0.058, 10, 20]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.42} />
          </mesh>
          {/* Hanging scarf tail */}
          <mesh position={[0.14, 0.02, 0.285]} rotation={[0.08, 0, -0.18]}>
            <boxGeometry args={[0.09, 0.22, 0.045]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.42} />
          </mesh>
        </group>
      );

    case 'atelier-smock':
    default:
      return (
        <group position={[0, 0.42, 0]}>
          {/* Cream ruffled artist smock */}
          <mesh scale={[1.07, 0.84, 1.02]}>
            <cylinderGeometry args={[0.285, 0.36, 0.34, 18]} />
            <meshStandardMaterial color={piece.color} roughness={0.32} />
          </mesh>
          {/* Scalloped rose yoke collar */}
          <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.25, 0.046, 10, 20]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.3} />
          </mesh>
          {/* Rose chest ribbon bow */}
          <mesh position={[-0.055, 0.06, 0.3]} scale={[1.1, 0.75, 0.55]}>
            <sphereGeometry args={[0.045, 10, 10]} />
            <meshStandardMaterial color="#D65A8A" roughness={0.28} />
          </mesh>
          <mesh position={[0.055, 0.06, 0.3]} scale={[1.1, 0.75, 0.55]}>
            <sphereGeometry args={[0.045, 10, 10]} />
            <meshStandardMaterial color="#D65A8A" roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.06, 0.31]}>
            <sphereGeometry args={[0.03, 8, 8]} />
            <meshStandardMaterial color="#FFE082" roughness={0.24} />
          </mesh>
        </group>
      );
  }
}

function BottomPieceMesh({ piece }: { piece: OutfitPiece }) {
  switch (piece.style) {
    case 'mail-shorts':
      return (
        <group position={[0, 0.24, 0]}>
          {/* Tailored waist + shorts body */}
          <mesh>
            <cylinderGeometry args={[0.335, 0.34, 0.16, 18]} />
            <meshStandardMaterial color={piece.color} roughness={0.34} />
          </mesh>
          {/* Golden belt trim + buckle */}
          <mesh position={[0, 0.065, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.332, 0.022, 8, 20]} />
            <meshStandardMaterial color="#FFFDF9" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.065, 0.34]}>
            <boxGeometry args={[0.08, 0.055, 0.03]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.22} metalness={0.2} />
          </mesh>
          {/* Twin short leg cuffs */}
          <mesh position={[-0.13, -0.07, 0.02]}>
            <cylinderGeometry args={[0.115, 0.125, 0.11, 12]} />
            <meshStandardMaterial color={piece.color} roughness={0.34} />
          </mesh>
          <mesh position={[0.13, -0.07, 0.02]}>
            <cylinderGeometry args={[0.115, 0.125, 0.11, 12]} />
            <meshStandardMaterial color={piece.color} roughness={0.34} />
          </mesh>
        </group>
      );

    case 'prince-bloomers':
      return (
        <group position={[0, 0.24, 0]}>
          {/* Puffy royal cloud bloomers */}
          <mesh scale={[1.14, 0.72, 1.08]}>
            <sphereGeometry args={[0.335, 18, 14]} />
            <meshStandardMaterial color={piece.color} roughness={0.3} />
          </mesh>
          {/* Golden waist sash */}
          <mesh position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.33, 0.028, 8, 22]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.22} metalness={0.24} />
          </mesh>
          {/* Twin puffed leg bands */}
          <mesh position={[-0.13, -0.08, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.115, 0.024, 8, 16]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.25} />
          </mesh>
          <mesh position={[0.13, -0.08, 0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.115, 0.024, 8, 16]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.25} />
          </mesh>
        </group>
      );

    case 'sailor-shorts':
      return (
        <group position={[0, 0.24, 0]}>
          <mesh>
            <cylinderGeometry args={[0.335, 0.35, 0.16, 18]} />
            <meshStandardMaterial color={piece.color} roughness={0.32} />
          </mesh>
          {/* Crisp white nautical stripe */}
          <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.346, 0.018, 8, 22]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.28} />
          </mesh>
          {/* Twin gold sailor buttons */}
          <mesh position={[-0.09, 0.04, 0.33]}>
            <sphereGeometry args={[0.028, 8, 8]} />
            <meshStandardMaterial color="#FFD166" roughness={0.22} metalness={0.2} />
          </mesh>
          <mesh position={[0.09, 0.04, 0.33]}>
            <sphereGeometry args={[0.028, 8, 8]} />
            <meshStandardMaterial color="#FFD166" roughness={0.22} metalness={0.2} />
          </mesh>
          <mesh position={[-0.13, -0.07, 0.02]}>
            <cylinderGeometry args={[0.115, 0.125, 0.1, 12]} />
            <meshStandardMaterial color={piece.color} roughness={0.32} />
          </mesh>
          <mesh position={[0.13, -0.07, 0.02]}>
            <cylinderGeometry args={[0.115, 0.125, 0.1, 12]} />
            <meshStandardMaterial color={piece.color} roughness={0.32} />
          </mesh>
        </group>
      );

    case 'pajama-pants':
      return (
        <group position={[0, 0.24, 0]}>
          {/* Comfy lavender culottes */}
          <mesh>
            <cylinderGeometry args={[0.335, 0.37, 0.18, 18]} />
            <meshStandardMaterial color={piece.color} roughness={0.36} />
          </mesh>
          {/* Soft cream scalloped hem */}
          <mesh position={[0, -0.085, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.368, 0.025, 8, 22]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.34} />
          </mesh>
          {/* Tiny glowing moon charm at waist */}
          <mesh position={[0, 0.06, 0.335]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial
              color="#FFE58F"
              emissive="#FFE58F"
              emissiveIntensity={0.25}
              roughness={0.24}
            />
          </mesh>
        </group>
      );

    case 'snow-overalls':
      return (
        <group position={[0, 0.25, 0]}>
          {/* Cozy snowdrift overalls skirt/shorts */}
          <mesh>
            <cylinderGeometry args={[0.34, 0.385, 0.19, 18]} />
            <meshStandardMaterial color={piece.color} roughness={0.38} />
          </mesh>
          {/* Fluffy white snow-trim hem */}
          <mesh position={[0, -0.09, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.38, 0.036, 10, 22]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.42} />
          </mesh>
          {/* Cute front bib pocket */}
          <mesh position={[0, 0.03, 0.34]}>
            <boxGeometry args={[0.16, 0.11, 0.035]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.36} />
          </mesh>
        </group>
      );

    case 'rose-skirt':
    default:
      return (
        <group position={[0, 0.25, 0]}>
          {/* Flared petal-tier rose skirt */}
          <mesh>
            <cylinderGeometry args={[0.32, 0.43, 0.22, 20]} />
            <meshStandardMaterial color={piece.color} roughness={0.32} />
          </mesh>
          {/* Cream lace under-trim */}
          <mesh position={[0, -0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.425, 0.024, 8, 24]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.3} />
          </mesh>
          {/* Scalloped rose petal puffs around the skirt */}
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
            const a = (i / 8) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.sin(a) * 0.38, -0.05, Math.cos(a) * 0.38]}
                scale={[1, 0.72, 0.75]}
              >
                <sphereGeometry args={[0.075, 10, 10]} />
                <meshStandardMaterial color={i % 2 === 0 ? piece.color : '#FFB6CE'} roughness={0.3} />
              </mesh>
            );
          })}
        </group>
      );
  }
}

function AccessoryPieceMesh({ piece }: { piece: OutfitPiece }) {
  switch (piece.style) {
    case 'mail-satchel':
      return (
        <group>
          {/* Crossbody strap */}
          <mesh position={[0, 0.44, 0]} rotation={[0.12, 0, -0.62]}>
            <torusGeometry args={[0.355, 0.024, 8, 24]} />
            <meshStandardMaterial color={piece.color} roughness={0.32} />
          </mesh>
          {/* Postman satchel pouch on right hip/back */}
          <group position={[0.32, 0.28, -0.14]} rotation={[0, 0.55, 0.08]}>
            <mesh>
              <boxGeometry args={[0.2, 0.18, 0.11]} />
              <meshStandardMaterial color={piece.color} roughness={0.32} />
            </mesh>
            {/* Cream envelope flap */}
            <mesh position={[0, 0.04, 0.052]}>
              <boxGeometry args={[0.18, 0.085, 0.025]} />
              <meshStandardMaterial color={piece.accentColor} roughness={0.3} />
            </mesh>
            {/* Gold mail seal */}
            <mesh position={[0, 0.01, 0.068]}>
              <sphereGeometry args={[0.026, 8, 8]} />
              <meshStandardMaterial color="#FFD166" roughness={0.22} metalness={0.2} />
            </mesh>
          </group>
        </group>
      );

    case 'star-wings':
      return (
        <group position={[0, 0.48, -0.3]}>
          {/* Left starlight wing */}
          <group position={[-0.22, 0.04, -0.03]} rotation={[0.1, -0.35, 0.28]}>
            <mesh scale={[1.45, 0.78, 0.24]}>
              <sphereGeometry args={[0.16, 12, 12]} />
              <meshStandardMaterial
                color={piece.color}
                emissive={piece.color}
                emissiveIntensity={0.2}
                roughness={0.26}
              />
            </mesh>
            <mesh position={[-0.08, -0.09, 0]} scale={[1.05, 0.58, 0.22]}>
              <sphereGeometry args={[0.12, 10, 10]} />
              <meshStandardMaterial color={piece.accentColor} roughness={0.28} />
            </mesh>
          </group>
          {/* Right starlight wing */}
          <group position={[0.22, 0.04, -0.03]} rotation={[0.1, 0.35, -0.28]}>
            <mesh scale={[1.45, 0.78, 0.24]}>
              <sphereGeometry args={[0.16, 12, 12]} />
              <meshStandardMaterial
                color={piece.color}
                emissive={piece.color}
                emissiveIntensity={0.2}
                roughness={0.26}
              />
            </mesh>
            <mesh position={[0.08, -0.09, 0]} scale={[1.05, 0.58, 0.22]}>
              <sphereGeometry args={[0.12, 10, 10]} />
              <meshStandardMaterial color={piece.accentColor} roughness={0.28} />
            </mesh>
          </group>
          {/* Floating golden star center */}
          <mesh position={[0, 0.05, -0.06]}>
            <octahedronGeometry args={[0.065, 0]} />
            <meshStandardMaterial
              color="#FFD76B"
              emissive="#FFD76B"
              emissiveIntensity={0.35}
              roughness={0.2}
            />
          </mesh>
        </group>
      );

    case 'life-ring':
      return (
        <group position={[0, 0.44, -0.34]} rotation={[0.12, 0, 0]}>
          {/* Pastel coral life preserver ring */}
          <mesh>
            <torusGeometry args={[0.17, 0.058, 12, 22]} />
            <meshStandardMaterial color={piece.color} roughness={0.3} />
          </mesh>
          {/* 4 crisp white nautical bands */}
          {[0, 1, 2, 3].map((i) => {
            const a = (i / 4) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0]}
                rotation={[0, 0, a]}
              >
                <boxGeometry args={[0.12, 0.055, 0.12]} />
                <meshStandardMaterial color={piece.accentColor} roughness={0.28} />
              </mesh>
            );
          })}
        </group>
      );

    case 'moon-pillow':
      return (
        <group position={[0, 0.46, -0.34]}>
          {/* Soft lavender cloud puff cushion */}
          <mesh position={[-0.1, -0.02, 0]} scale={[1.15, 0.85, 0.65]}>
            <sphereGeometry args={[0.13, 12, 12]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.36} />
          </mesh>
          <mesh position={[0.1, -0.02, 0]} scale={[1.15, 0.85, 0.65]}>
            <sphereGeometry args={[0.13, 12, 12]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.36} />
          </mesh>
          {/* Glowing crescent moon perched on top */}
          <mesh position={[0, 0.08, -0.03]} rotation={[0, 0, 0.45]}>
            <torusGeometry args={[0.11, 0.036, 10, 18, Math.PI * 1.35]} />
            <meshStandardMaterial
              color={piece.color}
              emissive={piece.color}
              emissiveIntensity={0.32}
              roughness={0.24}
            />
          </mesh>
        </group>
      );

    case 'snow-scarf':
      return (
        <group position={[0, 0.45, -0.32]}>
          {/* Frosty pink ribbon bow */}
          <mesh position={[-0.1, 0.02, 0]} scale={[1.2, 0.78, 0.55]}>
            <sphereGeometry args={[0.085, 12, 12]} />
            <meshStandardMaterial color={piece.color} roughness={0.32} />
          </mesh>
          <mesh position={[0.1, 0.02, 0]} scale={[1.2, 0.78, 0.55]}>
            <sphereGeometry args={[0.085, 12, 12]} />
            <meshStandardMaterial color={piece.color} roughness={0.32} />
          </mesh>
          {/* Trailing winter ribbons */}
          <mesh position={[-0.06, -0.1, -0.02]} rotation={[0.25, 0, 0.24]}>
            <boxGeometry args={[0.055, 0.18, 0.025]} />
            <meshStandardMaterial color={piece.color} roughness={0.34} />
          </mesh>
          <mesh position={[0.06, -0.1, -0.02]} rotation={[0.25, 0, -0.24]}>
            <boxGeometry args={[0.055, 0.18, 0.025]} />
            <meshStandardMaterial color={piece.color} roughness={0.34} />
          </mesh>
          {/* Sparkling ice snowflake crystal center */}
          <mesh position={[0, 0.02, -0.03]}>
            <octahedronGeometry args={[0.062, 0]} />
            <meshStandardMaterial
              color={piece.accentColor}
              emissive={piece.accentColor}
              emissiveIntensity={0.3}
              roughness={0.18}
            />
          </mesh>
        </group>
      );

    case 'rose-bow':
    default:
      return (
        <group position={[0, 0.45, -0.32]}>
          {/* Oversized velvety rose bow */}
          <mesh position={[-0.12, 0.02, 0]} rotation={[0, 0, 0.15]} scale={[1.3, 0.88, 0.55]}>
            <sphereGeometry args={[0.095, 12, 12]} />
            <meshStandardMaterial color={piece.color} roughness={0.28} />
          </mesh>
          <mesh position={[0.12, 0.02, 0]} rotation={[0, 0, -0.15]} scale={[1.3, 0.88, 0.55]}>
            <sphereGeometry args={[0.095, 12, 12]} />
            <meshStandardMaterial color={piece.color} roughness={0.28} />
          </mesh>
          {/* Flowing ribbon streamers */}
          <mesh position={[-0.07, -0.12, -0.01]} rotation={[0.2, 0, 0.2]}>
            <boxGeometry args={[0.06, 0.2, 0.02]} />
            <meshStandardMaterial color={piece.color} roughness={0.3} />
          </mesh>
          <mesh position={[0.07, -0.12, -0.01]} rotation={[0.2, 0, -0.2]}>
            <boxGeometry args={[0.06, 0.2, 0.02]} />
            <meshStandardMaterial color={piece.color} roughness={0.3} />
          </mesh>
          {/* Golden pearl center brooch */}
          <mesh position={[0, 0.02, -0.02]}>
            <sphereGeometry args={[0.056, 10, 10]} />
            <meshStandardMaterial color={piece.accentColor} roughness={0.22} metalness={0.22} />
          </mesh>
        </group>
      );
  }
}
