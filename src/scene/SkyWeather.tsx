import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { IslandPalette, TimeOfDay, TimeOfDayMode, WeatherMode } from '../types/game';

export interface SkyColors {
  skyTop: string;
  skyBottom: string;
  fog: string;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  sunColor: string;
  sunIntensity: number;
}

/**
 * Resolves a TimeOfDayMode ('auto' | 'dawn' | 'day' | 'sunset' | 'night')
 * into a concrete TimeOfDay bucket using local clock hours:
 * 5–8 dawn, 8–17 day, 17–20 sunset, 20–5 night.
 */
export function resolveTimeOfDay(mode: TimeOfDayMode): TimeOfDay {
  if (mode !== 'auto') return mode;
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 20) return 'sunset';
  return 'night';
}

/**
 * Computes cozy pastel sky backdrop, fog, and lighting colors for any
 * island palette, time-of-day, and weather combination.
 */
export function getSkyColors(
  palette: IslandPalette,
  tod: TimeOfDay,
  weather: WeatherMode
): SkyColors {
  const isRain = weather === 'rain';

  switch (tod) {
    case 'dawn':
      return isRain
        ? {
            skyTop: '#A8A8D6',
            skyBottom: '#DEC8D8',
            fog: '#D6C6D6',
            hemiSky: '#E6DCF2',
            hemiGround: '#BAC0CC',
            hemiIntensity: 0.96,
            sunColor: '#EEDCE8',
            sunIntensity: 0.72,
          }
        : {
            skyTop: '#C8B8F6',
            skyBottom: '#FFD7C8',
            fog: '#FDE0D8',
            hemiSky: '#FFEBF4',
            hemiGround: '#D9D8C5',
            hemiIntensity: 1.2,
            sunColor: '#FFD7B2',
            sunIntensity: 1.06,
          };

    case 'sunset':
      return isRain
        ? {
            skyTop: '#807CB4',
            skyBottom: '#CBA8BA',
            fog: '#BDA4B6',
            hemiSky: '#D7C8E0',
            hemiGround: '#A3A8B6',
            hemiIntensity: 0.9,
            sunColor: '#E4C8D0',
            sunIntensity: 0.68,
          }
        : {
            skyTop: '#9A8AE2',
            skyBottom: '#FFB39B',
            fog: '#F9C5BA',
            hemiSky: '#FFD6DC',
            hemiGround: '#C8B8BD',
            hemiIntensity: 1.14,
            sunColor: '#FFB885',
            sunIntensity: 1.08,
          };

    case 'night':
      return isRain
        ? {
            skyTop: '#262E56',
            skyBottom: '#4A527C',
            fog: '#3D466C',
            hemiSky: '#98B0E2',
            hemiGround: '#546278',
            hemiIntensity: 0.76,
            sunColor: '#C2D6F6',
            sunIntensity: 0.56,
          }
        : {
            skyTop: '#2F366C',
            skyBottom: '#5F5896',
            fog: '#4B4B84',
            hemiSky: '#AABAFD',
            hemiGround: '#63708C',
            hemiIntensity: 0.86,
            sunColor: '#D8E6FF',
            sunIntensity: 0.68,
          };

    case 'day':
    default:
      return isRain
        ? {
            skyTop: '#A4BCD9',
            skyBottom: '#D6E2F0',
            fog: '#CDDCEB',
            hemiSky: '#E0EBFA',
            hemiGround: '#B8D2CA',
            hemiIntensity: 1.04,
            sunColor: '#EAF2FF',
            sunIntensity: 0.74,
          }
        : {
            skyTop: palette.skyTop,
            skyBottom: palette.skyBottom,
            fog: palette.fog,
            hemiSky: '#FFF8FC',
            hemiGround: '#C8E9D1',
            hemiIntensity: 1.3,
            sunColor: '#FFF3E4',
            sunIntensity: 1.15,
          };
  }
}

interface StarSpec {
  x: number;
  y: number;
  z: number;
  size: number;
  phase: number;
  speed: number;
  color: string;
}

interface OutdoorRainSpec {
  x: number;
  z: number;
  yOffset: number;
  speed: number;
  length: number;
}

