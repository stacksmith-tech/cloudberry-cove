import type {
  FishItem,
  GardenPlotState,
  GardenSeedId,
  IsletId,
  MysteryBiomeId,
  MysteryIslandState,
  OutdoorDecorItem,
  OutdoorSlotId,
  SceneLocation,
  SitSpotId,
  WeatherMode,
  WorldExpansionState,
} from '../types/game';
import { MYSTERY_BIOME_IDS } from './mysteryIslandGen';

export interface SitSpotConfig {
  id: SitSpotId;
  label: string;
  location: SceneLocation;
  position: [number, number, number];
  yaw: number;
  prop: 'tea' | 'berry' | 'soak' | 'nap' | 'none';
}

export const SIT_SPOTS: Record<SitSpotId, SitSpotConfig> = {
  'picnic-left': {
    id: 'picnic-left',
    label: 'Picnic Cushion (Tea)',
    location: 'island',
    position: [-3.25, 0.08, 2.55],
    yaw: 0.85,
    prop: 'tea',
  },
  'picnic-right': {
    id: 'picnic-right',
    label: 'Picnic Cushion (Berries)',
    location: 'island',
    position: [-2.62, 0.08, 2.55],
    yaw: -0.85,
    prop: 'berry',
  },
  bridge: {
    id: 'bridge',
    label: 'Wooden Footbridge',
    location: 'island',
    position: [2.45, 0.24, 2.05],
    yaw: 1.57,
    prop: 'none',
  },
  'cottage-bed': {
    id: 'cottage-bed',
    label: 'Cozy Cottage Bed',
    location: 'cottage',
    position: [-1.55, 0.34, -1.35],
    yaw: 0.55,
    prop: 'nap',
  },
  'cottage-tea': {
    id: 'cottage-tea',
    label: 'Cottage Tea Table',
    location: 'cottage',
    position: [0.65, 0.06, 0.55],
    yaw: -1.1,
    prop: 'tea',
  },
  'hotspring-left': {
    id: 'hotspring-left',
    label: 'Hot Spring Pool (West)',
    location: 'island',
    position: [8.0, -0.04, -0.85],
    yaw: 0.6,
    prop: 'soak',
  },
  'hotspring-right': {
    id: 'hotspring-right',
    label: 'Hot Spring Pool (East)',
    location: 'island',
    position: [8.65, -0.04, -0.35],
    yaw: -2.4,
    prop: 'soak',
  },
  'waterfall-swing-left': {
    id: 'waterfall-swing-left',
    label: 'Waterfall Swing (Left)',
    location: 'island',
    position: [0.32, 0.72, -7.85],
    yaw: 0,
    prop: 'none',
  },
  'waterfall-swing-right': {
    id: 'waterfall-swing-right',
    label: 'Waterfall Swing (Right)',
    location: 'island',
    position: [0.98, 0.72, -7.85],
    yaw: 0,
    prop: 'none',
  },
};

export const FISH_CATALOG: FishItem[] = [
  {
    id: 'fish-pastel-koi',
    name: 'Pastel Koi',
    emoji: '🐟',
    rarity: 'Cozy',
    starReward: 18,
    pearlReward: 2,
    description: 'A rosy pearl-scaled koi that loves lazy pier afternoons.',
  },
  {
    id: 'fish-starlight-jelly',
    name: 'Starlight Jelly',
    emoji: '🪼',
    rarity: 'Sweet',
    starReward: 24,
    pearlReward: 3,
    description: 'A softly glowing lavender jellyfish drifting on twilight tides.',
  },
  {
    id: 'fish-cloudberry-clam',
    name: 'Cloudberry Clam',
    emoji: '🐚',
    rarity: 'Cozy',
    starReward: 16,
    pearlReward: 2,
    description: 'A blushing pink clam hiding a tiny shimmer inside.',
  },
  {
    id: 'fish-moonbeam-seahorse',
    name: 'Moonbeam Seahorse',
    emoji: '🦄',
    rarity: 'Rare',
    starReward: 34,
    pearlReward: 5,
    description: 'A delicate crescent-tailed seahorse shimmering like moonlit foam.',
  },
  {
    id: 'fish-golden-bubblefish',
    name: 'Golden Bubblefish',
    emoji: '🐠',
    rarity: 'Sweet',
    starReward: 26,
    pearlReward: 4,
    description: 'A round buttercream fish that blows sparkling pastel bubbles.',
  },
  {
    id: 'fish-sea-glass-bottle',
    name: 'Sea Glass Bottle',
    emoji: '🍾',
    rarity: 'Rare',
    starReward: 30,
    pearlReward: 5,
    description: 'A frosted sea-glass bottle carrying a tiny starlight wish.',
  },
];

