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

export type QuestAssignee = RoomRole | 'both';

export type AvatarSpecies = 'cloud-pup' | 'bear';

export type HangoutEmote = 'wave' | 'heart' | 'jump' | 'chill';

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

export type SceneLocation = 'island' | 'cottage' | 'mystery';

export type CottageSlotId =
  | 'rug'
  | 'bed'
  | 'table'
  | 'shelf'
  | 'lamp'
  | 'plant-left'
  | 'plant-right'
  | 'plushie';

export type FurnitureTheme = 'cloudberry' | 'starlight' | 'matcha';

export type FurnitureStyle =
  | 'berry-rug'
  | 'star-rug'
  | 'tatami-rug'
  | 'cloudberry-bed'
  | 'crescent-bed'
  | 'matcha-futon'
  | 'cream-table'
  | 'star-desk'
  | 'matcha-table'
  | 'berry-shelf'
  | 'star-shelf'
  | 'tea-shelf'
  | 'berry-lamp'
  | 'moon-lamp'
  | 'paper-lantern'
  | 'potted-tulips'
  | 'bonsai-tree'
  | 'berry-bouquet'
  | 'cloud-plushie'
  | 'lucky-cat';

export interface CottageSlotConfig {
  id: CottageSlotId;
  label: string;
  accepts: CottageSlotId | 'plant';
  position: [number, number, number];
  radius: number;
}

export interface FurnitureItem {
  id: string;
  name: string;
  slot: CottageSlotId | 'plant';
  theme: FurnitureTheme;
  emoji: string;
  color: string;
  accentColor: string;
  costStars: number;
  costPearls: number;
  style: FurnitureStyle;
  description: string;
  partnerGiftable?: boolean;
}

export interface PlacedFurniture {
  itemId: string;
  rotation: 0 | 90 | 180 | 270;
}

export interface CottageState {
  placed: Partial<Record<CottageSlotId, PlacedFurniture>>;
  unlockedFurnitureIds: string[];
  lampOn: boolean;
}

export interface MailboxMessage {
  id: string;
  fromName: string;
  fromRole?: RoomRole;
  toRole?: QuestAssignee;
  note: string;
  pearlsGift: number;
  furnitureGiftId?: string | null;
  createdAt: number;
  claimed: boolean;
}

export interface SendPartnerMailInput {
  note: string;
  pearlsGift: number;
  furnitureGiftId?: string | null;
  fromName?: string;
  toRole?: QuestAssignee;
}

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
  assignedTo?: QuestAssignee;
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
  assignedTo?: QuestAssignee;
}

export interface PartnerQuestInput {
  title: string;
  category: QuestCategory;
  priority: QuestPriority;
  pace: QuestPace;
  starReward: number;
  pearlReward: number;
  assignedTo?: QuestAssignee;
}

export type QuestUpdatePatch = Partial<
  Pick<
    Quest,
    'title' | 'category' | 'priority' | 'pace' | 'starReward' | 'pearlReward' | 'passed' | 'assignedTo'
  >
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

export interface ChatMessage {
  id: string;
  senderRole: RoomRole;
  senderName: string;
  text: string;
  emote?: HangoutEmote | null;
  createdAt: number;
}

export interface PeerPresenceState {
  role: RoomRole;
  name: string;
  online: boolean;
  sceneLocation: SceneLocation;
  islandId: IslandId;
  position: [number, number, number];
  emote: HangoutEmote | null;
  emoteNonce: number;
  lastSeenAt: number;
  sitSpot?: SitSpotId | null;
  coupleInteraction?: CoupleInteractionType | null;
  coupleNonce?: number;
}

export interface SpeechBubbleState {
  text: string;
  emote?: HangoutEmote | null;
  expiresAt: number;
  nonce: number;
}

export interface RewardToast {
  id: number;
  message: string;
  starsDelta?: number;
  pearlsDelta?: number;
}

export type SitSpotId =
  | 'picnic-left'
  | 'picnic-right'
  | 'bridge'
  | 'cottage-bed'
  | 'cottage-tea'
  | 'hotspring-left'
  | 'hotspring-right'
  | 'waterfall-swing-left'
  | 'waterfall-swing-right';

export type TimeOfDay = 'dawn' | 'day' | 'sunset' | 'night';

export type TimeOfDayMode = 'auto' | TimeOfDay;

export type WeatherMode = 'sunny' | 'petals' | 'rain';

export type GardenSeedId = 'cloudberry-rose' | 'moon-lily' | 'matcha-clover';

export interface GardenPlotState {
  plotIndex: number;
  seedId: GardenSeedId | null;
  stage: 0 | 1 | 2 | 3; // 0=empty/seed, 1=sprout, 2=bud, 3=full bloom
  lastWateredAt: number;
}

export type IsletId = 'hot-spring' | 'cafe-deck' | 'north-overlook' | 'west-lighthouse';

export type OutdoorSlotId =
  | 'yard-arch'
  | 'yard-lamp'
  | 'yard-bench'
  | 'yard-umbrella'
  | 'yard-lantern'
  | 'yard-chime';

export interface OutdoorDecorItem {
  id: string;
  name: string;
  emoji: string;
  slot: OutdoorSlotId;
  costStars: number;
  costPearls: number;
  accentColor: string;
  description: string;
}

export type MysteryBiomeId =
  | 'berry-atoll'
  | 'starlight-reef'
  | 'bamboo-mist'
  | 'honey-pine'
  | 'shell-sandbar';

export interface MysteryIslandState {
  seed: number;
  biome: MysteryBiomeId;
  chestOpened: boolean;
  foragedIndices: number[];
  voyagesDate: string;
  freeVoyageUsed: boolean;
  totalVoyages: number;
}

export type CoupleInteractionType = 'hug' | 'high-five' | 'share-tea';

export type FishingPhase = 'idle' | 'casting' | 'waiting' | 'biting' | 'caught';

export interface FishItem {
  id: string;
  name: string;
  emoji: string;
  rarity: ItemRarity;
  starReward: number;
  pearlReward: number;
  description: string;
}

export interface FishingState {
  phase: FishingPhase;
  lastCatch: FishItem | null;
  coopBonus: boolean;
}

export interface WorldExpansionState {
  gardenPlots: GardenPlotState[];
  unlockedIslets: IsletId[];
  foragedDate: string;
  foragedSpotIds: string[];
  weather: WeatherMode;
  fishCaughtCount: number;
  treatsCraftedCount: number;
  unlockedOutdoorDecorIds: string[];
  placedOutdoorDecor: Partial<Record<OutdoorSlotId, string>>;
  mysteryIsland: MysteryIslandState;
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
  partnerEquippedOutfit: EquippedOutfit;
  bagItems: BagItem[];
  cottageState: CottageState;
  mailboxMessages: MailboxMessage[];
  chatMessages: ChatMessage[];
  worldState: WorldExpansionState;
  partnerMode: boolean;
  partnerName: string;
  soundEnabled: boolean;
  updatedAt: number;
}
