import type { IslandPalette, MysteryBiomeId } from '../types/game';

export interface MysteryBiomePalette extends IslandPalette {
  rock: string;
}

export interface MysteryBiomeConfig {
  id: MysteryBiomeId;
  name: string;
  emoji: string;
  subtitle: string;
  palette: MysteryBiomePalette;
}

export const MYSTERY_BIOME_IDS: readonly MysteryBiomeId[] = [
  'berry-atoll',
  'starlight-reef',
  'bamboo-mist',
  'honey-pine',
  'shell-sandbar',
] as const;

export const MYSTERY_BIOMES: Record<MysteryBiomeId, MysteryBiomeConfig> = {
  'berry-atoll': {
    id: 'berry-atoll',
    name: 'Berry Blossom Atoll',
    emoji: '🍓',
    subtitle: 'Rosy sakura groves, berry-kissed shores & a sparkling tidal lagoon',
    palette: {
      skyTop: '#CFE8FF',
      skyBottom: '#FFEAF3',
      fog: '#FCEFF5',
      water: '#8BD7F6',
      waterFoam: '#EFFBFF',
      sand: '#FDEBD6',
      grass: '#AFE4BC',
      hill: '#98D9AA',
      treeA: '#F9B2D0',
      treeB: '#D8B9F8',
      treeC: '#FFC8DF',
      trunk: '#BA8B74',
      rock: '#D8CDD6',
      roof: '#D96B96',
      roofTrim: '#FFF5F7',
      wall: '#FFF8EE',
      door: '#A6D6F7',
      cobble: '#EADEE0',
      flowerColors: ['#FF8EB8', '#FFE17D', '#C9A8FF'],
    },
  },
  'starlight-reef': {
    id: 'starlight-reef',
    name: 'Starlight Coral Reef',
    emoji: '🪸',
    subtitle: 'Dreamy lavender tides, mint sea-grass & pearlescent reef pools',
    palette: {
      skyTop: '#B9C0FA',
      skyBottom: '#F5E0FF',
      fog: '#EDE3FB',
      water: '#6ACDE2',
      waterFoam: '#E6FDFF',
      sand: '#F2E7FA',
      grass: '#9CD9CE',
      hill: '#87C8C4',
      treeA: '#CBB1FA',
      treeB: '#95E3EF',
      treeC: '#F7BCE4',
      trunk: '#8F7DA8',
      rock: '#CFC5DF',
      roof: '#7C70D8',
      roofTrim: '#FFF4CC',
      wall: '#FBF7FF',
      door: '#85D8E8',
      cobble: '#DFD7F0',
      flowerColors: ['#FFE694', '#AEE8FF', '#F8A9DF'],
    },
  },
  'bamboo-mist': {
    id: 'bamboo-mist',
    name: 'Matcha Bamboo Mist',
    emoji: '🎋',
    subtitle: 'Soft jade pine slopes, misty clover hills & serene matcha waters',
    palette: {
      skyTop: '#D1EFE0',
      skyBottom: '#FFF8EA',
      fog: '#F2F7EB',
      water: '#8ED8C4',
      waterFoam: '#F4FFF9',
      sand: '#F7EBD0',
      grass: '#B3DB9A',
      hill: '#97C780',
      treeA: '#8ED19E',
      treeB: '#B8E3A0',
      treeC: '#FFD0DF',
      trunk: '#9A8465',
      rock: '#CDD4C8',
      roof: '#7AA669',
      roofTrim: '#FFFBF0',
      wall: '#FFFBF2',
      door: '#F29AB8',
      cobble: '#E6DEC8',
      flowerColors: ['#FFB9CE', '#FFF09E', '#FFFFFF'],
    },
  },
  'honey-pine': {
    id: 'honey-pine',
    name: 'Honey Pine Grove',
    emoji: '🍯',
    subtitle: 'Buttercream beaches, sunlit apricot pines & golden wildflower meadows',
    palette: {
      skyTop: '#CBE6FF',
      skyBottom: '#FFF1D6',
      fog: '#FDF4E3',
      water: '#86D1EC',
      waterFoam: '#FFFDF5',
      sand: '#FCE7BF',
      grass: '#C4E29C',
      hill: '#ACD184',
      treeA: '#FFD08A',
      treeB: '#A8DC9E',
      treeC: '#FFB49A',
      trunk: '#B4825F',
      rock: '#DDD2C2',
      roof: '#E59A58',
      roofTrim: '#FFF9EC',
      wall: '#FFFBF0',
      door: '#92D3C8',
      cobble: '#ECE0CA',
      flowerColors: ['#FFBA7A', '#FFF08A', '#FFA8BE'],
    },
  },
  'shell-sandbar': {
    id: 'shell-sandbar',
    name: 'Pearl Shell Sandbar',
    emoji: '🐚',
    subtitle: 'Blush-ivory coves strewn with pastel shells & crystal seafoam',
    palette: {
      skyTop: '#C5EAFF',
      skyBottom: '#FFF0F5',
      fog: '#F7F2FA',
      water: '#7ED5F5',
      waterFoam: '#F2FDFF',
      sand: '#FDF0E4',
      grass: '#B4E6CC',
      hill: '#9CD8BE',
      treeA: '#FFBDD0',
      treeB: '#A5E5DB',
      treeC: '#FFE2AE',
      trunk: '#BF977E',
      rock: '#E0D6D4',
      roof: '#E287A8',
      roofTrim: '#FFF8F4',
      wall: '#FFFBF7',
      door: '#8CD7EB',
      cobble: '#EEE5DF',
      flowerColors: ['#FFA6C2', '#9CE6DC', '#FFE59A'],
    },
  },
};