export interface GardenSeedConfig {
  id: GardenSeedId;
  name: string;
  emoji: string;
  petalColor: string;
  stemColor: string;
  costStars: number;
  harvestPearls: number;
  description: string;
}

export const GARDEN_SEEDS: GardenSeedConfig[] = [
  {
    id: 'cloudberry-rose',
    name: 'Cloudberry Rose',
    emoji: '🌹',
    petalColor: '#FF8EB8',
    stemColor: '#78C48B',
    costStars: 20,
    harvestPearls: 4,
    description: 'Velvety berry-pink petals that scent the whole meadow.',
  },
  {
    id: 'moon-lily',
    name: 'Moon Lily',
    emoji: '🪷',
    petalColor: '#C9B2FF',
    stemColor: '#75BBA6',
    costStars: 30,
    harvestPearls: 6,
    description: 'Soft lavender petals that shimmer gently at dusk.',
  },
  {
    id: 'matcha-clover',
    name: 'Matcha Clover',
    emoji: '🍀',
    petalColor: '#A8E6B0',
    stemColor: '#5FA874',
    costStars: 15,
    harvestPearls: 3,
    description: 'Lucky cream-and-matcha blossoms full of island charm.',
  },
];

export interface ForageSpotConfig {
  id: string;
  name: string;
  emoji: string;
  position: [number, number, number];
  starReward: number;
  pearlReward: number;
  itemId: string;
}

export const FORAGE_SPOTS: ForageSpotConfig[] = [
  {
    id: 'forage-cloudberry-bush',
    name: 'Cloudberry Bush',
    emoji: '🍓',
    position: [-4.1, 0.02, 2.55],
    starReward: 15,
    pearlReward: 2,
    itemId: 'item-forage-cloudberry',
  },
  {
    id: 'forage-acorn-hollow',
    name: 'Acorn Hollow',
    emoji: '🌰',
    position: [-3.35, 0.02, -1.6],
    starReward: 15,
    pearlReward: 2,
    itemId: 'item-forage-acorn',
  },
  {
    id: 'forage-star-shell',
    name: 'Glowing Star-Shell',
    emoji: '🌟',
    position: [0.55, -0.15, 6.72],
    starReward: 20,
    pearlReward: 3,
    itemId: 'item-forage-star-shell',
  },
  {
    id: 'forage-meadow-clover',
    name: 'Meadow Clover',
    emoji: '🍀',
    position: [2.95, 0.02, -1.95],
    starReward: 15,
    pearlReward: 2,
    itemId: 'item-forage-clover',
  },
];

export interface IsletConfig {
  id: IsletId;
  name: string;
  emoji: string;
  subtitle: string;
  costStars: number;
  costPearls: number;
}

export const ISLET_CONFIGS: IsletConfig[] = [
  {
    id: 'hot-spring',
    name: 'Hot Spring Islet',
    emoji: '♨️',
    subtitle: 'Steaming pastel rock pool & twin soak cushions across the east bridge',
    costStars: 80,
    costPearls: 5,
  },
  {
    id: 'cafe-deck',
    name: 'Café & Stargazing Deck',
    emoji: '☕',
    subtitle: 'Berry-striped mini café stall & telescope across the southwest bridge',
    costStars: 110,
    costPearls: 8,
  },
  {
    id: 'north-overlook',
    name: 'North Blossom Waterfall',
    emoji: '🌸',
    subtitle: 'Sakura cliff waterfall terrace & twin wooden swing up the north trail',
    costStars: 120,
    costPearls: 8,
  },
  {
    id: 'west-lighthouse',
    name: 'West Lighthouse Cove',
    emoji: '🗼',
    subtitle: 'Striped seaside lighthouse & glowing starfish tidepool across the west boardwalk',
    costStars: 140,
    costPearls: 10,
  },
];

