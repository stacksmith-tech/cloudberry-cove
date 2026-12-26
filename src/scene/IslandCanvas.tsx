import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import { ISLANDS } from '../data/catalog';
import { MYSTERY_BIOMES } from '../data/mysteryIslandGen';
import { useGameStore } from '../store/useGameStore';
import type { IslandPalette, SpeechBubbleState, TimeOfDay } from '../types/game';
import { AvatarRig } from './AvatarRig';
import { localAvatarLive } from './avatarLivePos';
import { CottageInterior } from './CottageInterior';
import { IslandWorld } from './IslandWorld';
import { MysteryIslandScene } from './MysteryIslandScene';
import { getSkyColors, resolveTimeOfDay, SkyWeather } from './SkyWeather';

const EMOTE_ONLY_TEXTS = new Set(['👋', '❤️', '✨', '☕', '🐻', '🐶']);

interface AvatarBubbleOverlayProps {
  anchorRef: RefObject<HTMLDivElement | null>;
  speechBubble?: SpeechBubbleState | null;
  nameTag?: string | null;
  isOnline?: boolean;
}

function AvatarBubbleOverlay({
  anchorRef,
  speechBubble = null,
  nameTag = null,
  isOnline = false,
}: AvatarBubbleOverlayProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!speechBubble) return;
    const now = Date.now();
    setNowMs(now);
    const remaining = speechBubble.expiresAt - now;
    if (remaining <= 0) return;
    const timer = window.setTimeout(() => {
      setNowMs(Date.now());
    }, remaining + 30);
    return () => window.clearTimeout(timer);
  }, [speechBubble?.nonce, speechBubble?.expiresAt]);

  const showSpeechBubble = Boolean(
    speechBubble && speechBubble.text.trim().length > 0 && nowMs < speechBubble.expiresAt
  );
  const showNameTag = Boolean(!showSpeechBubble && nameTag && nameTag.trim().length > 0);
  const isEmoteOnly =
    showSpeechBubble && speechBubble ? EMOTE_ONLY_TEXTS.has(speechBubble.text.trim()) : false;

  return (
    <div
      ref={anchorRef}
      className="pointer-events-none absolute top-0 left-0 pb-1 will-change-transform select-none"
      style={{ opacity: 0 }}
    >
      {showSpeechBubble && speechBubble ? (
        <div className="pointer-events-none flex flex-col items-center select-none">
          <div
            className={`rounded-[16px] border-[1.5px] border-[#EED7E3] bg-[#FFFDF9]/98 text-center shadow-[0_6px_16px_rgba(124,78,104,0.18)] ${
              isEmoteOnly
                ? 'px-2.5 py-1 text-[18px] leading-none'
                : 'font-display max-w-[184px] w-max px-3 py-1.5 text-[11.5px] leading-snug font-bold text-[#4A3846] break-words'
            }`}
          >
            {speechBubble.text}
          </div>
          <span
            aria-hidden="true"
            className="-mt-[5px] block h-2.5 w-2.5 rotate-45 rounded-[2px] border-r-[1.5px] border-b-[1.5px] border-[#EED7E3] bg-[#FFFDF9]"
          />
        </div>
      ) : showNameTag ? (
        <div
          className={`pointer-events-none inline-flex items-center gap-1.5 rounded-full border border-white/95 bg-[#FFFDF9]/92 px-2.5 py-0.5 font-display text-[10.5px] font-bold whitespace-nowrap text-[#5C4656] shadow-[0_3px_10px_rgba(124,78,104,0.12)] select-none ${
            isOnline ? 'opacity-100' : 'opacity-85'
          }`}
        >
          {isOnline && (
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full bg-[#4CD98B] ring-2 ring-[#4CD98B]/25"
            />
          )}
          <span>{nameTag}</span>
        </div>
      ) : null}
    </div>
  );
}

