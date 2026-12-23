import type {
  FishItem,
  GardenPlotState,
  GardenSeedId,
  IsletId,
  SceneLocation,
  SitSpotId,
  WeatherMode,
  WorldExpansionState,
} from '../types/game';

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
];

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

  return {
    gardenPlots,
    unlockedIslets: Array.from(unlockedSet),
    foragedDate,
    foragedSpotIds: Array.from(foragedSpotSet),
    weather,
    fishCaughtCount,
    treatsCraftedCount,
  };
}