export interface OutdoorSlotConfig {
  id: OutdoorSlotId;
  label: string;
  emoji: string;
  position: [number, number, number];
  rotationY: number;
}

export const OUTDOOR_SLOTS: OutdoorSlotConfig[] = [
  {
    id: 'yard-arch',
    label: 'Blossom Arch',
    emoji: '🌸',
    position: [0.25, 0, -2.55],
    rotationY: 0.1,
  },
  {
    id: 'yard-lamp',
    label: 'Garden Lamp',
    emoji: '🏮',
    position: [1.65, 0, -0.35],
    rotationY: -0.3,
  },
  {
    id: 'yard-bench',
    label: 'Meadow Bench',
    emoji: '🪑',
    position: [-3.65, 0, 0.55],
    rotationY: 1.15,
  },
  {
    id: 'yard-umbrella',
    label: 'Beach Parasol',
    emoji: '⛱️',
    position: [-0.95, 0, 3.85],
    rotationY: 0.25,
  },
  {
    id: 'yard-lantern',
    label: 'Stone Lantern',
    emoji: '🪨',
    position: [2.55, 0, 0.2],
    rotationY: -0.5,
  },
  {
    id: 'yard-chime',
    label: 'Wind Chime',
    emoji: '🎐',
    position: [3.35, 0, -2.45],
    rotationY: 0.4,
  },
];

export const STARTER_OUTDOOR_DECOR_IDS: string[] = [
  'outdoor-lamp-pastel',
  'outdoor-bench-berry',
];