function IslandOrbitControls() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const unlockedIslets = useGameStore((s) => s.worldState.unlockedIslets);
  const cameraResetNonce = useGameStore((s) => s.cameraResetNonce);
  const avatarTarget = useGameStore((s) => s.avatarTarget);
  const localSitSpot = useGameStore((s) => s.localSitSpot);

  const isInteractingRef = useRef(false);
  const userPannedAwayRef = useRef(false);
  const interactionStartTargetRef = useRef(new THREE.Vector3());

  const hotSpringUnlocked = unlockedIslets.includes('hot-spring');
  const cafeUnlocked = unlockedIslets.includes('cafe-deck');
  const northUnlocked = unlockedIslets.includes('north-overlook');
  const westUnlocked = unlockedIslets.includes('west-lighthouse');
  const anyIsletUnlocked = hotSpringUnlocked || cafeUnlocked || northUnlocked || westUnlocked;
  const maxDist = anyIsletUnlocked ? 17.2 : 13.8;

  // Resume gentle soft-follow whenever the player starts walking to a new spot or sits down
  useEffect(() => {
    userPannedAwayRef.current = false;
  }, [avatarTarget, localSitSpot]);

  useEffect(() => {
    userPannedAwayRef.current = false;
    camera.position.set(0.35, 6.7, 11.6);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.set(0, 0.45, -0.25);
      controls.update();
    }
  }, [camera, cameraResetNonce]);

  useFrame((_, rawDelta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const delta = Math.min(rawDelta, 0.05);

    const minX = westUnlocked ? -9.4 : cafeUnlocked ? -8.4 : -4.4;
    const maxX = hotSpringUnlocked ? 8.6 : 4.4;
    const minZ = northUnlocked ? -8.6 : -4.2;
    const maxZ = cafeUnlocked ? 6.2 : 5.2;

    // Gentle Animal-Crossing-style soft-follow camera:
    // Glides smoothly to keep the walking character centered while preserving zoom & orbit angle!
    if (
      !isInteractingRef.current &&
      !userPannedAwayRef.current &&
      localAvatarLive.sceneLocation === 'island'
    ) {
      const desiredX = THREE.MathUtils.clamp(localAvatarLive.x * 0.85, minX, maxX);
      const desiredY = THREE.MathUtils.clamp(0.45 + localAvatarLive.y * 0.7, 0.3, 1.1);
      const desiredZ = THREE.MathUtils.clamp(localAvatarLive.z * 0.82 - 0.55, minZ, maxZ);

      const followAlpha = 1 - Math.exp(-(localAvatarLive.isWalking ? 3.8 : 2.6) * delta);
      const stepX = (desiredX - controls.target.x) * followAlpha;
      const stepY = (desiredY - controls.target.y) * followAlpha;
      const stepZ = (desiredZ - controls.target.z) * followAlpha;

      if (Math.abs(stepX) > 0.0005 || Math.abs(stepY) > 0.0005 || Math.abs(stepZ) > 0.0005) {
        controls.target.x += stepX;
        controls.target.y += stepY;
        controls.target.z += stepZ;
        camera.position.x += stepX;
        camera.position.y += stepY;
        camera.position.z += stepZ;
      }
    }

    const prevX = controls.target.x;
    const prevY = controls.target.y;
    const prevZ = controls.target.z;

    controls.target.x = THREE.MathUtils.clamp(prevX, minX, maxX);
    controls.target.y = THREE.MathUtils.clamp(prevY, 0.3, 1.1);
    controls.target.z = THREE.MathUtils.clamp(prevZ, minZ, maxZ);

    // Shift camera by the exact target clamp delta so hitting a border stops smoothly
    const dx = controls.target.x - prevX;
    const dy = controls.target.y - prevY;
    const dz = controls.target.z - prevZ;
    if (dx !== 0 || dy !== 0 || dz !== 0) {
      camera.position.x += dx;
      camera.position.y += dy;
      camera.position.z += dz;
    }

    // Keep camera comfortably above ocean water & within island orbit distance
    if (camera.position.y < 1.4) {
      camera.position.y = 1.4;
    }
    const camOffsetX = camera.position.x - controls.target.x;
    const camOffsetY = camera.position.y - controls.target.y;
    const camOffsetZ = camera.position.z - controls.target.z;
    const camDist = Math.hypot(camOffsetX, camOffsetY, camOffsetZ);
    if (camDist > maxDist && camDist > 0.001) {
      const scale = maxDist / camDist;
      camera.position.set(
        controls.target.x + camOffsetX * scale,
        Math.max(1.4, controls.target.y + camOffsetY * scale),
        controls.target.z + camOffsetZ * scale
      );
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0, 0.45, -0.25]}
      enableDamping
      dampingFactor={0.085}
      rotateSpeed={0.55}
      panSpeed={0.5}
      zoomSpeed={0.62}
      minDistance={5.4}
      maxDistance={maxDist}
      minPolarAngle={Math.PI * 0.2}
      maxPolarAngle={Math.PI * 0.42}
      enablePan
      onStart={() => {
        isInteractingRef.current = true;
        if (controlsRef.current) {
          interactionStartTargetRef.current.copy(controlsRef.current.target);
        }
      }}
      onEnd={() => {
        isInteractingRef.current = false;
        if (controlsRef.current) {
          const pannedDist = interactionStartTargetRef.current.distanceTo(
            controlsRef.current.target
          );
          if (pannedDist > 0.35) {
            // Player intentionally panned to inspect part of the island; hold until next walk
            userPannedAwayRef.current = true;
          }
        }
      }}
    />
  );
}