interface IndoorRainSpec {
  x: number;
  yTop: number;
  yBottom: number;
  yOffset: number;
  speed: number;
  length: number;
}

interface PetalSpec {
  baseX: number;
  baseZ: number;
  yOffset: number;
  speed: number;
  swayAmp: number;
  swayFreq: number;
  phase: number;
  colorIdx: 0 | 1 | 2;
}

const STAR_COLORS = ['#FFF8D6', '#FFE4F2', '#D8EEFF', '#E8D8FF'];

const NIGHT_STARS: StarSpec[] = Array.from({ length: 24 }, (_, i) => {
  // Spread across high sky dome, favoring the visible camera hemisphere (-Z and wide sides)
  const golden = i * 2.39996;
  const arcAngle = -Math.PI * 0.92 + (i / 23) * Math.PI * 1.84;
  const radius = 11.5 + (i % 4) * 2.1;
  const x = Math.sin(arcAngle) * radius;
  const z = -Math.abs(Math.cos(arcAngle)) * radius * 0.85 - 2.5 + ((i % 3) - 1) * 1.6;
  const y = 6.2 + ((i * 1.73) % 5.6);
  return {
    x,
    y,
    z,
    size: 0.085 + (i % 3) * 0.032,
    phase: golden,
    speed: 1.7 + (i % 4) * 0.45,
    color: STAR_COLORS[i % STAR_COLORS.length],
  };
});

const OUTDOOR_RAINDROPS: OutdoorRainSpec[] = Array.from({ length: 28 }, (_, i) => {
  const gx = ((i * 3.71) % 18) - 9;
  const gz = ((i * 5.13) % 13) - 5.5;
  return {
    x: gx,
    z: gz,
    yOffset: (i * 0.37) % 1,
    speed: 5.4 + (i % 5) * 0.55,
    length: 0.36 + (i % 3) * 0.09,
  };
});

// Positioned right outside the arched Cottage Bay Window glass (world x ~ 0.14, y ~ 1.24..2.58, z ~ -2.466)
const INDOOR_WINDOW_RAIN: IndoorRainSpec[] = Array.from({ length: 10 }, (_, i) => {
  const frac = (i + 0.5) / 10;
  const localX = -0.58 + frac * 1.16;
  const archSpan = Math.sqrt(Math.max(0.04, 0.68 * 0.68 - localX * localX));
  const yTop = 1.86 + archSpan - 0.08;
  const yBottom = 1.28;
  return {
    x: 0.14 + localX,
    yTop,
    yBottom,
    yOffset: (i * 0.31) % 1,
    speed: 1.55 + (i % 3) * 0.25,
    length: 0.14 + (i % 2) * 0.04,
  };
});

const FLOATING_PETALS: PetalSpec[] = Array.from({ length: 14 }, (_, i) => ({
  baseX: ((i * 4.23) % 13) - 6.5,
  baseZ: ((i * 3.47) % 10) - 4.5,
  yOffset: (i * 0.29) % 1,
  speed: 0.45 + (i % 4) * 0.12,
  swayAmp: 0.55 + (i % 3) * 0.22,
  swayFreq: 0.9 + (i % 3) * 0.3,
  phase: i * 1.17,
  colorIdx: (i % 3) as 0 | 1 | 2,
}));