export const OUTDOOR_DECOR_CATALOG: OutdoorDecorItem[] = [
  {
    id: 'outdoor-arch-sakura',
    name: 'Sakura Blossom Arch',
    emoji: '🌸',
    slot: 'yard-arch',
    costStars: 55,
    costPearls: 4,
    accentColor: '#FF9EC7',
    description: 'Curved cream trellis woven with rosy spring sakura petals.',
  },
  {
    id: 'outdoor-arch-starlight',
    name: 'Starlight Wisteria Arch',
    emoji: '🪻',
    slot: 'yard-arch',
    costStars: 70,
    costPearls: 5,
    accentColor: '#BFA6FF',
    description: 'Trailing lavender wisteria blossoms that shimmer softly at dusk.',
  },
  {
    id: 'outdoor-lamp-pastel',
    name: 'Pastel Meadow Lamp',
    emoji: '🏮',
    slot: 'yard-lamp',
    costStars: 0,
    costPearls: 0,
    accentColor: '#FFD98A',
    description: 'Warm buttercream path lamp gifted for your first evening stroll.',
  },
  {
    id: 'outdoor-lamp-moon',
    name: 'Moonbeam Glow Post',
    emoji: '🌙',
    slot: 'yard-lamp',
    costStars: 45,
    costPearls: 3,
    accentColor: '#9EE6FF',
    description: 'Crescent-topped lantern casting a dreamy aqua-blue shimmer.',
  },
  {
    id: 'outdoor-bench-berry',
    name: 'Cloudberry Meadow Bench',
    emoji: '🪑',
    slot: 'yard-bench',
    costStars: 0,
    costPearls: 0,
    accentColor: '#F28FB5',
    description: 'Cozy two-seat berry-pink garden bench with scalloped armrests.',
  },
  {
    id: 'outdoor-bench-matcha',
    name: 'Matcha Tea Bench',
    emoji: '🍵',
    slot: 'yard-bench',
    costStars: 40,
    costPearls: 3,
    accentColor: '#8FD4A4',
    description: 'Smooth sage-wood bench styled for peaceful afternoon tea breaks.',
  },
  {
    id: 'outdoor-umbrella-peach',
    name: 'Peachy Striped Parasol',
    emoji: '⛱️',
    slot: 'yard-umbrella',
    costStars: 50,
    costPearls: 3,
    accentColor: '#FFA88C',
    description: 'Cream-and-peach sun umbrella shading the sunny south shore.',
  },
  {
    id: 'outdoor-umbrella-sky',
    name: 'Sky Cloud Parasol',
    emoji: '☁️',
    slot: 'yard-umbrella',
    costStars: 65,
    costPearls: 4,
    accentColor: '#8ACAF7',
    description: 'Breezy sky-blue seaside parasol with delicate ruffled trim.',
  },
  {
    id: 'outdoor-lantern-moss',
    name: 'Mossy Stone Lantern',
    emoji: '🪨',
    slot: 'yard-lantern',
    costStars: 35,
    costPearls: 2,
    accentColor: '#A8DFB5',
    description: 'Carved garden lantern dotted with soft mint moss and warm candlelight.',
  },
  {
    id: 'outdoor-lantern-amber',
    name: 'Sunset Glow Lantern',
    emoji: '✨',
    slot: 'yard-lantern',
    costStars: 60,
    costPearls: 4,
    accentColor: '#FFC478',
    description: 'Honey-amber firefly stone lantern radiating golden twilight warmth.',
  },
  {
    id: 'outdoor-chime-glass',
    name: 'Sea-Glass Wind Chime',
    emoji: '🎐',
    slot: 'yard-chime',
    costStars: 30,
    costPearls: 2,
    accentColor: '#8CE0EC',
    description: 'Frosted aqua sea-glass bells that tinkle in the island breeze.',
  },
  {
    id: 'outdoor-chime-cherry',
    name: 'Blossom Bell Chime',
    emoji: '🔔',
    slot: 'yard-chime',
    costStars: 75,
    costPearls: 5,
    accentColor: '#FFA3C4',
    description: 'Pastel rose-bell wind chime post with fluttering silk ribbons.',
  },
];

const OUTDOOR_DECOR_MAP = new Map<string, OutdoorDecorItem>(
  OUTDOOR_DECOR_CATALOG.map((item) => [item.id, item])
);
const VALID_OUTDOOR_SLOTS = new Set<OutdoorSlotId>(OUTDOOR_SLOTS.map((slot) => slot.id));
const VALID_MYSTERY_BIOMES = new Set<MysteryBiomeId>(MYSTERY_BIOME_IDS);

export function getOutdoorDecorById(id: string): OutdoorDecorItem | undefined {
  return OUTDOOR_DECOR_MAP.get(id);
}

export interface CafeRecipeConfig {
  id: string;
  name: string;
  emoji: string;
  costStars: number;
  pearlReward: number;
  description: string;
}

export const CAFE_RECIPES: CafeRecipeConfig[] = [
  {
    id: 'recipe-cloudberry-toast',
    name: 'Cloudberry Jam Toast',
    emoji: '🍞',
    costStars: 25,
    pearlReward: 3,
    description: 'Warm milk bread toasted golden with sweet cove cloudberry jam.',
  },
  {
    id: 'recipe-matcha-latte',
    name: 'Matcha Cloud Latte',
    emoji: '🍵',
    costStars: 40,
    pearlReward: 5,
    description: 'Silky whisked matcha topped with a fluffy vanilla cloud swirl.',
  },
  {
    id: 'recipe-starlight-parfait',
    name: 'Starlight Parfait',
    emoji: '🍨',
    costStars: 55,
    pearlReward: 7,
    description: 'Layered berry cream, lavender jelly, and sparkling sugar stars.',
  },
];