function CottageOrbitControls({ decorateMode }: { decorateMode: boolean }) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const cameraResetNonce = useGameStore((s) => s.cameraResetNonce);

  useEffect(() => {
    // Frame the entire cutaway dollhouse cleanly on 390x844 mobile portrait
    // Normal mode: centered between TopHud and bottom card; Decorate mode: lifted above CottageDecorSheet
    if (decorateMode) {
      camera.position.set(8.0, 6.5, 12.8);
    } else {
      camera.position.set(7.9, 8.1, 12.6);
    }
    const controls = controlsRef.current;
    if (controls) {
      controls.target.set(0.05, decorateMode ? -1.4 : 0.25, 0.05);
      controls.update();
    }
  }, [camera, decorateMode, cameraResetNonce]);

  useFrame(() => {
    const controls = controlsRef.current;
    if (!controls) return;

    const prevX = controls.target.x;
    const prevY = controls.target.y;
    const prevZ = controls.target.z;

    controls.target.x = THREE.MathUtils.clamp(prevX, -1.1, 1.1);
    controls.target.y = THREE.MathUtils.clamp(prevY, -1.8, 1.0);
    controls.target.z = THREE.MathUtils.clamp(prevZ, -1.1, 1.1);

    const dx = controls.target.x - prevX;
    const dy = controls.target.y - prevY;
    const dz = controls.target.z - prevZ;
    if (dx !== 0 || dy !== 0 || dz !== 0) {
      camera.position.x += dx;
      camera.position.y += dy;
      camera.position.z += dz;
    }

    if (camera.position.y < 1.8) {
      camera.position.y = 1.8;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0.05, 0.25, 0.05]}
      enableDamping
      dampingFactor={0.075}
      rotateSpeed={0.6}
      panSpeed={0.45}
      zoomSpeed={0.65}
      minDistance={5.6}
      maxDistance={17.6}
      minPolarAngle={Math.PI * 0.2}
      maxPolarAngle={Math.PI * 0.41}
      minAzimuthAngle={0.12}
      maxAzimuthAngle={Math.PI * 0.44}
      enablePan
    />
  );
}

