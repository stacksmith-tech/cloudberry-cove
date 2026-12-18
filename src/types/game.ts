export type TabId = 'explore' | 'quests' | 'boxes' | 'bag' | 'outfits' | 'fly';

export type QuestCategory =
  | 'Life'
  | 'Health'
  | 'Errands'
  | 'Fun'
  | 'Self-Care'
  | 'Home'
  | 'Focus'
  | 'Kindness'
  | 'Wellness';

export type QuestPriority = 'low' | 'normal' | 'high';

export type QuestPace = 'gentle' | 'today' | 'anytime';

export type RoomRole = 'player' | 'partner';

export type ViewMode = 'island' | 'partner';

export type AuthStatus = 'loading' | 'unauthenticated' | 'authenticated' | 'offline';

export type SyncMode = 'local' | 'supabase';

export type BountyPresetId = 'quick' | 'steady' | 'big';

export interface BountyPreset {
  id: BountyPresetId;
  label: string;
  starReward: number;
  pearlReward: number;
  description: string;
}

export const BOUNTY_PRESETS: readonly BountyPreset[] = [
  {
    id: 'quick',
    label: 'Quick',
    starReward: 5,
    pearlReward: 3,
    description: 'Tiny gentle win',
  },
  {
    id: 'steady',
    label: 'Steady',
    starReward: 10,
    pearlReward: 5,
    description: 'Everyday quest',
  },
  {
    id: 'big',
    label: 'Big',
    starReward: 25,
    pearlReward: 15,
    description: 'Major milestone',
  },
] as const;

export type OutfitSlot = 'hat' | 'top' | 'bottom' | 'accessory';

export type OutfitSetId =
  | 'cloud-post'
  | 'sky-prince'
  | 'little-sailor'
  | 'lullaby'
  | 'snowman'
  | 'rose-atelier';

export type OutfitStyle =
  // Hats
  | 'mail-beret'
  | 'prince-crown'
  | 'sailor-cap'
  | 'nightcap'
  | 'winter-beanie'
  | 'rose-beret'
  // Tops
  | 'mail-coat'
  | 'prince-cape'
  | 'sailor-collar'
  | 'pajama-top'
  | 'knit-sweater'
  | 'atelier-smock'
  // Bottoms
  | 'mail-shorts'
  | 'prince-bloomers'
  | 'sailor-shorts'
  | 'pajama-pants'
  | 'snow-overalls'
  | 'rose-skirt'
  // Accessories
  | 'mail-satchel'
  | 'star-wings'
  | 'life-ring'
  | 'moon-pillow'
  | 'snow-scarf'
  | 'rose-bow';

export type IslandId = 'cloudberry-cove' | 'starlight-lagoon' | 'matcha-meadow';

export interface Quest {
  id: string;
  title: string;
  category: QuestCategory;
  starReward: number;
  pearlReward: number;
  completed: boolean;
  passed: boolean;
  partnerOnly?: boolean;
  priority?: QuestPriority;
  pace?: QuestPace;
  completedAt?: number | null;
  createdBy?: RoomRole;
  createdAt: number;
}

export interface NewQuestInput {
  title: string;
  category: QuestCategory;
  partnerOnly?: boolean;
  priority?: QuestPriority;
  pace?: QuestPace;
  starReward?: number;
  pearlReward?: number;
}

export interface PartnerQuestInput {
  title: string;
  category: QuestCategory;
  priority: QuestPriority;
  pace: QuestPace;
  starReward: number;
  pearlReward: number;
}

export type QuestUpdatePatch = Partial<
  Pick<Quest, 'title' | 'category' | 'priority' | 'pace' | 'starReward' | 'pearlReward' | 'passed'>
>;

export interface OutfitSetMeta {
  id: OutfitSetId;
  name: string;
  emoji: string;
  accent: string;
  badgeColor: string;
  description: string;
  pieceIds: Record<OutfitSlot, string>;
}

export interface OutfitPiece {
  id: string;
  name: string;
  slot: OutfitSlot;
  setId: OutfitSetId;
  setName: string;
  color: string;
  accentColor: string;
  costPearls: number;
  costStars?: number;
  style: OutfitStyle;
}

export type EquippedOutfit = Record<OutfitSlot, string | null>;

export interface IslandPalette {
  skyTop: string;
  skyBottom: string;
  fog: string;
  water: string;
  waterFoam: string;
  grass: string;
  hill: string;
  sand: string;
  treeA: string;
  treeB: string;
  treeC: string;
  trunk: string;
  roof: string;
  roofTrim: string;
  wall: string;
  door: string;
  cobble: string;
  flowerColors: [string, string, string];
}

export interface IslandConfig {
  id: IslandId;
  name: string;
  subtitle: string;
  costStars: number;
  costPearls: number;
  palette: IslandPalette;
}

export type ItemRarity = 'Cozy' | 'Sweet' | 'Rare';

export interface BagItem {
  id: string;
  name: string;
  emoji: string;
  rarity: ItemRarity;
  count: number;
  description: string;
}

export interface MysteryBoxConfig {
  id: string;
  name: string;
  subtitle: string;
  emoji: string;
  costStars: number;
  costPearls: number;
  accent: string;
}

export interface MysteryBoxResult {
  ok: boolean;
  rewardTitle?: string;
  rewardEmoji?: string;
  rarity?: ItemRarity;
  bonusPearls?: number;
  bonusStars?: number;
  boxName?: string;
}

export interface RewardToast {
  id: number;
  message: string;
  starsDelta?: number;
  pearlsDelta?: number;
}

export interface PersistedGameState {
  version: number;
  stars: number;
  pearls: number;
  level: number;
  hearts: number; // 0..5
  dailyCycleProgress: number; // 0..3
  totalCompleted: number;
  quests: Quest[];
  activeIslandId: IslandId;
  unlockedIslandIds: IslandId[];
  unlockedOutfitIds: string[];
  equippedOutfit: EquippedOutfit;
  bagItems: BagItem[];
  partnerMode: boolean;
  partnerName: string;
  soundEnabled: boolean;
  updatedAt: number;
}