const VALID_GARDEN_SEEDS = new Set<GardenSeedId>(GARDEN_SEEDS.map((s) => s.id));
const VALID_ISLETS = new Set<IsletId>(ISLET_CONFIGS.map((i) => i.id));
const VALID_FORAGE_IDS = new Set<string>(FORAGE_SPOTS.map((f) => f.id));
const VALID_WEATHERS = new Set<WeatherMode>(['sunny', 'petals', 'rain']);

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createDefaultMysteryIslandState(): MysteryIslandState {
  return {
    seed: 4219,
    biome: 'berry-atoll',
    chestOpened: false,
    foragedIndices: [],
    voyagesDate: '',
    freeVoyageUsed: false,
    totalVoyages: 0,
  };
}

export function createDefaultWorldState(): WorldExpansionState {
  return {
    gardenPlots: [
      { plotIndex: 0, seedId: 'cloudberry-rose', stage: 1, lastWateredAt: 0 },
      { plotIndex: 1, seedId: null, stage: 0, lastWateredAt: 0 },
      { plotIndex: 2, seedId: null, stage: 0, lastWateredAt: 0 },
    ],
    unlockedIslets: [],
    foragedDate: '',
    foragedSpotIds: [],
    weather: 'sunny',
    fishCaughtCount: 0,
    treatsCraftedCount: 0,
    unlockedOutdoorDecorIds: [...STARTER_OUTDOOR_DECOR_IDS],
    placedOutdoorDecor: {},
    mysteryIsland: createDefaultMysteryIslandState(),
  };
}