function MysteryOrbitControls() {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const cameraResetNonce = useGameStore((s) => s.cameraResetNonce);
  const mysterySeed = useGameStore((s) => s.worldState.mysteryIsland.seed);
  const avatarTarget = useGameStore((s) => s.avatarTarget);
  const maxDist = 15.5;

  const isInteractingRef = useRef(false);
  const userPannedAwayRef = useRef(false);
  const interactionStartTargetRef = useRef(new THREE.Vector3());

  useEffect(() => {
    userPannedAwayRef.current = false;
  }, [avatarTarget]);

  useEffect(() => {
    userPannedAwayRef.current = false;
    camera.position.set(0.4, 6.9, 12.2);
    const controls = controlsRef.current;
    if (controls) {
      controls.target.set(0, 0.45, 0.25);
      controls.update();
    }
  }, [camera, cameraResetNonce, mysterySeed]);

  useFrame((_, rawDelta) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const delta = Math.min(rawDelta, 0.05);

    if (
      !isInteractingRef.current &&
      !userPannedAwayRef.current &&
      localAvatarLive.sceneLocation === 'mystery'
    ) {
      const desiredX = THREE.MathUtils.clamp(localAvatarLive.x * 0.85, -6.5, 6.5);
      const desiredY = THREE.MathUtils.clamp(0.45 + localAvatarLive.y * 0.6, 0.3, 1.1);
      const desiredZ = THREE.MathUtils.clamp(localAvatarLive.z * 0.85 - 0.35, -6.5, 6.5);

      const followAlpha = 1 - Math.exp(-(localAvatarLive.isWalking ? 3.8 : 2.6) * delta);
      const stepX = (desiredX - controls.target.x) * followAlpha;
      const stepY = (desiredY - controls.target.y) * followAlpha;
      const stepZ = (desiredZ - controls.target.z) * followAlpha;

      if (Math.abs(stepX) > 0.0005 || Math.abs(stepY) > 0.0005 || Math.abs(stepZ) > 0.0005) {
        controls.target.x += stepX;
        controls.target.y += stepY;
        controls.target.z += stepZ;
        camera.position.x += stepX;
        camera.position.y += stepY;
        camera.position.z += stepZ;
      }
    }

    const prevX = controls.target.x;
    const prevY = controls.target.y;
    const prevZ = controls.target.z;

    controls.target.x = THREE.MathUtils.clamp(prevX, -6.5, 6.5);
    controls.target.y = THREE.MathUtils.clamp(prevY, 0.3, 1.1);
    controls.target.z = THREE.MathUtils.clamp(prevZ, -6.5, 6.5);

    const dx = controls.target.x - prevX;
    const dy = controls.target.y - prevY;
    const dz = controls.target.z - prevZ;
    if (dx !== 0 || dy !== 0 || dz !== 0) {
      camera.position.x += dx;
      camera.position.y += dy;
      camera.position.z += dz;
    }

    if (camera.position.y < 1.4) {
      camera.position.y = 1.4;
    }
    const camOffsetX = camera.position.x - controls.target.x;
    const camOffsetY = camera.position.y - controls.target.y;
    const camOffsetZ = camera.position.z - controls.target.z;
    const camDist = Math.hypot(camOffsetX, camOffsetY, camOffsetZ);
    if (camDist > maxDist && camDist > 0.001) {
      const scale = maxDist / camDist;
      camera.position.set(
        controls.target.x + camOffsetX * scale,
        Math.max(1.4, controls.target.y + camOffsetY * scale),
        controls.target.z + camOffsetZ * scale
      );
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[0, 0.45, 0.25]}
      enableDamping
      dampingFactor={0.085}
      rotateSpeed={0.55}
      panSpeed={0.5}
      zoomSpeed={0.62}
      minDistance={5.4}
      maxDistance={maxDist}
      minPolarAngle={Math.PI * 0.2}
      maxPolarAngle={Math.PI * 0.42}
      enablePan
      onStart={() => {
        isInteractingRef.current = true;
        if (controlsRef.current) {
          interactionStartTargetRef.current.copy(controlsRef.current.target);
        }
      }}
      onEnd={() => {
        isInteractingRef.current = false;
        if (controlsRef.current) {
          const pannedDist = interactionStartTargetRef.current.distanceTo(
            controlsRef.current.target
          );
          if (pannedDist > 0.35) {
            userPannedAwayRef.current = true;
          }
        }
      }}
    />
  );
}