export function SkyWeather({
  palette,
  tod,
  weather,
  indoors = false,
}: {
  palette: IslandPalette;
  tod: TimeOfDay;
  weather: WeatherMode;
  indoors?: boolean;
}) {
  const starsRef = useRef<THREE.Group>(null);
  const outdoorRainRef = useRef<THREE.Group>(null);
  const indoorRainRef = useRef<THREE.Group>(null);
  const petalsRef = useRef<THREE.Group>(null);

  const showStars = !indoors && tod === 'night';
  const showOutdoorRain = !indoors && weather === 'rain';
  const showIndoorRain = indoors && weather === 'rain';
  const showPetals = !indoors && weather === 'petals';

  const rainColor = useMemo(
    () => (tod === 'night' ? '#C4DEFF' : '#E0F2FF'),
    [tod]
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    if (showStars && starsRef.current) {
      const children = starsRef.current.children;
      for (let i = 0; i < children.length; i++) {
        const star = NIGHT_STARS[i];
        if (!star) continue;
        const twinkle = 0.65 + 0.5 * Math.sin(t * star.speed + star.phase);
        children[i].scale.setScalar(twinkle);
        children[i].rotation.y = t * 0.6 + star.phase;
      }
    }

    if (showOutdoorRain && outdoorRainRef.current) {
      const children = outdoorRainRef.current.children;
      const topY = 8.4;
      const bottomY = -0.35;
      const span = topY - bottomY;
      for (let i = 0; i < children.length; i++) {
        const drop = OUTDOOR_RAINDROPS[i];
        if (!drop) continue;
        const prog = (drop.yOffset + (t * drop.speed) / span) % 1;
        const y = topY - prog * span;
        const drift = prog * 0.65;
        children[i].position.set(drop.x + drift, y, drop.z);
      }
    }

    if (showIndoorRain && indoorRainRef.current) {
      const children = indoorRainRef.current.children;
      for (let i = 0; i < children.length; i++) {
        const drop = INDOOR_WINDOW_RAIN[i];
        if (!drop) continue;
        const span = Math.max(0.25, drop.yTop - drop.yBottom);
        const prog = (drop.yOffset + (t * drop.speed) / span) % 1;
        const y = drop.yTop - prog * span;
        children[i].position.set(drop.x + prog * 0.08, y, -2.466);
      }
    }

    if (showPetals && petalsRef.current) {
      const children = petalsRef.current.children;
      const topY = 5.4;
      const bottomY = 0.25;
      const span = topY - bottomY;
      for (let i = 0; i < children.length; i++) {
        const p = FLOATING_PETALS[i];
        if (!p) continue;
        const prog = (p.yOffset + (t * p.speed) / span) % 1;
        const y = topY - prog * span;
        const x = p.baseX + Math.sin(t * p.swayFreq + p.phase) * p.swayAmp;
        const z = p.baseZ + Math.cos(t * p.swayFreq * 0.8 + p.phase) * (p.swayAmp * 0.65);
        children[i].position.set(x, y, z);
        children[i].rotation.set(
          t * 0.9 + p.phase,
          t * 1.1 + p.phase,
          Math.sin(t * 1.4 + p.phase) * 0.6
        );
      }
    }
  });

  return (
    <group>
      {/* Twinkling Pastel Night Stars High in Sky Dome */}
      {showStars && (
        <group ref={starsRef}>
          {NIGHT_STARS.map((star, idx) => (
            <mesh key={idx} position={[star.x, star.y, star.z]}>
              <octahedronGeometry args={[star.size, 0]} />
              <meshBasicMaterial color={star.color} transparent opacity={0.92} />
            </mesh>
          ))}
        </group>
      )}

      {/* Lightweight Falling Outdoor Pastel Rain Streaks */}
      {showOutdoorRain && (
        <group ref={outdoorRainRef}>
          {OUTDOOR_RAINDROPS.map((drop, idx) => (
            <mesh key={idx} position={[drop.x, 4, drop.z]} rotation={[0, 0, 0.08]}>
              <boxGeometry args={[0.022, drop.length, 0.022]} />
              <meshBasicMaterial
                color={rainColor}
                transparent
                opacity={0.55}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Soft Rain Streaks Visible Outside Cottage Bay Window */}
      {showIndoorRain && (
        <group ref={indoorRainRef}>
          {INDOOR_WINDOW_RAIN.map((drop, idx) => (
            <mesh key={idx} position={[drop.x, drop.yTop, -2.466]} rotation={[0, 0, 0.1]}>
              <boxGeometry args={[0.013, drop.length, 0.008]} />
              <meshBasicMaterial
                color="#E6F4FF"
                transparent
                opacity={0.65}
                depthWrite={false}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* Gentle Drifting Pastel Petals when Weather is 'petals' */}
      {showPetals && (
        <group ref={petalsRef}>
          {FLOATING_PETALS.map((p, idx) => (
            <mesh key={idx} position={[p.baseX, 3.2, p.baseZ]} scale={[1.2, 0.25, 0.85]}>
              <sphereGeometry args={[0.055, 6, 6]} />
              <meshBasicMaterial
                color={palette.flowerColors[p.colorIdx]}
                transparent
                opacity={0.88}
              />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