export function sanitizeWorldState(raw: unknown): WorldExpansionState {
  const defaults = createDefaultWorldState();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }
  const src = raw as Record<string, unknown>;

  const rawPlots = Array.isArray(src.gardenPlots) ? src.gardenPlots : null;
  const gardenPlots: GardenPlotState[] = [0, 1, 2].map((plotIndex) => {
    const candidate = rawPlots?.find(
      (entry): entry is Record<string, unknown> =>
        Boolean(entry && typeof entry === 'object' && (entry as Record<string, unknown>).plotIndex === plotIndex)
    ) ?? (rawPlots && rawPlots[plotIndex] && typeof rawPlots[plotIndex] === 'object'
      ? (rawPlots[plotIndex] as Record<string, unknown>)
      : null);

    if (!candidate) {
      return { ...defaults.gardenPlots[plotIndex] };
    }

    const seedId: GardenSeedId | null =
      typeof candidate.seedId === 'string' && VALID_GARDEN_SEEDS.has(candidate.seedId as GardenSeedId)
        ? (candidate.seedId as GardenSeedId)
        : null;

    let stage: 0 | 1 | 2 | 3 = 0;
    if (seedId !== null) {
      const rawStage = typeof candidate.stage === 'number' ? Math.round(candidate.stage) : 1;
      stage = (rawStage >= 3 ? 3 : rawStage <= 1 ? 1 : 2) as 1 | 2 | 3;
    }

    const lastWateredAt =
      typeof candidate.lastWateredAt === 'number' &&
      Number.isFinite(candidate.lastWateredAt) &&
      candidate.lastWateredAt >= 0
        ? candidate.lastWateredAt
        : 0;

    return {
      plotIndex,
      seedId,
      stage,
      lastWateredAt,
    };
  });

  const unlockedSet = new Set<IsletId>();
  if (Array.isArray(src.unlockedIslets)) {
    for (const id of src.unlockedIslets) {
      if (typeof id === 'string' && VALID_ISLETS.has(id as IsletId)) {
        unlockedSet.add(id as IsletId);
      }
    }
  }

  const foragedDate =
    typeof src.foragedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(src.foragedDate)
      ? src.foragedDate
      : '';

  const foragedSpotSet = new Set<string>();
  if (Array.isArray(src.foragedSpotIds)) {
    for (const id of src.foragedSpotIds) {
      if (typeof id === 'string' && VALID_FORAGE_IDS.has(id)) {
        foragedSpotSet.add(id);
      }
    }
  }

  const weather: WeatherMode =
    typeof src.weather === 'string' && VALID_WEATHERS.has(src.weather as WeatherMode)
      ? (src.weather as WeatherMode)
      : defaults.weather;

  const fishCaughtCount =
    typeof src.fishCaughtCount === 'number' &&
    Number.isFinite(src.fishCaughtCount) &&
    src.fishCaughtCount >= 0
      ? Math.round(src.fishCaughtCount)
      : 0;

  const treatsCraftedCount =
    typeof src.treatsCraftedCount === 'number' &&
    Number.isFinite(src.treatsCraftedCount) &&
    src.treatsCraftedCount >= 0
      ? Math.round(src.treatsCraftedCount)
      : 0;

  const unlockedOutdoorSet = new Set<string>(STARTER_OUTDOOR_DECOR_IDS);
  if (Array.isArray(src.unlockedOutdoorDecorIds)) {
    for (const id of src.unlockedOutdoorDecorIds) {
      if (typeof id === 'string' && OUTDOOR_DECOR_MAP.has(id)) {
        unlockedOutdoorSet.add(id);
      }
    }
  }

  const placedOutdoorDecor: Partial<Record<OutdoorSlotId, string>> = {};
  if (src.placedOutdoorDecor && typeof src.placedOutdoorDecor === 'object') {
    const rawPlaced = src.placedOutdoorDecor as Record<string, unknown>;
    for (const slotId of VALID_OUTDOOR_SLOTS) {
      const itemId = rawPlaced[slotId];
      if (typeof itemId !== 'string') continue;
      const item = OUTDOOR_DECOR_MAP.get(itemId);
      if (item && item.slot === slotId && unlockedOutdoorSet.has(itemId)) {
        placedOutdoorDecor[slotId] = itemId;
      }
    }
  }

  const defaultMystery = createDefaultMysteryIslandState();
  let mysteryIsland: MysteryIslandState = defaultMystery;
  if (src.mysteryIsland && typeof src.mysteryIsland === 'object') {
    const rawMystery = src.mysteryIsland as Record<string, unknown>;
    const seed =
      typeof rawMystery.seed === 'number' &&
      Number.isFinite(rawMystery.seed) &&
      rawMystery.seed >= 1
        ? Math.min(999999, Math.round(rawMystery.seed))
        : defaultMystery.seed;
    const biome: MysteryBiomeId =
      typeof rawMystery.biome === 'string' &&
      VALID_MYSTERY_BIOMES.has(rawMystery.biome as MysteryBiomeId)
        ? (rawMystery.biome as MysteryBiomeId)
        : defaultMystery.biome;
    const chestOpened =
      typeof rawMystery.chestOpened === 'boolean' ? rawMystery.chestOpened : false;
    const foragedSet = new Set<number>();
    if (Array.isArray(rawMystery.foragedIndices)) {
      for (const idx of rawMystery.foragedIndices) {
        if (typeof idx === 'number' && Number.isInteger(idx) && idx >= 0 && idx <= 2) {
          foragedSet.add(idx);
        }
      }
    }
    const voyagesDate =
      typeof rawMystery.voyagesDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(rawMystery.voyagesDate)
        ? rawMystery.voyagesDate
        : '';
    const freeVoyageUsed =
      typeof rawMystery.freeVoyageUsed === 'boolean' ? rawMystery.freeVoyageUsed : false;
    const totalVoyages =
      typeof rawMystery.totalVoyages === 'number' &&
      Number.isFinite(rawMystery.totalVoyages) &&
      rawMystery.totalVoyages >= 0
        ? Math.round(rawMystery.totalVoyages)
        : 0;

    mysteryIsland = {
      seed,
      biome,
      chestOpened,
      foragedIndices: Array.from(foragedSet).sort((a, b) => a - b),
      voyagesDate,
      freeVoyageUsed,
      totalVoyages,
    };
  }

  return {
    gardenPlots,
    unlockedIslets: Array.from(unlockedSet),
    foragedDate,
    foragedSpotIds: Array.from(foragedSpotSet),
    weather,
    fishCaughtCount,
    treatsCraftedCount,
    unlockedOutdoorDecorIds: Array.from(unlockedOutdoorSet),
    placedOutdoorDecor,
    mysteryIsland,
  };
}