export function IslandCanvas() {
  const activeIslandId = useGameStore((s) => s.activeIslandId);
  const partnerName = useGameStore((s) => s.partnerName);
  const sceneLocation = useGameStore((s) => s.sceneLocation);
  const cottageState = useGameStore((s) => s.cottageState);
  const decorateMode = useGameStore((s) => s.decorateMode);
  const syncMode = useGameStore((s) => s.syncMode);
  const userRole = useGameStore((s) => s.userRole);
  const localPersonaRole = useGameStore((s) => s.localPersonaRole);
  const equippedOutfit = useGameStore((s) => s.equippedOutfit);
  const partnerEquippedOutfit = useGameStore((s) => s.partnerEquippedOutfit);
  const peerPresence = useGameStore((s) => s.peerPresence);
  const speechBubbles = useGameStore((s) => s.speechBubbles);
  const localEmote = useGameStore((s) => s.localEmote);
  const localEmoteNonce = useGameStore((s) => s.localEmoteNonce);
  const worldState = useGameStore((s) => s.worldState);
  const timeOfDayMode = useGameStore((s) => s.timeOfDayMode);
  const localSitSpot = useGameStore((s) => s.localSitSpot);
  const localCoupleInteraction = useGameStore((s) => s.localCoupleInteraction);
  const localCoupleNonce = useGameStore((s) => s.localCoupleNonce);

  const localOverlayRef = useRef<HTMLDivElement | null>(null);
  const peerOverlayRef = useRef<HTMLDivElement | null>(null);

  const island = useMemo(
    () => ISLANDS.find((i) => i.id === activeIslandId) ?? ISLANDS[0],
    [activeIslandId]
  );

  // Re-evaluate automatic time-of-day every 60 seconds when timeOfDayMode === 'auto'
  const [autoTod, setAutoTod] = useState<TimeOfDay>(() => resolveTimeOfDay('auto'));
  useEffect(() => {
    if (timeOfDayMode !== 'auto') return;
    setAutoTod(resolveTimeOfDay('auto'));
    const timer = window.setInterval(() => {
      setAutoTod(resolveTimeOfDay('auto'));
    }, 60_000);
    return () => window.clearInterval(timer);
  }, [timeOfDayMode]);

  const tod: TimeOfDay =
    timeOfDayMode === 'auto' ? autoTod : resolveTimeOfDay(timeOfDayMode);

  const isCottage = sceneLocation === 'cottage';
  const isMystery = sceneLocation === 'mystery';

  const activePalette = useMemo<IslandPalette>(
    () => (isMystery ? MYSTERY_BIOMES[worldState.mysteryIsland.biome].palette : island.palette),
    [isMystery, island.palette, worldState.mysteryIsland.biome]
  );

  const sky = useMemo(
    () => getSkyColors(activePalette, tod, worldState.weather),
    [activePalette, tod, worldState.weather]
  );

  const localRole = syncMode === 'supabase' ? userRole : localPersonaRole;
  const peerRole = localRole === 'partner' ? 'player' : 'partner';

  const localSpecies = localRole === 'partner' ? 'bear' : 'cloud-pup';
  const peerSpecies = peerRole === 'partner' ? 'bear' : 'cloud-pup';
  const localEquipped = localRole === 'partner' ? partnerEquippedOutfit : equippedOutfit;
  const peerEquipped = peerRole === 'partner' ? partnerEquippedOutfit : equippedOutfit;
  const peerNameTag = peerRole === 'partner' ? partnerName : 'Cloud-Pup';

  const showPeerOnIsland =
    sceneLocation === 'island' && peerPresence.online && peerPresence.sceneLocation === 'island';
  const showPeerInCottage =
    isCottage && peerPresence.online && peerPresence.sceneLocation === 'cottage';
  const showPeerOnMystery =
    isMystery && peerPresence.online && peerPresence.sceneLocation === 'mystery';

  return (
    <div
      className="canvas-touch-lock fixed inset-0 h-[100dvh] w-full"
      style={{
        backgroundColor: isCottage ? '#FFF1F5' : sky.skyTop,
        background: isCottage
          ? 'linear-gradient(180deg, #FFF7FA 0%, #FFF1F5 58%, #FDE8EF 100%)'
          : `linear-gradient(180deg, ${sky.skyTop} 0%, ${sky.skyBottom} 68%)`,
      }}
    >
      <Canvas
        id="cloudberry-canvas"
        dpr={[1, 2]}
        camera={{ position: [0.35, 6.7, 11.6], fov: 40, near: 0.1, far: 120 }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: true,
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
            <AvatarRig
              key={`cottage-local-${localRole}`}
              species={localSpecies}
              controlMode="local"
              equippedOverride={localEquipped}
              emote={localEmote}
              emoteNonce={localEmoteNonce}
              sitSpot={localSitSpot}
              coupleInteraction={localCoupleInteraction}
              coupleNonce={localCoupleNonce}
              overlayRef={localOverlayRef}
            />
            {showPeerInCottage && (
              <AvatarRig
                key={`cottage-peer-${peerRole}`}
                species={peerSpecies}
                controlMode={peerPresence.online ? 'remote' : 'static-buddy'}
                remoteTarget={peerPresence.position}
                buddyPosition={[0.95, 0, 1.05]}
                equippedOverride={peerEquipped}
                emote={peerPresence.emote}
                emoteNonce={peerPresence.emoteNonce}
                sitSpot={peerPresence.sitSpot}
                coupleInteraction={peerPresence.coupleInteraction}
                coupleNonce={peerPresence.coupleNonce}
                overlayRef={peerOverlayRef}
              />
            )}

            <CottageOrbitControls decorateMode={decorateMode} />
          </>
        ) : isMystery ? (
          <>
            <fog attach="fog" args={[sky.fog, 24, 66]} />

            {/* Dynamic real-time sky & weather lighting for Mystery Islands */}
            <hemisphereLight args={[sky.hemiSky, sky.hemiGround, sky.hemiIntensity]} />
            <directionalLight
              position={[6, 10, 7]}
              intensity={sky.sunIntensity}
              color={sky.sunColor}
            />
            <directionalLight
              position={[-6, 5, -6]}
              intensity={tod === 'night' ? 0.34 : 0.48}
              color={tod === 'night' ? '#8FA8E8' : '#D4ECFF'}
            />

            <SkyWeather palette={activePalette} tod={tod} weather={worldState.weather} />
            <MysteryIslandScene />
            <AvatarRig
              key={`mystery-local-${localRole}-${worldState.mysteryIsland.seed}`}
              species={localSpecies}
              controlMode="local"
              equippedOverride={localEquipped}
              emote={localEmote}
              emoteNonce={localEmoteNonce}
              sitSpot={localSitSpot}
              coupleInteraction={localCoupleInteraction}
              coupleNonce={localCoupleNonce}
              overlayRef={localOverlayRef}
            />
            {showPeerOnMystery && (
              <AvatarRig
                key={`mystery-peer-${peerRole}`}
                species={peerSpecies}
                controlMode="remote"
                remoteTarget={peerPresence.position}
                buddyPosition={[0.95, 0, 1.85]}
                equippedOverride={peerEquipped}
                emote={peerPresence.emote}
                emoteNonce={peerPresence.emoteNonce}
                sitSpot={peerPresence.sitSpot}
                coupleInteraction={peerPresence.coupleInteraction}
                coupleNonce={peerPresence.coupleNonce}
                overlayRef={peerOverlayRef}
              />
            )}

            <MysteryOrbitControls />
          </>
        ) : (
          <>
            <fog attach="fog" args={[sky.fog, 24, 66]} />

            {/* Dynamic real-time sky & weather lighting */}
            <hemisphereLight args={[sky.hemiSky, sky.hemiGround, sky.hemiIntensity]} />
            <directionalLight
              position={[6, 10, 7]}
              intensity={sky.sunIntensity}
              color={sky.sunColor}
            />
            <directionalLight
              position={[-6, 5, -6]}
              intensity={tod === 'night' ? 0.34 : 0.48}
              color={tod === 'night' ? '#8FA8E8' : '#D4ECFF'}
            />

            <SkyWeather palette={activePalette} tod={tod} weather={worldState.weather} />
            <IslandWorld />
            <AvatarRig
              key={`island-local-${localRole}`}
              species={localSpecies}
              controlMode="local"
              equippedOverride={localEquipped}
              emote={localEmote}
              emoteNonce={localEmoteNonce}
              sitSpot={localSitSpot}
              coupleInteraction={localCoupleInteraction}
              coupleNonce={localCoupleNonce}
              overlayRef={localOverlayRef}
            />
            {showPeerOnIsland && (
              <AvatarRig
                key={`island-peer-${peerRole}`}
                species={peerSpecies}
                controlMode={peerPresence.online ? 'remote' : 'static-buddy'}
                remoteTarget={peerPresence.position}
                buddyPosition={[0.95, 0, -0.55]}
                equippedOverride={peerEquipped}
                emote={peerPresence.emote}
                emoteNonce={peerPresence.emoteNonce}
                sitSpot={peerPresence.sitSpot}
                coupleInteraction={peerPresence.coupleInteraction}
                coupleNonce={peerPresence.coupleNonce}
                overlayRef={peerOverlayRef}
              />
            )}

            <IslandOrbitControls />
          </>
        )}
      </Canvas>

      {/* Lightweight 3D-projected DOM overlay for floating speech bubbles & peer name tag */}
      <div
        aria-live="polite"
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden select-none"
      >
        <AvatarBubbleOverlay
          anchorRef={localOverlayRef}
          speechBubble={speechBubbles[localRole]}
        />
        {(showPeerOnIsland || showPeerInCottage || showPeerOnMystery) && (
          <AvatarBubbleOverlay
            anchorRef={peerOverlayRef}
            speechBubble={speechBubbles[peerRole]}
            nameTag={peerNameTag}
            isOnline={peerPresence.online}
          />
        )}
      </div>
    </div>
  );
}