interface BiomeForageMeta {
  emoji: string;
  name: string;
}

const BIOME_FORAGE_TABLE: Record<MysteryBiomeId, [BiomeForageMeta, BiomeForageMeta, BiomeForageMeta]> = {
  'berry-atoll': [
    { emoji: '🍓', name: 'Starberry Cluster' },
    { emoji: '🌸', name: 'Dewdrop Sakura' },
    { emoji: '🍄', name: 'Rosy Cloud Mushroom' },
  ],
  'starlight-reef': [
    { emoji: '🪸', name: 'Glowing Coral Sprig' },
    { emoji: '🫧', name: 'Moonlit Sea Pearl' },
    { emoji: '✨', name: 'Sea-Glass Star' },
  ],
  'bamboo-mist': [
    { emoji: '🎋', name: 'Jade Bamboo Shoot' },
    { emoji: '🍵', name: 'Wild Matcha Leaf' },
    { emoji: '🍀', name: 'Mist Four-Leaf Clover' },
  ],
  'honey-pine': [
    { emoji: '🍯', name: 'Wildflower Honeycomb' },
    { emoji: '🌼', name: 'Golden Buttercup' },
    { emoji: '🌰', name: 'Amber Pine Cone' },
  ],
  'shell-sandbar': [
    { emoji: '🐚', name: 'Iridescent Conch' },
    { emoji: '⭐', name: 'Pastel Starfish Charm' },
    { emoji: '🪷', name: 'Seafoam Lotus' },
  ],
};

export interface MysteryLobe {
  x: number;
  z: number;
  r: number;
}

export interface MysteryHill {
  x: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

export interface MysteryPond {
  x: number;
  z: number;
  r: number;
}

export interface MysteryTree {
  x: number;
  y: number;
  z: number;
  scale: number;
  colorIdx: 0 | 1 | 2;
  kind: 'puffy' | 'pine';
}

export interface MysteryFlower {
  x: number;
  y: number;
  z: number;
  scale: number;
  colorIdx: 0 | 1 | 2;
}

export interface MysteryProp {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
}

export interface MysteryForageSpot {
  idx: number;
  x: number;
  y: number;
  z: number;
  emoji: string;
  name: string;
}

export interface MysteryIslandLayout {
  seed: number;
  biome: MysteryBiomeId;
  biomeConfig: MysteryBiomeConfig;
  lobes: MysteryLobe[];
  hills: MysteryHill[];
  pond: MysteryPond;
  trees: MysteryTree[];
  flowers: MysteryFlower[];
  rocks: MysteryProp[];
  shells: MysteryProp[];
  forageSpots: MysteryForageSpot[];
  chestPos: [number, number, number];
  pierPos: [number, number, number];
  spawnPos: [number, number, number];
}

/**
 * Pure deterministic 32-bit PRNG (mulberry32).
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickNextMysteryBiome(seed: number, avoid?: MysteryBiomeId): MysteryBiomeId {
  const candidates = avoid
    ? MYSTERY_BIOME_IDS.filter((id) => id !== avoid)
    : [...MYSTERY_BIOME_IDS];
  const rand = mulberry32((seed ^ 0x9e3779b9) >>> 0);
  const idx = Math.floor(rand() * candidates.length);
  return candidates[idx] ?? 'berry-atoll';
}

function dist2D(ax: number, az: number, bx: number, bz: number): number {
  return Math.hypot(ax - bx, az - bz);
}

function isInsideAnyLobe(lobes: MysteryLobe[], x: number, z: number, margin: number): boolean {
  for (const lobe of lobes) {
    if (dist2D(x, z, lobe.x, lobe.z) <= Math.max(0.2, lobe.r - margin)) {
      return true;
    }
  }
  return false;
}

function getHillSurfaceY(hills: MysteryHill[], x: number, z: number): number {
  let y = 0.01;
  for (const h of hills) {
    const dx = (x - h.x) / h.rx;
    const dz = (z - h.z) / h.rz;
    const u = dx * dx + dz * dz;
    if (u < 1) {
      const hy = h.ry * Math.sqrt(1 - u);
      if (hy > y) y = hy;
    }
  }
  return y;
}

export function getMysterySurfaceY(layout: MysteryIslandLayout, x: number, z: number): number {
  return getHillSurfaceY(layout.hills, x, z);
}

export function clampToMysteryIsland(
  layout: MysteryIslandLayout,
  x: number,
  z: number
): [number, number] {
  let cx = Number.isFinite(x) ? x : layout.spawnPos[0];
  let cz = Number.isFinite(z) ? z : layout.spawnPos[2];

  // Push gently outside the central tidepool/lagoon if tapped inside it
  const pondClearR = layout.pond.r + 0.24;
  const pd = dist2D(cx, cz, layout.pond.x, layout.pond.z);
  if (pd < pondClearR) {
    if (pd < 0.001) {
      cx = layout.pond.x;
      cz = layout.pond.z + pondClearR;
    } else {
      const scale = pondClearR / pd;
      cx = layout.pond.x + (cx - layout.pond.x) * scale;
      cz = layout.pond.z + (cz - layout.pond.z) * scale;
    }
  }

  // Already inside any walkable grass lobe
  const margin = 0.35;
  if (isInsideAnyLobe(layout.lobes, cx, cz, margin)) {
    return [cx, cz];
  }

  // Project onto the nearest lobe boundary
  let bestX = layout.spawnPos[0];
  let bestZ = layout.spawnPos[2];
  let bestOverflow = Infinity;

  for (const lobe of layout.lobes) {
    const walkableR = Math.max(0.45, lobe.r - margin);
    const d = dist2D(cx, cz, lobe.x, lobe.z);
    const overflow = d - walkableR;
    if (overflow < bestOverflow) {
      bestOverflow = overflow;
      if (d < 0.001) {
        bestX = lobe.x;
        bestZ = lobe.z;
      } else {
        bestX = lobe.x + ((cx - lobe.x) / d) * walkableR;
        bestZ = lobe.z + ((cz - lobe.z) / d) * walkableR;
      }
    }
  }

  return [bestX, bestZ];
}

export function generateMysteryIsland(
  seed: number,
  biome: MysteryBiomeId
): MysteryIslandLayout {
  const safeSeed = Number.isFinite(seed) ? Math.max(1, Math.round(Math.abs(seed))) : 4219;
  const biomeConfig = MYSTERY_BIOMES[biome] ?? MYSTERY_BIOMES['berry-atoll'];
  const rand = mulberry32(safeSeed);

  const range = (min: number, max: number) => min + rand() * (max - min);

  // 1. 3-4 overlapping circular lobes centered around (0,0), max extent <= 6.5
  const lobes: MysteryLobe[] = [
    // Central main meadow lobe
    {
      x: range(-0.25, 0.25),
      z: range(-0.1, 0.35),
      r: range(3.55, 3.95),
    },
    // South-southeast arrival lobe meeting the pier cleanly
    {
      x: range(1.05, 1.55),
      z: range(2.05, 2.45),
      r: range(2.35, 2.65),
    },
    // West / Northwest outer lobe
    (() => {
      const angle = range(Math.PI * 0.92, Math.PI * 1.28);
      const dist = range(2.65, 3.15);
      const r = range(2.4, 2.85);
      return {
        x: Math.cos(angle) * dist,
        z: Math.sin(angle) * dist,
        r: Math.min(r, 6.4 - dist),
      };
    })(),
  ];

  // 70% chance of a 4th North/Northeast outer lobe (3-4 lobes total)
  if (rand() > 0.3) {
    const angle = range(Math.PI * 1.52, Math.PI * 1.9);
    const dist = range(2.6, 3.15);
    const r = range(2.3, 2.75);
    lobes.push({
      x: Math.cos(angle) * dist,
      z: Math.sin(angle) * dist,
      r: Math.min(r, 6.4 - dist),
    });
  }

  // 2. Arrival pier & safe open grass spawn point
  const pierPos: [number, number, number] = [
    Number(range(1.68, 1.95).toFixed(2)),
    -0.12,
    Number(range(4.82, 5.05).toFixed(2)),
  ];
  const spawnX = Number(range(0.25, 0.58).toFixed(2));
  const spawnZ = Number(range(2.05, 2.38).toFixed(2));

  // 3. Scenic central/north-offset tidepool pond (always clear of spawn & pier)
  let pond: MysteryPond = {
    x: Number(range(-0.95, 0.95).toFixed(2)),
    z: Number(range(-1.35, -0.35).toFixed(2)),
    r: Number(range(0.95, 1.28).toFixed(2)),
  };
  if (dist2D(pond.x, pond.z, spawnX, spawnZ) < pond.r + 1.45) {
    pond = { ...pond, z: -1.15 };
  }

  // 4. Hidden treasure chest on an outer lobe (lobe 2 or lobe 3)
  const chestLobe = lobes[lobes.length - 1];
  const chestAngle = Math.atan2(chestLobe.z, chestLobe.x) + range(-0.4, 0.4);
  const chestDistFromLobe = chestLobe.r * range(0.32, 0.56);
  const chestX = chestLobe.x + Math.cos(chestAngle) * chestDistFromLobe;
  const chestZ = chestLobe.z + Math.sin(chestAngle) * chestDistFromLobe;

  // 5. 3-4 rounded pastel hills near back/sides (clear of spawn, pond, pier, chest)
  const targetHills = rand() > 0.45 ? 4 : 3;
  const hills: MysteryHill[] = [];
  for (let attempt = 0; attempt < 180 && hills.length < targetHills; attempt++) {
    const lobe = lobes[Math.floor(rand() * lobes.length)];
    const a = range(0, Math.PI * 2);
    const d = range(0.2, lobe.r * 0.68);
    const hx = lobe.x + Math.cos(a) * d;
    const hz = lobe.z + Math.sin(a) * d;
    const relaxed = attempt > 100;
    const rx = relaxed ? range(0.88, 1.18) : range(1.0, 1.48);
    const rz = relaxed ? range(0.85, 1.15) : range(0.95, 1.38);
    const ry = range(0.42, 0.76);

    // Prefer back & side rim hills so front arrival stays open and airy
    if (hz > (relaxed ? 2.25 : 1.75)) continue;
    if (!isInsideAnyLobe(lobes, hx, hz, Math.max(rx, rz) * 0.42)) continue;
    if (dist2D(hx, hz, spawnX, spawnZ) < Math.max(rx, rz) + (relaxed ? 0.95 : 1.3)) continue;
    if (dist2D(hx, hz, pierPos[0], pierPos[2]) < Math.max(rx, rz) + 1.65) continue;
    if (dist2D(hx, hz, pond.x, pond.z) < pond.r + Math.max(rx, rz) + (relaxed ? 0.15 : 0.3)) {
      continue;
    }
    if (dist2D(hx, hz, chestX, chestZ) < Math.max(rx, rz) + (relaxed ? 0.45 : 0.75)) continue;
    if (
      hills.some(
        (o) => dist2D(hx, hz, o.x, o.z) < (Math.max(rx, rz) + Math.max(o.rx, o.rz)) * 0.68
      )
    ) {
      continue;
    }

    hills.push({
      x: Number(hx.toFixed(2)),
      z: Number(hz.toFixed(2)),
      rx: Number(rx.toFixed(2)),
      ry: Number(ry.toFixed(2)),
      rz: Number(rz.toFixed(2)),
    });
  }

  // Deterministic ring fallback guarantees at least 3 hills on any seed
  for (let i = 0; i < 16 && hills.length < 3; i++) {
    const lobe = lobes[i % lobes.length];
    const angle = (i * 2.39996323) % (Math.PI * 2);
    const rad = lobe.r * 0.48;
    const fx = lobe.x + Math.cos(angle) * rad;
    const fz = lobe.z + Math.sin(angle) * rad;
    if (
      isInsideAnyLobe(lobes, fx, fz, 0.5) &&
      dist2D(fx, fz, pond.x, pond.z) > pond.r + 0.85 &&
      dist2D(fx, fz, spawnX, spawnZ) > 1.35 &&
      dist2D(fx, fz, chestX, chestZ) > 0.9 &&
      !hills.some((o) => dist2D(fx, fz, o.x, o.z) < 1.35)
    ) {
      hills.push({
        x: Number(fx.toFixed(2)),
        z: Number(fz.toFixed(2)),
        rx: 0.95,
        ry: 0.52,
        rz: 0.9,
      });
    }
  }

  const spawnPos: [number, number, number] = [
    spawnX,
    Number(getHillSurfaceY(hills, spawnX, spawnZ).toFixed(3)),
    spawnZ,
  ];
  const chestPos: [number, number, number] = [
    Number(chestX.toFixed(2)),
    Number(getHillSurfaceY(hills, chestX, chestZ).toFixed(3)),
    Number(chestZ.toFixed(2)),
  ];

  // Helper to sample a random point inside a random lobe
  const sampleInLobes = (margin: number): [number, number] => {
    const lobe = lobes[Math.floor(rand() * lobes.length)];
    const a = rand() * Math.PI * 2;
    const rad = Math.sqrt(rand()) * Math.max(0.3, lobe.r - margin);
    return [lobe.x + Math.cos(a) * rad, lobe.z + Math.sin(a) * rad];
  };

  // 6. 3 rare mystery forageables
  const biomeForages = BIOME_FORAGE_TABLE[biome] ?? BIOME_FORAGE_TABLE['berry-atoll'];
  const forageSpots: MysteryForageSpot[] = [];
  for (let i = 0; i < 3; i++) {
    let placed: [number, number] | null = null;
    for (let attempt = 0; attempt < 90; attempt++) {
      const [fx, fz] = sampleInLobes(0.75);
      if (dist2D(fx, fz, spawnPos[0], spawnPos[2]) < 1.5) continue;
      if (dist2D(fx, fz, pierPos[0], pierPos[2]) < 1.8) continue;
      if (dist2D(fx, fz, pond.x, pond.z) < pond.r + 0.65) continue;
      if (dist2D(fx, fz, chestPos[0], chestPos[2]) < 1.25) continue;
      if (forageSpots.some((s) => dist2D(fx, fz, s.x, s.z) < 1.85)) continue;
      placed = [fx, fz];
      break;
    }
    if (!placed) {
      const fallbackLobe = lobes[i % lobes.length];
      placed = [fallbackLobe.x + (i - 1) * 0.65, fallbackLobe.z - 0.5];
    }
    const [fx, fz] = placed;
    const meta = biomeForages[i];
    forageSpots.push({
      idx: i,
      x: Number(fx.toFixed(2)),
      y: Number(getHillSurfaceY(hills, fx, fz).toFixed(3)),
      z: Number(fz.toFixed(2)),
      emoji: meta.emoji,
      name: meta.name,
    });
  }

  // 7. 18-24 trees (clear of spawn, pier, pond, chest, and forage spots)
  const targetTrees = 18 + Math.floor(rand() * 7); // 18..24
  const pineBias = biome === 'bamboo-mist' || biome === 'honey-pine' ? 0.65 : 0.3;
  const trees: MysteryTree[] = [];
  for (let attempt = 0; attempt < 700 && trees.length < targetTrees; attempt++) {
    const relaxed = attempt > 320;
    const [tx, tz] = sampleInLobes(relaxed ? 0.45 : 0.58);
    if (dist2D(tx, tz, spawnPos[0], spawnPos[2]) < 1.45) continue;
    if (dist2D(tx, tz, pierPos[0], pierPos[2]) < 1.95) continue;
    if (dist2D(tx, tz, pond.x, pond.z) < pond.r + 0.72) continue;
    if (dist2D(tx, tz, chestPos[0], chestPos[2]) < 1.15) continue;
    if (forageSpots.some((f) => dist2D(tx, tz, f.x, f.z) < (relaxed ? 0.8 : 0.95))) continue;
    if (trees.some((t) => dist2D(tx, tz, t.x, t.z) < (relaxed ? 0.68 : 0.86))) continue;

    trees.push({
      x: Number(tx.toFixed(2)),
      y: Number(getHillSurfaceY(hills, tx, tz).toFixed(3)),
      z: Number(tz.toFixed(2)),
      scale: Number(range(0.76, 1.18).toFixed(2)),
      colorIdx: Math.floor(rand() * 3) as 0 | 1 | 2,
      kind: rand() < pineBias ? 'pine' : 'puffy',
    });
  }

  // 8. 45-60 flowers scattered across grass lobes
  const targetFlowers = 45 + Math.floor(rand() * 16); // 45..60
  const flowers: MysteryFlower[] = [];
  for (let attempt = 0; attempt < 500 && flowers.length < targetFlowers; attempt++) {
    const [fx, fz] = sampleInLobes(0.42);
    if (dist2D(fx, fz, pond.x, pond.z) < pond.r + 0.25) continue;
    if (dist2D(fx, fz, chestPos[0], chestPos[2]) < 0.65) continue;
    if (flowers.some((f) => dist2D(fx, fz, f.x, f.z) < 0.34)) continue;

    flowers.push({
      x: Number(fx.toFixed(2)),
      y: Number(getHillSurfaceY(hills, fx, fz).toFixed(3)),
      z: Number(fz.toFixed(2)),
      scale: Number(range(0.75, 1.25).toFixed(2)),
      colorIdx: Math.floor(rand() * 3) as 0 | 1 | 2,
    });
  }

  // 9. 12-16 smooth pebbles/rocks
  const targetRocks = 12 + Math.floor(rand() * 5); // 12..16
  const rocks: MysteryProp[] = [];
  for (let attempt = 0; attempt < 260 && rocks.length < targetRocks; attempt++) {
    const [rx, rz] = sampleInLobes(0.32);
    if (dist2D(rx, rz, spawnPos[0], spawnPos[2]) < 1.1) continue;
    if (dist2D(rx, rz, pond.x, pond.z) < pond.r - 0.05) continue;
    if (dist2D(rx, rz, chestPos[0], chestPos[2]) < 0.85) continue;
    if (rocks.some((r) => dist2D(rx, rz, r.x, r.z) < 0.65)) continue;

    rocks.push({
      x: Number(rx.toFixed(2)),
      y: Number(getHillSurfaceY(hills, rx, rz).toFixed(3)),
      z: Number(rz.toFixed(2)),
      scale: Number(range(0.65, 1.3).toFixed(2)),
      rotY: Number(range(0, Math.PI * 2).toFixed(2)),
    });
  }

  // 10. 14-18 beach shells along outer sandy shore perimeter
  const targetShells = 14 + Math.floor(rand() * 5); // 14..18
  const shells: MysteryProp[] = [];
  for (let attempt = 0; attempt < 360 && shells.length < targetShells; attempt++) {
    const lobe = lobes[Math.floor(rand() * lobes.length)];
    const a = rand() * Math.PI * 2;
    const rad = lobe.r + range(0.05, 0.38);
    const sx = lobe.x + Math.cos(a) * rad;
    const sz = lobe.z + Math.sin(a) * rad;

    // Must lie on the sandy beach rim (outside every lobe's inner grass plateau)
    if (isInsideAnyLobe(lobes, sx, sz, 0.04)) continue;
    if (dist2D(sx, sz, pierPos[0], pierPos[2]) < 1.15) continue;
    if (shells.some((s) => dist2D(sx, sz, s.x, s.z) < 0.55)) continue;

    shells.push({
      x: Number(sx.toFixed(2)),
      y: -0.14,
      z: Number(sz.toFixed(2)),
      scale: Number(range(0.75, 1.25).toFixed(2)),
      rotY: Number(range(0, Math.PI * 2).toFixed(2)),
    });
  }

  return {
    seed: safeSeed,
    biome: biomeConfig.id,
    biomeConfig,
    lobes,
    hills,
    pond,
    trees,
    flowers,
    rocks,
    shells,
    forageSpots,
    chestPos,
    pierPos,
    spawnPos,
  };
}
