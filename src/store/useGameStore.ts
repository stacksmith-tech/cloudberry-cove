import { create } from 'zustand';
import {
  COLLECTIBLE_POOL,
  createDefaultChatMessages,
  createInitialPersistedState,
  DEFAULT_PARTNER_EQUIPPED_OUTFIT,
  ISLANDS,
  MYSTERY_BOXES,
  OUTFIT_CATALOG,
  OUTFIT_SETS,
} from '../data/catalog';
import {
  canPlaceInSlot,
  COTTAGE_SLOTS,
  createDefaultCottageState,
  createDefaultMailboxMessages,
  FURNITURE_CATALOG,
  getFurnitureById,
  STARTER_FURNITURE_IDS,
} from '../data/furnitureCatalog';
import {
  CAFE_RECIPES,
  FISH_CATALOG,
  FORAGE_SPOTS,
  GARDEN_SEEDS,
  getLocalDateKey,
  getOutdoorDecorById,
  ISLET_CONFIGS,
  sanitizeWorldState,
  SIT_SPOTS,
} from '../data/worldCatalog';
import {
  generateMysteryIsland,
  pickNextMysteryBiome,
} from '../data/mysteryIslandGen';
import {
  createSyncAdapter,
  defaultSyncAdapter,
  isCloudSyncAdapter,
  isSupabaseConfigured,
  type AuthSessionInfo,
  type CloudSyncAdapter,
  type PlayerStatePatch,
  type PlayerStateSnapshot,
  type SyncAdapter,
} from '../sync';
import type {
  AuthStatus,
  BagItem,
  ChatMessage,
  CottageSlotId,
  CottageState,
  CoupleInteractionType,
  EquippedOutfit,
  FishingPhase,
  FishingState,
  FishItem,
  GardenSeedId,
  HangoutEmote,
  IslandId,
  IsletId,
  MailboxMessage,
  MysteryBoxResult,
  MysteryIslandState,
  NewQuestInput,
  OutdoorSlotId,
  OutfitSetId,
  OutfitSlot,
  PartnerQuestInput,
  PeerPresenceState,
  PersistedGameState,
  PlacedFurniture,
  Quest,
  QuestAssignee,
  QuestCategory,
  QuestUpdatePatch,
  RewardToast,
  RoomRole,
  SceneLocation,
  SendPartnerMailInput,
  SitSpotId,
  SpeechBubbleState,
  SyncMode,
  TabId,
  TimeOfDayMode,
  ViewMode,
  WeatherMode,
  WorldExpansionState,
} from '../types/game';

export interface GameStore extends PersistedGameState {
  // Phase 3 Sync, Auth & Routing state
  syncMode: SyncMode;
  authStatus: AuthStatus;
  authError: string | null;
  userEmail: string | null;
  roomId: string | null;
  userRole: RoomRole;
  viewMode: ViewMode;
  realtimeConnected: boolean;

  // Device-local audio mixer preferences (stored per device in localStorage)
  musicEnabled: boolean;
  ambientEnabled: boolean;
  musicVolume: number; // 0..1
  ambientVolume: number; // 0..1

  // Phase 6 Live 2-Person Hangout, Chat & Emote state
  chatOpen: boolean;
  unreadChatCount: number;
  localPersonaRole: RoomRole;
  peerPresence: PeerPresenceState;
  speechBubbles: Record<RoomRole, SpeechBubbleState | null>;
  localEmote: HangoutEmote | null;
  localEmoteNonce: number;

  // Phase 7 Living Cozy World, Sit Spots, Fishing, Garden, Café & Photo Mode state
  timeOfDayMode: TimeOfDayMode;
  localSitSpot: SitSpotId | null;
  localCoupleInteraction: CoupleInteractionType | null;
  localCoupleNonce: number;
  fishing: FishingState;
  gardenOpen: boolean;
  cafeOpen: boolean;
  photoMode: boolean;

  // Phase 9 Hybrid World Expansion (Outdoor Decor & Mystery Islands) UI state
  outdoorDecorOpen: boolean;
  selectedOutdoorSlot: OutdoorSlotId | null;
  mysteryModalOpen: boolean;

  // Ephemeral UI & 3D runtime state
  hydrated: boolean;
  activeTab: TabId;
  exploreMinimized: boolean;
  uiHidden: boolean;
  questCardCollapsed: boolean;
  cameraResetNonce: number;
  settingsOpen: boolean;
  islandPickerOpen: boolean;
  sceneLocation: SceneLocation;
  decorateMode: boolean;
  selectedCottageSlot: CottageSlotId | null;
  mailboxOpen: boolean;
  avatarTarget: [number, number, number];
  walkMarker: { x: number; z: number; nonce: number } | null;
  celebrateNonce: number;
  confettiNonce: number;
  eatNonce: number;
  toast: RewardToast | null;

  // Lifecycle & Auth actions
  hydrate: (adapter?: SyncAdapter) => Promise<void>;
  signIn: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  setViewMode: (mode: ViewMode) => void;

  // UI & Settings actions
  setActiveTab: (tab: TabId) => void;
  setExploreMinimized: (minimized: boolean) => void;
  setUiHidden: (hidden: boolean) => void;
  toggleUiHidden: () => void;
  toggleQuestCardCollapsed: () => void;
  resetCamera: () => void;
  setSettingsOpen: (open: boolean) => void;
  setIslandPickerOpen: (open: boolean) => void;
  setAvatarTarget: (target: [number, number, number]) => void;
  togglePartnerMode: () => void;
  setPartnerName: (name: string) => void;
  toggleSound: () => void;
  toggleMusic: () => void;
  toggleAmbient: () => void;
  setMusicVolume: (volume: number) => void;
  setAmbientVolume: (volume: number) => void;
  toggleAudioQuick: () => void;

  // Quests & Partner Manager actions
  completeQuest: (questId: string) => void;
  passQuest: (questId: string) => void;
  addQuest: (
    title: string,
    category: QuestCategory,
    partnerOnly?: boolean,
    assignedTo?: QuestAssignee
  ) => void;
  addQuests: (items: NewQuestInput[]) => void;
  addPartnerQuest: (input: PartnerQuestInput) => void;
  editQuest: (questId: string, patch: QuestUpdatePatch) => void;
  deleteQuest: (questId: string) => void;
  sendBonusPearls: (amount: number) => void;
  restorePassedQuests: () => void;

  // Progression & unlocks
  selectIsland: (islandId: IslandId) => void;
  unlockIsland: (islandId: IslandId) => boolean;
  unlockOutfitPiece: (pieceId: string) => boolean;
  toggleEquipOutfitPiece: (pieceId: string) => void;
  equipOutfitSet: (setId: OutfitSetId) => void;
  openMysteryBox: (boxId: string) => MysteryBoxResult;

  // Phase 4 Cottage & Cloud Post Mailbox actions
  enterCottage: () => void;
  exitCottage: () => void;
  setDecorateMode: (on: boolean) => void;
  setSelectedCottageSlot: (slot: CottageSlotId | null) => void;
  buyFurniture: (itemId: string) => boolean;
  placeFurniture: (slot: CottageSlotId, itemId: string) => void;
  rotateFurniture: (slot: CottageSlotId) => void;
  removeFurniture: (slot: CottageSlotId) => void;
  toggleLamp: () => void;
  setMailboxOpen: (open: boolean) => void;
  sendPartnerMail: (input: SendPartnerMailInput) => void;
  claimMailboxMessage: (messageId: string) => void;

  // Phase 6 Live Hangout, Chat & Persona actions
  setLocalPersonaRole: (role: RoomRole) => void;
  setChatOpen: (open: boolean) => void;
  sendChatMessage: (text: string) => void;
  sendEmote: (emote: HangoutEmote) => void;

  // Phase 7 Living World, Sit Spots, Forage, Garden, Islets, Café, Fishing & Photo Mode actions
  sitAtSpot: (spotId: SitSpotId) => void;
  standUp: () => void;
  eatSnack: () => void;
  forageSpot: (spotId: string) => boolean;
  plantGardenSeed: (plotIndex: number, seedId: GardenSeedId) => boolean;
  waterGardenPlot: (plotIndex: number) => boolean;
  harvestGardenPlot: (plotIndex: number) => boolean;
  unlockIslet: (isletId: IsletId) => boolean;
  craftCafeTreat: (recipeId: string) => boolean;
  startFishing: () => void;
  setFishingPhase: (phase: FishingPhase) => void;
  reelFish: () => FishItem | null;
  cancelFishing: () => void;
  triggerCoupleInteraction: (kind: CoupleInteractionType) => void;
  setWeatherMode: (mode: WeatherMode) => void;
  setTimeOfDayMode: (mode: TimeOfDayMode) => void;
  setGardenOpen: (open: boolean) => void;
  setCafeOpen: (open: boolean) => void;
  setPhotoMode: (open: boolean) => void;

  // Phase 9 Outdoor Decor & Mystery Island Voyage actions
  setOutdoorDecorOpen: (open: boolean) => void;
  setSelectedOutdoorSlot: (slot: OutdoorSlotId | null) => void;
  setMysteryModalOpen: (open: boolean) => void;
  buyOutdoorDecor: (itemId: string) => boolean;
  placeOutdoorDecor: (slot: OutdoorSlotId, itemId: string) => void;
  removeOutdoorDecor: (slot: OutdoorSlotId) => void;
  sailToMysteryIsland: (reroll?: boolean) => boolean;
  returnHomeFromMystery: () => void;
  forageMysterySpot: (idx: number) => boolean;
  openMysteryChest: () => boolean;

  dismissToast: () => void;
  resetAllProgress: () => Promise<void>;
}

let activeAdapter: SyncAdapter = defaultSyncAdapter;
let unsubscribeRemote: (() => void) | null = null;
let unsubscribeAuth: (() => void) | null = null;
let activeUserId: string | null = null;
let inFlightBootstrap: { userId: string; promise: Promise<boolean> } | null = null;
let sessionEpoch = 0;
let toastSeq = 1;
let speechBubbleSeq = 1;
const inFlightCompletions = new Set<string>();

const EMOTE_BUBBLE_TEXT: Record<HangoutEmote, string> = {
  wave: '👋',
  heart: '❤️',
  jump: '✨',
  chill: '☕',
};

const COUPLE_INTERACTION_META: Record<
  CoupleInteractionType,
  { bubble: string; toast: string; emote: HangoutEmote }
> = {
  hug: { bubble: '🤗 Cozy Hug!', toast: 'Shared a warm cozy hug! 🤗', emote: 'heart' },
  'high-five': { bubble: '🐾 High-Five!', toast: 'Cozy high-five! 🐾', emote: 'jump' },
  'share-tea': { bubble: '☕ Tea Together!', toast: 'Shared a warm cup of tea! ☕', emote: 'chill' },
};

const IDLE_FISHING_STATE: FishingState = {
  phase: 'idle',
  lastCatch: null,
  coopBonus: false,
};

const VALID_EMOTES = new Set<HangoutEmote>(['wave', 'heart', 'jump', 'chill']);
const VALID_TIME_OF_DAY_MODES = new Set<TimeOfDayMode>([
  'auto',
  'dawn',
  'day',
  'sunset',
  'night',
]);

function addItemToBag(bagItems: BagItem[], item: Omit<BagItem, 'count'>): BagItem[] {
  const existing = bagItems.find((entry) => entry.id === item.id);
  if (existing) {
    return bagItems.map((entry) =>
      entry.id === item.id ? { ...entry, count: entry.count + 1 } : entry
    );
  }
  return [...bagItems, { ...item, count: 1 }];
}

function getActivePersonaRole(state: {
  syncMode: SyncMode;
  userRole: RoomRole;
  localPersonaRole: RoomRole;
}): RoomRole {
  return state.syncMode === 'supabase' ? state.userRole : state.localPersonaRole;
}

function createDefaultPeerPresence(peerRole: RoomRole, partnerName: string): PeerPresenceState {
  return {
    role: peerRole,
    name: peerRole === 'partner' ? partnerName : 'Cloud-Pup',
    online: false,
    sceneLocation: 'island',
    islandId: 'cloudberry-cove',
    position: [0.95, 0, -0.55],
    emote: null,
    emoteNonce: 0,
    lastSeenAt: 0,
    sitSpot: null,
    coupleInteraction: null,
    coupleNonce: 0,
  };
}

function sanitizeChatMessages(raw: unknown, partnerName: string): ChatMessage[] {
  if (!Array.isArray(raw)) {
    return createDefaultChatMessages(partnerName);
  }
  const clean: ChatMessage[] = [];
  const seenIds = new Set<string>();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const m = entry as Record<string, unknown>;
    if (typeof m.id !== 'string' || !m.id.trim() || seenIds.has(m.id)) continue;
    const text = typeof m.text === 'string' ? m.text.trim().slice(0, 160) : '';
    if (!text) continue;
    const senderRole: RoomRole = m.senderRole === 'partner' ? 'partner' : 'player';
    const senderName =
      typeof m.senderName === 'string' && m.senderName.trim()
        ? m.senderName.trim().slice(0, 24)
        : senderRole === 'partner'
          ? partnerName
          : 'Cloud-Pup';
    const emote: HangoutEmote | null =
      typeof m.emote === 'string' && VALID_EMOTES.has(m.emote as HangoutEmote)
        ? (m.emote as HangoutEmote)
        : null;
    const createdAt =
      typeof m.createdAt === 'number' && Number.isFinite(m.createdAt) ? m.createdAt : Date.now();
    seenIds.add(m.id);
    clean.push({
      id: m.id,
      senderRole,
      senderName,
      text,
      emote,
      createdAt,
    });
  }
  return clean.length > 0 ? clean.slice(-80) : createDefaultChatMessages(partnerName);
}

const VALID_ISLAND_IDS = new Set<IslandId>(ISLANDS.map((i) => i.id));
const LEGACY_ISLAND_MAP: Record<string, IslandId> = {
  'cloudberry-cove': 'cloudberry-cove',
  'peach-blossom-bay': 'starlight-lagoon',
  'mint-macaron-meadow': 'matcha-meadow',
  'starlight-lagoon': 'starlight-lagoon',
  'matcha-meadow': 'matcha-meadow',
};

const VALID_PIECE_MAP = new Map(OUTFIT_CATALOG.map((p) => [p.id, p]));
const LEGACY_OUTFIT_ID_MAP: Record<string, string> = {
  'hat-berry-beret': 'cloud-post-hat',
  'top-cream-vest': 'cloud-post-top',
  'acc-cloud-bow': 'rose-atelier-accessory',
  'shoes-sky-slippers': 'cloud-post-bottom',
  'hat-sailor-cap': 'little-sailor-hat',
  'top-sailor-collar': 'little-sailor-top',
  'acc-star-pack': 'cloud-post-accessory',
  'shoes-breeze-boots': 'little-sailor-bottom',
  'hat-moon-halo': 'sky-prince-hat',
  'top-lavender-cape': 'sky-prince-top',
  'acc-fairy-wings': 'sky-prince-accessory',
  'shoes-twinkle-loafers': 'lullaby-bottom',
};

const OUTFIT_SLOTS: OutfitSlot[] = ['hat', 'top', 'bottom', 'accessory'];
const VALID_FURNITURE_MAP = new Map(FURNITURE_CATALOG.map((item) => [item.id, item]));
const VALID_ROTATIONS = new Set<0 | 90 | 180 | 270>([0, 90, 180, 270]);

function sanitizeCottageState(raw: unknown): CottageState {
  if (!raw || typeof raw !== 'object') {
    return createDefaultCottageState();
  }
  const src = raw as Record<string, unknown>;
  const unlockedSet = new Set<string>(STARTER_FURNITURE_IDS);
  if (Array.isArray(src.unlockedFurnitureIds)) {
    for (const id of src.unlockedFurnitureIds) {
      if (typeof id === 'string' && VALID_FURNITURE_MAP.has(id)) {
        unlockedSet.add(id);
      }
    }
  }

  const placed: Partial<Record<CottageSlotId, PlacedFurniture>> = {};
  const rawPlaced =
    src.placed && typeof src.placed === 'object'
      ? (src.placed as Record<string, unknown>)
      : null;

  if (rawPlaced) {
    for (const slot of COTTAGE_SLOTS) {
      const entry = rawPlaced[slot.id];
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Record<string, unknown>;
      const itemId = typeof obj.itemId === 'string' ? obj.itemId : null;
      if (!itemId) continue;
      const item = VALID_FURNITURE_MAP.get(itemId);
      if (!item || !unlockedSet.has(itemId) || !canPlaceInSlot(item, slot.id)) continue;
      const rawRot = obj.rotation;
      const rotation: 0 | 90 | 180 | 270 =
        typeof rawRot === 'number' && VALID_ROTATIONS.has(rawRot as 0 | 90 | 180 | 270)
          ? (rawRot as 0 | 90 | 180 | 270)
          : 0;
      placed[slot.id] = { itemId, rotation };
    }
  }

  return {
    placed,
    unlockedFurnitureIds: Array.from(unlockedSet),
    lampOn: typeof src.lampOn === 'boolean' ? src.lampOn : true,
  };
}

function sanitizeMailboxMessages(raw: unknown): MailboxMessage[] {
  if (!Array.isArray(raw)) {
    return createDefaultMailboxMessages();
  }
  const clean: MailboxMessage[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const m = entry as Record<string, unknown>;
    if (typeof m.id !== 'string' || !m.id.trim()) continue;
    const note = typeof m.note === 'string' ? m.note.trim().slice(0, 200) : '';
    const fromName =
      typeof m.fromName === 'string' && m.fromName.trim()
        ? m.fromName.trim().slice(0, 24)
        : 'Cloud Post';
    const pearlsGift =
      typeof m.pearlsGift === 'number' && Number.isFinite(m.pearlsGift) && m.pearlsGift >= 0
        ? Math.round(m.pearlsGift)
        : 0;
    const furnitureGiftId =
      typeof m.furnitureGiftId === 'string' && VALID_FURNITURE_MAP.has(m.furnitureGiftId)
        ? m.furnitureGiftId
        : null;
    const createdAt =
      typeof m.createdAt === 'number' && Number.isFinite(m.createdAt) ? m.createdAt : Date.now();
    const fromRole: RoomRole | undefined =
      m.fromRole === 'partner' || m.fromRole === 'player' ? m.fromRole : undefined;
    const toRole: QuestAssignee | undefined =
      m.toRole === 'partner' || m.toRole === 'player' || m.toRole === 'both'
        ? m.toRole
        : undefined;
    clean.push({
      id: m.id,
      fromName,
      ...(fromRole ? { fromRole } : {}),
      ...(toRole ? { toRole } : {}),
      note,
      pearlsGift,
      furnitureGiftId,
      createdAt,
      claimed: Boolean(m.claimed),
    });
  }
  return clean;
}

function createQuestId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // RFC 4122 v4 fallback for environments without crypto.randomUUID
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getViewModeFromUrl(): ViewMode {
  if (typeof window === 'undefined') return 'island';
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const hash = window.location.hash;
  if (pathname === '/partner' || hash === '#/partner') {
    return 'partner';
  }
  return 'island';
}

function syncUrlToViewMode(mode: ViewMode): void {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  const protocol = window.location.protocol;
  if (protocol !== 'http:' && protocol !== 'https:') return;

  try {
    const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
    const currentHash = window.location.hash;

    if (mode === 'partner') {
      if (currentPath !== '/partner' || currentHash) {
        window.history.replaceState(null, '', '/partner');
      }
    } else if (currentPath === '/partner' || currentHash === '#/partner') {
      window.history.replaceState(null, '', '/');
    }
  } catch {
    // Ignore history API restrictions in embedded/sandboxed frames
  }
}

function mapIslandId(raw: unknown): IslandId {
  if (typeof raw !== 'string') return 'cloudberry-cove';
  if (VALID_ISLAND_IDS.has(raw as IslandId)) return raw as IslandId;
  return LEGACY_ISLAND_MAP[raw] ?? 'cloudberry-cove';
}

function mapOutfitPieceId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  if (VALID_PIECE_MAP.has(raw)) return raw;
  const mapped = LEGACY_OUTFIT_ID_MAP[raw];
  return mapped && VALID_PIECE_MAP.has(mapped) ? mapped : null;
}

function sanitizePlayerStateFields(src: Record<string, unknown>) {
  const defaults = createInitialPersistedState();

  const rawUnlockedIslands = Array.isArray(src.unlockedIslandIds) ? src.unlockedIslandIds : [];
  const unlockedIslandSet = new Set<IslandId>(['cloudberry-cove']);
  for (const id of rawUnlockedIslands) {
    unlockedIslandSet.add(mapIslandId(id));
  }
  const activeIslandCandidate = mapIslandId(src.activeIslandId);
  const activeIslandId: IslandId = unlockedIslandSet.has(activeIslandCandidate)
    ? activeIslandCandidate
    : 'cloudberry-cove';

  const rawUnlockedOutfits = Array.isArray(src.unlockedOutfitIds) ? src.unlockedOutfitIds : [];
  const unlockedOutfitSet = new Set<string>(['cloud-post-hat', 'cloud-post-top']);
  for (const id of rawUnlockedOutfits) {
    const mapped = mapOutfitPieceId(id);
    if (mapped) unlockedOutfitSet.add(mapped);
  }

  const sanitizeEquipped = (
    rawVal: unknown,
    fallback?: EquippedOutfit
  ): EquippedOutfit => {
    if (!rawVal || typeof rawVal !== 'object') {
      if (fallback) {
        return { ...fallback };
      }
      return { hat: null, top: null, bottom: null, accessory: null };
    }
    const rawObj = rawVal as Record<string, unknown>;
    const result: EquippedOutfit = {
      hat: null,
      top: null,
      bottom: null,
      accessory: null,
    };

    for (const slot of OUTFIT_SLOTS) {
      const rawSlotVal =
        slot === 'bottom' ? (rawObj.bottom ?? rawObj.shoes) : rawObj[slot];
      const mappedId = mapOutfitPieceId(rawSlotVal);
      if (mappedId) {
        const piece = VALID_PIECE_MAP.get(mappedId);
        if (piece && piece.slot === slot && unlockedOutfitSet.has(mappedId)) {
          result[slot] = mappedId;
        }
      }
    }
    return result;
  };

  const equippedOutfit = sanitizeEquipped(src.equippedOutfit);
  const partnerEquippedOutfit = sanitizeEquipped(
    src.partnerEquippedOutfit,
    DEFAULT_PARTNER_EQUIPPED_OUTFIT
  );

  const num = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback;

  return {
    stars: num(src.stars, defaults.stars),
    pearls: num(src.pearls, defaults.pearls),
    level: Math.max(1, num(src.level, defaults.level)),
    hearts: Math.min(5, num(src.hearts, defaults.hearts)),
    dailyCycleProgress: Math.max(
      1,
      Math.min(3, num(src.dailyCycleProgress, defaults.dailyCycleProgress))
    ),
    totalCompleted: num(src.totalCompleted, defaults.totalCompleted),
    activeIslandId,
    unlockedIslandIds: Array.from(unlockedIslandSet),
    unlockedOutfitIds: Array.from(unlockedOutfitSet),
    equippedOutfit,
    partnerEquippedOutfit,
    bagItems: Array.isArray(src.bagItems)
      ? (src.bagItems as PersistedGameState['bagItems'])
      : defaults.bagItems,
    cottageState: sanitizeCottageState(src.cottageState),
    mailboxMessages: sanitizeMailboxMessages(src.mailboxMessages),
    worldState: sanitizeWorldState(src.worldState),
    partnerMode: typeof src.partnerMode === 'boolean' ? src.partnerMode : defaults.partnerMode,
    partnerName:
      typeof src.partnerName === 'string' && src.partnerName.trim()
        ? src.partnerName.trim().slice(0, 18)
        : defaults.partnerName,
    updatedAt: typeof src.updatedAt === 'number' ? src.updatedAt : Date.now(),
  };
}

function migratePersistedState(raw: unknown): PersistedGameState {
  const defaults = createInitialPersistedState();
  if (!raw || typeof raw !== 'object') return defaults;

  const src = raw as Record<string, unknown>;
  const fields = sanitizePlayerStateFields(src);

  return {
    version: 5,
    ...fields,
    quests:
      Array.isArray(src.quests) && src.quests.length > 0
        ? (src.quests as Quest[])
        : defaults.quests,
    chatMessages: sanitizeChatMessages(src.chatMessages, fields.partnerName),
    soundEnabled:
      typeof src.soundEnabled === 'boolean' ? src.soundEnabled : defaults.soundEnabled,
  };
}

function extractPersisted(state: GameStore): PersistedGameState {
  return {
    version: 5,
    stars: state.stars,
    pearls: state.pearls,
    level: state.level,
    hearts: state.hearts,
    dailyCycleProgress: state.dailyCycleProgress,
    totalCompleted: state.totalCompleted,
    quests: state.quests,
    activeIslandId: state.activeIslandId,
    unlockedIslandIds: state.unlockedIslandIds,
    unlockedOutfitIds: state.unlockedOutfitIds,
    equippedOutfit: state.equippedOutfit,
    partnerEquippedOutfit: state.partnerEquippedOutfit,
    bagItems: state.bagItems,
    cottageState: state.cottageState,
    mailboxMessages: state.mailboxMessages,
    chatMessages: state.chatMessages,
    worldState: state.worldState,
    partnerMode: state.partnerMode,
    partnerName: state.partnerName,
    soundEnabled: state.soundEnabled,
    updatedAt: Date.now(),
  };
}

function persistLocal(state: GameStore): void {
  if (state.syncMode !== 'local') return;
  void activeAdapter.save(extractPersisted(state));
}

function getCloudContext(
  state: GameStore
): { adapter: CloudSyncAdapter; roomId: string } | null {
  if (state.syncMode !== 'supabase' || !state.roomId || !isCloudSyncAdapter(activeAdapter)) {
    return null;
  }
  return { adapter: activeAdapter, roomId: state.roomId };
}

function upsertQuestList(quests: Quest[], incoming: Quest): Quest[] {
  const idx = quests.findIndex((q) => q.id === incoming.id);
  if (idx >= 0) {
    const next = quests.slice();
    next[idx] = incoming;
    return next;
  }
  return [incoming, ...quests];
}

function clampReward(value: number, max = 500): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(max, Math.round(value)));
}

export function isMailboxMessageForRole(msg: MailboxMessage, role: RoomRole): boolean {
  return !msg.toRole || msg.toRole === 'both' || msg.toRole === role;
}

export function canRoleCompleteQuest(quest: Quest, role: RoomRole): boolean {
  return !quest.assignedTo || quest.assignedTo === 'both' || quest.assignedTo === role;
}

function canRoleManageQuest(quest: Quest, role: RoomRole): boolean {
  if (quest.createdBy) {
    return quest.createdBy === role;
  }
  return canRoleCompleteQuest(quest, role);
}

export function getVisibleQuests(
  quests: Quest[],
  partnerMode: boolean,
  activeRole?: RoomRole
): Quest[] {
  return quests.filter((q) => {
    if (!partnerMode && q.partnerOnly) return false;
    if (activeRole && !canRoleCompleteQuest(q, activeRole)) {
      return false;
    }
    return true;
  });
}

export function getActiveQuest(
  quests: Quest[],
  partnerMode: boolean,
  activeRole?: RoomRole
): Quest | null {
  const visible = getVisibleQuests(quests, partnerMode, activeRole);
  const pending = visible.find((q) => !q.completed && !q.passed);
  if (pending) return pending;
  const passedOnly = visible.find((q) => !q.completed);
  return passedOnly ?? null;
}

const AUDIO_PREFS_KEY = 'cloudberry_audio_prefs_v1';
const TIME_OF_DAY_PREF_KEY = 'cloudberry_tod_mode_v1';
const UI_PREFS_KEY = 'cloudberry_ui_prefs_v1';

interface LocalUiPrefs {
  questCardCollapsed: boolean;
}

function loadLocalUiPrefs(): LocalUiPrefs {
  const defaults: LocalUiPrefs = { questCardCollapsed: false };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<LocalUiPrefs>;
    return {
      questCardCollapsed:
        typeof parsed.questCardCollapsed === 'boolean'
          ? parsed.questCardCollapsed
          : defaults.questCardCollapsed,
    };
  } catch {
    return defaults;
  }
}

function saveLocalUiPrefs(prefs: LocalUiPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore Safari private browsing restrictions
  }
}

function loadLocalTimeOfDayMode(): TimeOfDayMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(TIME_OF_DAY_PREF_KEY);
    if (raw && VALID_TIME_OF_DAY_MODES.has(raw as TimeOfDayMode)) {
      return raw as TimeOfDayMode;
    }
    return 'auto';
  } catch {
    return 'auto';
  }
}

function saveLocalTimeOfDayMode(mode: TimeOfDayMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(TIME_OF_DAY_PREF_KEY, mode);
  } catch {
    // Ignore Safari private browsing restrictions
  }
}

interface LocalAudioPrefs {
  musicEnabled: boolean;
  ambientEnabled: boolean;
  musicVolume: number;
  ambientVolume: number;
}

function loadLocalAudioPrefs(): LocalAudioPrefs {
  const defaults: LocalAudioPrefs = {
    musicEnabled: true,
    ambientEnabled: true,
    musicVolume: 0.55,
    ambientVolume: 0.45,
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<LocalAudioPrefs>;
    return {
      musicEnabled: typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : defaults.musicEnabled,
      ambientEnabled:
        typeof parsed.ambientEnabled === 'boolean' ? parsed.ambientEnabled : defaults.ambientEnabled,
      musicVolume:
        typeof parsed.musicVolume === 'number' && Number.isFinite(parsed.musicVolume)
          ? Math.max(0, Math.min(1, parsed.musicVolume))
          : defaults.musicVolume,
      ambientVolume:
        typeof parsed.ambientVolume === 'number' && Number.isFinite(parsed.ambientVolume)
          ? Math.max(0, Math.min(1, parsed.ambientVolume))
          : defaults.ambientVolume,
    };
  } catch {
    return defaults;
  }
}

function saveLocalAudioPrefs(prefs: LocalAudioPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore Safari private browsing restrictions
  }
}

const initialAudioPrefs = loadLocalAudioPrefs();
const initialTimeOfDayMode = loadLocalTimeOfDayMode();
const initialUiPrefs = loadLocalUiPrefs();
const initial = createInitialPersistedState();
const initialConfiguredSupabase = isSupabaseConfigured();

export const useGameStore = create<GameStore>((set, get) => {
  const pushToast = (message: string, starsDelta?: number, pearlsDelta?: number): RewardToast => ({
    id: ++toastSeq,
    message,
    starsDelta,
    pearlsDelta,
  });

  const applyPlayerStateSnapshot = (snapshot: PlayerStateSnapshot) => {
    const clean = sanitizePlayerStateFields(snapshot as unknown as Record<string, unknown>);
    set((prev) => ({
      ...prev,
      ...clean,
      peerPresence:
        prev.peerPresence.role === 'partner'
          ? { ...prev.peerPresence, name: clean.partnerName }
          : prev.peerPresence,
    }));
  };

  const publishLocalHangout = (
    override?: {
      sceneLocation?: SceneLocation;
      islandId?: IslandId;
      position?: [number, number, number];
      emote?: HangoutEmote | null;
      emoteNonce?: number;
      sitSpot?: SitSpotId | null;
      coupleInteraction?: CoupleInteractionType | null;
      coupleNonce?: number;
    },
    alsoTrackPresence = false
  ) => {
    const state = get();
    const cloud = getCloudContext(state);
    if (!cloud) return;

    const role = getActivePersonaRole(state);
    const name = role === 'partner' ? state.partnerName : 'Cloud-Pup';
    const sceneLocation = override?.sceneLocation ?? state.sceneLocation;
    const islandId = override?.islandId ?? state.activeIslandId;
    const position = override?.position ?? state.avatarTarget;
    const sitSpot = override?.sitSpot !== undefined ? override.sitSpot : state.localSitSpot;

    void cloud.adapter.broadcastHangout({
      role,
      name,
      sceneLocation,
      islandId,
      position,
      sitSpot,
      emote: override?.emote ?? null,
      emoteNonce: override?.emoteNonce,
      coupleInteraction: override?.coupleInteraction ?? null,
      coupleNonce: override?.coupleNonce,
    });

    if (alsoTrackPresence) {
      void cloud.adapter.trackPresence({
        role,
        name,
        sceneLocation,
        islandId,
        position,
        sitSpot,
      });
    }
  };

  const bootstrapCloudSession = (
    adapter: CloudSyncAdapter,
    session: AuthSessionInfo
  ): Promise<boolean> => {
    // Deduplicate concurrent bootstrap calls for the same user (e.g. signIn + onAuthStateChange)
    if (inFlightBootstrap && inFlightBootstrap.userId === session.userId) {
      return inFlightBootstrap.promise;
    }

    // Already bootstrapped & subscribed for this user
    const current = get();
    if (
      activeUserId === session.userId &&
      current.authStatus === 'authenticated' &&
      current.roomId &&
      unsubscribeRemote
    ) {
      return Promise.resolve(true);
    }

    const epoch = sessionEpoch;
    const bootstrapPromise = (async (): Promise<boolean> => {
      const membership = await adapter.fetchRoomMembership(session.userId);
      if (epoch !== sessionEpoch || activeAdapter !== adapter) {
        return false;
      }

      if (!membership) {
        if (unsubscribeRemote) {
          unsubscribeRemote();
          unsubscribeRemote = null;
        }
        await adapter.unsubscribeFromRoom();
        activeUserId = null;
        set({
          authStatus: 'unauthenticated',
          authError: 'No Cloudberry Cove room is linked to this account yet.',
          userEmail: session.email,
          roomId: null,
          realtimeConnected: false,
          hydrated: true,
        });
        return false;
      }

      const { playerState, quests, chatMessages } = await adapter.hydrateRoom(membership.roomId);
      if (epoch !== sessionEpoch || activeAdapter !== adapter) {
        return false;
      }

      const sanitizedState = playerState
        ? sanitizePlayerStateFields(playerState as unknown as Record<string, unknown>)
        : null;

      // Partner lands directly on the live 3D island unless URL explicitly requests /partner
      const urlMode = getViewModeFromUrl();
      const resolvedViewMode: ViewMode = urlMode;
      syncUrlToViewMode(resolvedViewMode);

      const resolvedPartnerName = sanitizedState?.partnerName ?? get().partnerName;
      const peerRole: RoomRole = membership.role === 'partner' ? 'player' : 'partner';
      const resolvedChatMessages =
        chatMessages.length > 0 ? chatMessages : createDefaultChatMessages(resolvedPartnerName);

      activeUserId = session.userId;
      set((prev) => ({
        ...prev,
        ...(sanitizedState ?? {}),
        quests,
        chatMessages: resolvedChatMessages,
        unreadChatCount: 0,
        syncMode: 'supabase',
        authStatus: 'authenticated',
        authError: null,
        userEmail: session.email,
        roomId: membership.roomId,
        userRole: membership.role,
        localPersonaRole: membership.role,
        peerPresence: createDefaultPeerPresence(peerRole, resolvedPartnerName),
        speechBubbles: { player: null, partner: null },
        viewMode: resolvedViewMode,
        hydrated: true,
      }));

      const nextUnsubscribe = await adapter.subscribeToRoom(membership.roomId, {
        onQuestUpsert: (quest) => {
          set((prev) => ({
            quests: upsertQuestList(prev.quests, quest),
            updatedAt: Date.now(),
          }));
        },
        onQuestDelete: (questId) => {
          set((prev) => ({
            quests: prev.quests.filter((q) => q.id !== questId),
            updatedAt: Date.now(),
          }));
        },
        onPlayerStateChange: (snapshot) => {
          applyPlayerStateSnapshot(snapshot);
        },
        onChatMessage: (message) => {
          set((prev) => {
            if (prev.chatMessages.some((m) => m.id === message.id)) {
              return prev;
            }
            const activeRole = getActivePersonaRole(prev);
            const isFromPeer = message.senderRole !== activeRole;
            const now = Date.now();
            const nextChatMessages = [...prev.chatMessages, message].slice(-80);
            const nextSpeechBubbles = isFromPeer
              ? {
                  ...prev.speechBubbles,
                  [message.senderRole]: {
                    text: message.text,
                    emote: message.emote ?? null,
                    expiresAt: now + 6500,
                    nonce: ++speechBubbleSeq,
                  },
                }
              : prev.speechBubbles;
            return {
              chatMessages: nextChatMessages,
              unreadChatCount:
                isFromPeer && !prev.chatOpen ? prev.unreadChatCount + 1 : prev.unreadChatCount,
              speechBubbles: nextSpeechBubbles,
              peerPresence: isFromPeer
                ? {
                    ...prev.peerPresence,
                    name: message.senderName || prev.peerPresence.name,
                    lastSeenAt: now,
                  }
                : prev.peerPresence,
              updatedAt: now,
            };
          });
        },
        onPeerBroadcast: (payload) => {
          set((prev) => {
            const activeRole = getActivePersonaRole(prev);
            if (payload.role === activeRole) return prev;
            const now = Date.now();
            const hasNewEmote =
              Boolean(payload.emote) &&
              typeof payload.emoteNonce === 'number' &&
              payload.emoteNonce !== prev.peerPresence.emoteNonce;
            const nextEmote = hasNewEmote ? (payload.emote ?? null) : prev.peerPresence.emote;
            const nextEmoteNonce = hasNewEmote
              ? (payload.emoteNonce as number)
              : prev.peerPresence.emoteNonce;

            const hasNewCouple =
              Boolean(payload.coupleInteraction) &&
              typeof payload.coupleNonce === 'number' &&
              payload.coupleNonce !== (prev.peerPresence.coupleNonce ?? 0);
            const nextCoupleInteraction = hasNewCouple
              ? (payload.coupleInteraction ?? null)
              : (prev.peerPresence.coupleInteraction ?? null);
            const nextCoupleNonce = hasNewCouple
              ? (payload.coupleNonce as number)
              : (prev.peerPresence.coupleNonce ?? 0);

            const nextSitSpot =
              payload.sitSpot !== undefined
                ? payload.sitSpot
                : (prev.peerPresence.sitSpot ?? null);

            let nextSpeechBubbles = prev.speechBubbles;
            if (hasNewCouple && payload.coupleInteraction) {
              const meta = COUPLE_INTERACTION_META[payload.coupleInteraction];
              nextSpeechBubbles = {
                ...prev.speechBubbles,
                [payload.role]: {
                  text: meta.bubble,
                  emote: meta.emote,
                  expiresAt: now + 3800,
                  nonce: ++speechBubbleSeq,
                },
              };
            } else if (hasNewEmote && payload.emote) {
              nextSpeechBubbles = {
                ...prev.speechBubbles,
                [payload.role]: {
                  text: EMOTE_BUBBLE_TEXT[payload.emote],
                  emote: payload.emote,
                  expiresAt: now + 3500,
                  nonce: ++speechBubbleSeq,
                },
              };
            }

            return {
              peerPresence: {
                role: payload.role,
                name:
                  payload.name || (payload.role === 'partner' ? prev.partnerName : 'Cloud-Pup'),
                online: true,
                sceneLocation: payload.sceneLocation,
                islandId: payload.islandId,
                position: payload.position,
                emote: nextEmote,
                emoteNonce: nextEmoteNonce,
                lastSeenAt: now,
                sitSpot: nextSitSpot,
                coupleInteraction: nextCoupleInteraction,
                coupleNonce: nextCoupleNonce,
              },
              speechBubbles: nextSpeechBubbles,
            };
          });
        },
        onPresenceSync: (members) => {
          set((prev) => {
            const activeRole = getActivePersonaRole(prev);
            const peer = members.find((m) => m.role !== activeRole);
            if (!peer) {
              return {
                peerPresence: {
                  ...prev.peerPresence,
                  online: false,
                },
              };
            }
            return {
              peerPresence: {
                ...prev.peerPresence,
                role: peer.role,
                name: peer.name || (peer.role === 'partner' ? prev.partnerName : 'Cloud-Pup'),
                online: true,
                sceneLocation: peer.sceneLocation,
                islandId: peer.islandId,
                position: peer.position,
                sitSpot:
                  peer.sitSpot !== undefined
                    ? peer.sitSpot
                    : (prev.peerPresence.sitSpot ?? null),
                lastSeenAt: Date.now(),
              },
            };
          });
        },
        onConnectionChange: (connected) => {
          set({ realtimeConnected: connected });
          if (connected) {
            const currentState = get();
            const localRole = getActivePersonaRole(currentState);
            void adapter.trackPresence({
              role: localRole,
              name: localRole === 'partner' ? currentState.partnerName : 'Cloud-Pup',
              sceneLocation: currentState.sceneLocation,
              islandId: currentState.activeIslandId,
              position: currentState.avatarTarget,
              sitSpot: currentState.localSitSpot,
            });
          }
        },
      });

      if (epoch !== sessionEpoch || activeAdapter !== adapter) {
        nextUnsubscribe();
        return false;
      }

      unsubscribeRemote = nextUnsubscribe;
      return true;
    })().finally(() => {
      if (inFlightBootstrap?.promise === bootstrapPromise) {
        inFlightBootstrap = null;
      }
    });

    inFlightBootstrap = { userId: session.userId, promise: bootstrapPromise };
    return bootstrapPromise;
  };

  const syncPlayerPatchWithRollback = (
    patch: PlayerStatePatch,
    rollbackState: Partial<GameStore>,
    errorMessage: string
  ) => {
    const cloud = getCloudContext(get());
    if (!cloud) {
      persistLocal(get());
      return;
    }

    void cloud.adapter.updatePlayerState(cloud.roomId, patch).catch(() => {
      set({
        ...rollbackState,
        toast: pushToast(errorMessage),
      });
    });
  };

  return {
    ...initial,
    syncMode: initialConfiguredSupabase ? 'supabase' : 'local',
    authStatus: initialConfiguredSupabase ? 'loading' : 'offline',
    authError: null,
    userEmail: null,
    roomId: null,
    userRole: 'player',
    viewMode: getViewModeFromUrl(),
    realtimeConnected: false,

    musicEnabled: initialAudioPrefs.musicEnabled,
    ambientEnabled: initialAudioPrefs.ambientEnabled,
    musicVolume: initialAudioPrefs.musicVolume,
    ambientVolume: initialAudioPrefs.ambientVolume,

    chatOpen: false,
    unreadChatCount: 0,
    localPersonaRole: 'player',
    peerPresence: createDefaultPeerPresence('partner', initial.partnerName),
    speechBubbles: { player: null, partner: null },
    localEmote: null,
    localEmoteNonce: 0,

    timeOfDayMode: initialTimeOfDayMode,
    localSitSpot: null,
    localCoupleInteraction: null,
    localCoupleNonce: 0,
    fishing: { ...IDLE_FISHING_STATE },
    gardenOpen: false,
    cafeOpen: false,
    photoMode: false,

    outdoorDecorOpen: false,
    selectedOutdoorSlot: null,
    mysteryModalOpen: false,

    hydrated: false,
    activeTab: 'explore',
    exploreMinimized: false,
    uiHidden: false,
    questCardCollapsed: initialUiPrefs.questCardCollapsed,
    cameraResetNonce: 0,
    settingsOpen: false,
    islandPickerOpen: false,
    sceneLocation: 'island',
    decorateMode: false,
    selectedCottageSlot: null,
    mailboxOpen: false,
    avatarTarget: [0, 0, 1.35],
    walkMarker: null,
    celebrateNonce: 0,
    confettiNonce: 0,
    eatNonce: 0,
    toast: null,

    hydrate: async (adapterArg) => {
      const adapter = adapterArg ?? createSyncAdapter();
      sessionEpoch += 1;
      inFlightBootstrap = null;
      activeUserId = null;
      activeAdapter = adapter;

      if (unsubscribeRemote) {
        unsubscribeRemote();
        unsubscribeRemote = null;
      }
      if (unsubscribeAuth) {
        unsubscribeAuth();
        unsubscribeAuth = null;
      }

      if (isCloudSyncAdapter(adapter)) {
        await adapter.unsubscribeFromRoom();
        set({
          syncMode: 'supabase',
          authStatus: 'loading',
          authError: null,
          realtimeConnected: false,
          viewMode: getViewModeFromUrl(),
        });

        unsubscribeAuth = adapter.onAuthStateChange((session) => {
          if (!session) {
            sessionEpoch += 1;
            inFlightBootstrap = null;
            activeUserId = null;
            if (unsubscribeRemote) {
              unsubscribeRemote();
              unsubscribeRemote = null;
            }
            void adapter.unsubscribeFromRoom();
            set({
              authStatus: 'unauthenticated',
              userEmail: null,
              roomId: null,
              userRole: 'player',
              localPersonaRole: 'player',
              chatOpen: false,
              unreadChatCount: 0,
              peerPresence: createDefaultPeerPresence('partner', get().partnerName),
              speechBubbles: { player: null, partner: null },
              realtimeConnected: false,
              hydrated: true,
            });
            return;
          }

          void bootstrapCloudSession(adapter, session).catch((err: unknown) => {
            const msg = err instanceof Error ? err.message : 'Unable to load your island room.';
            set({
              authStatus: 'unauthenticated',
              authError: msg,
              realtimeConnected: false,
              hydrated: true,
            });
          });
        });

        try {
          const session = await adapter.getSession();
          if (session) {
            await bootstrapCloudSession(adapter, session);
          } else {
            set({
              authStatus: 'unauthenticated',
              userEmail: null,
              roomId: null,
              realtimeConnected: false,
              hydrated: true,
            });
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Could not restore session.';
          set({
            authStatus: 'unauthenticated',
            authError: msg,
            realtimeConnected: false,
            hydrated: true,
          });
        }
        return;
      }

      // Offline LocalAdapter path
      set({
        syncMode: 'local',
        authStatus: 'offline',
        authError: null,
        userEmail: null,
        roomId: null,
        realtimeConnected: false,
        viewMode: getViewModeFromUrl(),
      });

      const loaded = await adapter.load();
      if (loaded) {
        const migrated = migratePersistedState(loaded);
        set((prev) => ({
          ...prev,
          ...migrated,
          peerPresence:
            prev.peerPresence.role === 'partner'
              ? { ...prev.peerPresence, name: migrated.partnerName }
              : prev.peerPresence,
          hydrated: true,
        }));
        if (loaded.version !== 5) {
          persistLocal(get());
        }
      } else {
        set({ hydrated: true });
        persistLocal(get());
      }

      unsubscribeRemote = adapter.subscribe((remote) => {
        if (remote.updatedAt > get().updatedAt) {
          const migrated = migratePersistedState(remote);
          set((prev) => ({ ...prev, ...migrated }));
        }
      });
    },

    signIn: async (email, password) => {
      if (!isCloudSyncAdapter(activeAdapter)) {
        set({ authError: 'Supabase is not configured in this environment.' });
        return false;
      }

      const cleanEmail = email.trim();
      if (!cleanEmail || !password) {
        set({ authError: 'Please enter both your email and password.' });
        return false;
      }

      set({ authError: null });

      try {
        const { session, error } = await activeAdapter.signInWithPassword(cleanEmail, password);
        if (error || !session) {
          set({
            authStatus: 'unauthenticated',
            authError: error ?? 'Invalid email or password.',
          });
          return false;
        }

        const ok = await bootstrapCloudSession(activeAdapter, session);
        if (ok) {
          set({ toast: pushToast('Welcome back to Cloudberry Cove!') });
        }
        return ok;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Sign-in failed. Please try again.';
        set({ authStatus: 'unauthenticated', authError: msg });
        return false;
      }
    },

    signOut: async () => {
      sessionEpoch += 1;
      inFlightBootstrap = null;
      activeUserId = null;

      if (unsubscribeRemote) {
        unsubscribeRemote();
        unsubscribeRemote = null;
      }

      if (isCloudSyncAdapter(activeAdapter)) {
        try {
          await activeAdapter.signOut();
        } catch {
          await activeAdapter.unsubscribeFromRoom();
        }
        set({
          authStatus: 'unauthenticated',
          authError: null,
          userEmail: null,
          roomId: null,
          userRole: 'player',
          localPersonaRole: 'player',
          realtimeConnected: false,
          settingsOpen: false,
          islandPickerOpen: false,
          mailboxOpen: false,
          chatOpen: false,
          unreadChatCount: 0,
          peerPresence: createDefaultPeerPresence('partner', get().partnerName),
          speechBubbles: { player: null, partner: null },
          decorateMode: false,
          selectedCottageSlot: null,
          localSitSpot: null,
          localCoupleInteraction: null,
          localCoupleNonce: 0,
          fishing: { ...IDLE_FISHING_STATE },
          gardenOpen: false,
          cafeOpen: false,
          photoMode: false,
          outdoorDecorOpen: false,
          selectedOutdoorSlot: null,
          mysteryModalOpen: false,
          toast: pushToast('Signed out cleanly.'),
        });
        return;
      }

      set({
        settingsOpen: false,
        toast: pushToast('Running in LocalAdapter offline dev mode.'),
      });
    },

    setViewMode: (mode) => {
      syncUrlToViewMode(mode);
      set({
        viewMode: mode,
        settingsOpen: false,
        islandPickerOpen: false,
        mailboxOpen: false,
        chatOpen: false,
        gardenOpen: false,
        cafeOpen: false,
        photoMode: false,
        outdoorDecorOpen: false,
        mysteryModalOpen: false,
      });
    },

    setActiveTab: (tab) =>
      set((prev) => {
        const retappedExplore = tab === 'explore' && prev.activeTab === 'explore';
        const hadOverlayOpen =
          prev.chatOpen || prev.outdoorDecorOpen || prev.decorateMode;
        const nextExploreMinimized = retappedExplore
          ? hadOverlayOpen
            ? true
            : !prev.exploreMinimized
          : false;

        return {
          activeTab: tab,
          exploreMinimized: nextExploreMinimized,
          islandPickerOpen: false,
          settingsOpen: false,
          mailboxOpen: false,
          gardenOpen: false,
          cafeOpen: false,
          photoMode: false,
          outdoorDecorOpen: false,
          mysteryModalOpen: false,
          ...(retappedExplore || tab !== 'explore'
            ? { chatOpen: false, decorateMode: false }
            : {}),
        };
      }),

    setExploreMinimized: (minimized) => set({ exploreMinimized: minimized }),

    setUiHidden: (hidden) =>
      set({
        uiHidden: hidden,
        ...(hidden
          ? {
              islandPickerOpen: false,
              settingsOpen: false,
              mailboxOpen: false,
              gardenOpen: false,
              cafeOpen: false,
              chatOpen: false,
              decorateMode: false,
              outdoorDecorOpen: false,
              mysteryModalOpen: false,
            }
          : {}),
      }),

    toggleUiHidden: () => {
      const next = !get().uiHidden;
      get().setUiHidden(next);
    },

    toggleQuestCardCollapsed: () => {
      const next = !get().questCardCollapsed;
      saveLocalUiPrefs({ questCardCollapsed: next });
      set({ questCardCollapsed: next });
    },

    resetCamera: () =>
      set((prev) => ({
        cameraResetNonce: prev.cameraResetNonce + 1,
      })),

    setSettingsOpen: (open) =>
      set({
        settingsOpen: open,
        islandPickerOpen: false,
        mailboxOpen: false,
        ...(open
          ? {
              chatOpen: false,
              gardenOpen: false,
              cafeOpen: false,
              photoMode: false,
              outdoorDecorOpen: false,
              mysteryModalOpen: false,
            }
          : {}),
      }),

    setIslandPickerOpen: (open) =>
      set({
        islandPickerOpen: open,
        settingsOpen: false,
        mailboxOpen: false,
        ...(open
          ? {
              chatOpen: false,
              gardenOpen: false,
              cafeOpen: false,
              photoMode: false,
              outdoorDecorOpen: false,
              mysteryModalOpen: false,
            }
          : {}),
      }),

    setAvatarTarget: (target) => {
      set((prev) => ({
        avatarTarget: target,
        localSitSpot: null,
        walkMarker: {
          x: target[0],
          z: target[2],
          nonce: (prev.walkMarker?.nonce ?? 0) + 1,
        },
      }));
      publishLocalHangout({ position: target, sitSpot: null }, true);
    },

    togglePartnerMode: () => {
      const state = get();
      const nextMode = !state.partnerMode;
      const rollback = { partnerMode: state.partnerMode, updatedAt: state.updatedAt };

      set({
        partnerMode: nextMode,
        updatedAt: Date.now(),
        toast: pushToast(
          nextMode
            ? `Partner Mode on — co-op quests with ${state.partnerName}!`
            : 'Switched back to Solo Island Mode'
        ),
      });

      syncPlayerPatchWithRollback(
        { partnerMode: nextMode },
        rollback,
        'Could not update Partner Mode — restored previous setting.'
      );
    },

    setPartnerName: (name) => {
      const state = get();
      const trimmed = name.trim().slice(0, 18) || 'Mochi';
      const rollback = {
        partnerName: state.partnerName,
        peerPresence: state.peerPresence,
        updatedAt: state.updatedAt,
      };

      set({
        partnerName: trimmed,
        peerPresence:
          state.peerPresence.role === 'partner'
            ? { ...state.peerPresence, name: trimmed }
            : state.peerPresence,
        updatedAt: Date.now(),
      });

      syncPlayerPatchWithRollback(
        { partnerName: trimmed },
        rollback,
        'Could not save partner name — please try again.'
      );
    },

    toggleSound: () => {
      set((prev) => ({ soundEnabled: !prev.soundEnabled, updatedAt: Date.now() }));
      persistLocal(get());
    },

    toggleMusic: () => {
      const next = !get().musicEnabled;
      set({ musicEnabled: next });
      const s = get();
      saveLocalAudioPrefs({
        musicEnabled: s.musicEnabled,
        ambientEnabled: s.ambientEnabled,
        musicVolume: s.musicVolume,
        ambientVolume: s.ambientVolume,
      });
    },

    toggleAmbient: () => {
      const next = !get().ambientEnabled;
      set({ ambientEnabled: next });
      const s = get();
      saveLocalAudioPrefs({
        musicEnabled: s.musicEnabled,
        ambientEnabled: s.ambientEnabled,
        musicVolume: s.musicVolume,
        ambientVolume: s.ambientVolume,
      });
    },

    setMusicVolume: (volume) => {
      const clamped = Math.max(0, Math.min(1, volume));
      set({ musicVolume: clamped, musicEnabled: clamped > 0 ? true : get().musicEnabled });
      const s = get();
      saveLocalAudioPrefs({
        musicEnabled: s.musicEnabled,
        ambientEnabled: s.ambientEnabled,
        musicVolume: s.musicVolume,
        ambientVolume: s.ambientVolume,
      });
    },

    setAmbientVolume: (volume) => {
      const clamped = Math.max(0, Math.min(1, volume));
      set({ ambientVolume: clamped, ambientEnabled: clamped > 0 ? true : get().ambientEnabled });
      const s = get();
      saveLocalAudioPrefs({
        musicEnabled: s.musicEnabled,
        ambientEnabled: s.ambientEnabled,
        musicVolume: s.musicVolume,
        ambientVolume: s.ambientVolume,
      });
    },

    toggleAudioQuick: () => {
      const s = get();
      const anyPlaying = s.musicEnabled || s.ambientEnabled;
      const nextEnabled = !anyPlaying;
      set({
        musicEnabled: nextEnabled,
        ambientEnabled: nextEnabled,
        toast: pushToast(nextEnabled ? 'Chill music & island ambience on 🎵' : 'Audio muted'),
      });
      const updated = get();
      saveLocalAudioPrefs({
        musicEnabled: updated.musicEnabled,
        ambientEnabled: updated.ambientEnabled,
        musicVolume: updated.musicVolume,
        ambientVolume: updated.ambientVolume,
      });
    },

    completeQuest: (questId) => {
      if (inFlightCompletions.has(questId)) return;

      const state = get();
      const activeRole = getActivePersonaRole(state);
      const target = state.quests.find((q) => q.id === questId);
      if (!target || target.completed || !canRoleCompleteQuest(target, activeRole)) return;

      inFlightCompletions.add(questId);

      const snapshot = {
        stars: state.stars,
        pearls: state.pearls,
        level: state.level,
        hearts: state.hearts,
        dailyCycleProgress: state.dailyCycleProgress,
        totalCompleted: state.totalCompleted,
        quests: state.quests,
        updatedAt: state.updatedAt,
      };

      const nextHeartsRaw = state.hearts + 1;
      const leveledUp = nextHeartsRaw >= 5;
      const nextLevel = leveledUp ? state.level + 1 : state.level;
      const nextHearts = leveledUp ? 0 : nextHeartsRaw;
      const levelBonusPearls = leveledUp ? 3 : 0;

      const nextCycleRaw = state.dailyCycleProgress + 1;
      const cycleComplete = nextCycleRaw > 3;
      const nextCycleProgress = cycleComplete ? 1 : nextCycleRaw;

      const earnedStars = target.starReward;
      const earnedPearls = target.pearlReward + levelBonusPearls;
      const now = Date.now();

      const updatedQuests = state.quests.map((q) =>
        q.id === questId ? { ...q, completed: true, passed: false, completedAt: now } : q
      );

      set({
        stars: state.stars + earnedStars,
        pearls: state.pearls + earnedPearls,
        level: nextLevel,
        hearts: nextHearts,
        dailyCycleProgress: nextCycleProgress,
        totalCompleted: state.totalCompleted + 1,
        quests: updatedQuests,
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: now,
        toast: pushToast(
          leveledUp
            ? `Level ${nextLevel}! ${activeRole === 'partner' ? 'Your cozy bear' : 'Cloud-pup'} is thrilled!`
            : 'Quest complete!',
          earnedStars,
          earnedPearls
        ),
      });

      const cloud = getCloudContext(get());
      if (!cloud) {
        persistLocal(get());
        inFlightCompletions.delete(questId);
        return;
      }

      void cloud.adapter
        .completeQuestAtomic(questId)
        .then((result) => {
          set((prev) => {
            const nextQuests = result.quest
              ? upsertQuestList(prev.quests, result.quest)
              : prev.quests;
            const syncedState = result.playerState
              ? sanitizePlayerStateFields(
                  result.playerState as unknown as Record<string, unknown>
                )
              : {};

            return {
              ...prev,
              ...syncedState,
              quests: nextQuests,
              toast: result.alreadyCompleted
                ? pushToast('Quest was already completed!')
                : prev.toast,
            };
          });
        })
        .catch(() => {
          set({
            ...snapshot,
            toast: pushToast('Could not save quest completion — please try again.'),
          });
        })
        .finally(() => {
          inFlightCompletions.delete(questId);
        });
    },

    passQuest: (questId) => {
      const state = get();
      const activeRole = getActivePersonaRole(state);
      const target = state.quests.find((q) => q.id === questId);
      if (!target || target.completed || !canRoleCompleteQuest(target, activeRole)) return;

      const rollback = { quests: state.quests, updatedAt: state.updatedAt };
      const visibleUnfinished = getVisibleQuests(
        state.quests,
        state.partnerMode,
        activeRole
      ).filter((q) => !q.completed);
      const visibleIds = new Set(visibleUnfinished.map((q) => q.id));

      // If passing the last unpassed quest, cycle all passed ones for this player back
      const remainingUnpassed = visibleUnfinished.filter((q) => !q.passed && q.id !== questId);
      const resetAllPassed = remainingUnpassed.length === 0;

      const updatedQuests = state.quests.map((q) => {
        if (q.id === questId) {
          return { ...q, passed: true };
        }
        if (resetAllPassed && !q.completed && visibleIds.has(q.id)) {
          return { ...q, passed: false };
        }
        return q;
      });

      // Move passed quest to the end of the array for smooth rotation
      const passedQuest = updatedQuests.find((q) => q.id === questId);
      const rotated = passedQuest
        ? [...updatedQuests.filter((q) => q.id !== questId), passedQuest]
        : updatedQuests;

      set({
        quests: rotated,
        updatedAt: Date.now(),
        toast: pushToast('Saved for later — here is another cozy quest!'),
      });

      const cloud = getCloudContext(get());
      if (!cloud) {
        persistLocal(get());
        return;
      }

      const cloudUpdates: Promise<unknown>[] = [
        cloud.adapter.updateQuest(cloud.roomId, questId, { passed: true }),
      ];
      if (resetAllPassed) {
        for (const q of state.quests) {
          if (q.id !== questId && !q.completed && q.passed && visibleIds.has(q.id)) {
            cloudUpdates.push(cloud.adapter.updateQuest(cloud.roomId, q.id, { passed: false }));
          }
        }
      }

      void Promise.all(cloudUpdates).catch(() => {
        set({
          ...rollback,
          toast: pushToast('Could not pass quest — restored quest order.'),
        });
      });
    },

    addQuest: (title, category, partnerOnly = false, assignedTo) => {
      const clean = title.trim();
      if (!clean) return;

      const state = get();
      const activeRole = getActivePersonaRole(state);
      const targetAssignee: QuestAssignee = assignedTo ?? (partnerOnly ? 'both' : activeRole);
      const rollback = { quests: state.quests, updatedAt: state.updatedAt };
      const now = Date.now();
      const newQuest: Quest = {
        id: createQuestId(),
        title: clean,
        category,
        priority: 'normal',
        pace: 'today',
        starReward: partnerOnly ? 35 : 30,
        pearlReward: partnerOnly ? 4 : 3,
        completed: false,
        passed: false,
        partnerOnly,
        createdBy: activeRole,
        assignedTo: targetAssignee,
        completedAt: null,
        createdAt: now,
      };

      const toastMsg =
        targetAssignee !== 'both' && targetAssignee !== activeRole
          ? targetAssignee === 'partner'
            ? `Quest given to 🐻 ${state.partnerName}!`
            : 'Quest given to 🐶 Cloud-Pup!'
          : 'New cozy quest added!';

      set((prev) => ({
        quests: [newQuest, ...prev.quests],
        updatedAt: now,
        toast: pushToast(toastMsg),
      }));

      const cloud = getCloudContext(get());
      if (!cloud) {
        persistLocal(get());
        return;
      }

      void cloud.adapter
        .insertQuest(cloud.roomId, newQuest)
        .then((saved) => {
          set((prev) => ({ quests: upsertQuestList(prev.quests, saved) }));
        })
        .catch(() => {
          set({
            ...rollback,
            toast: pushToast('Could not add quest — please try again.'),
          });
        });
    },

    addQuests: (items) => {
      const state = get();
      const activeRole = getActivePersonaRole(state);
      const rollback = { quests: state.quests, updatedAt: state.updatedAt };
      const now = Date.now();
      const created: Quest[] = [];

      items.forEach((item, idx) => {
        const clean = item.title.trim();
        if (!clean) return;
        const partnerOnly = Boolean(item.partnerOnly);
        created.push({
          id: createQuestId(),
          title: clean,
          category: item.category,
          priority: item.priority ?? 'normal',
          pace: item.pace ?? 'today',
          starReward:
            item.starReward !== undefined
              ? clampReward(item.starReward)
              : partnerOnly
                ? 35
                : 30,
          pearlReward:
            item.pearlReward !== undefined
              ? clampReward(item.pearlReward)
              : partnerOnly
                ? 4
                : 3,
          completed: false,
          passed: false,
          partnerOnly,
          createdBy: activeRole,
          assignedTo: item.assignedTo ?? (partnerOnly ? 'both' : activeRole),
          completedAt: null,
          createdAt: now + idx,
        });
      });

      if (created.length === 0) return;

      set((prev) => ({
        quests: [...created, ...prev.quests],
        updatedAt: now,
        toast: pushToast(
          `Added ${created.length} cozy quest${created.length === 1 ? '' : 's'} to your day!`
        ),
      }));

      const cloud = getCloudContext(get());
      if (!cloud) {
        persistLocal(get());
        return;
      }

      void cloud.adapter
        .insertQuests(cloud.roomId, created)
        .then((savedList) => {
          set((prev) => {
            let next = prev.quests;
            for (const q of savedList) {
              next = upsertQuestList(next, q);
            }
            return { quests: next };
          });
        })
        .catch(() => {
          set({
            ...rollback,
            toast: pushToast('Could not save your planned quests — please try again.'),
          });
        });
    },

    addPartnerQuest: (input) => {
      const cleanTitle = input.title.trim();
      if (!cleanTitle) return;

      const state = get();
      const activeRole = getActivePersonaRole(state);
      const otherRole: RoomRole = activeRole === 'partner' ? 'player' : 'partner';
      const targetAssignee: QuestAssignee = input.assignedTo ?? otherRole;
      const rollback = { quests: state.quests, updatedAt: state.updatedAt };
      const now = Date.now();
      const newQuest: Quest = {
        id: createQuestId(),
        title: cleanTitle.slice(0, 120),
        category: input.category,
        priority: input.priority,
        pace: input.pace,
        starReward: clampReward(input.starReward),
        pearlReward: clampReward(input.pearlReward),
        completed: false,
        passed: false,
        partnerOnly: false,
        createdBy: activeRole,
        assignedTo: targetAssignee,
        completedAt: null,
        createdAt: now,
      };

      const recipientLabel =
        targetAssignee === 'partner'
          ? `🐻 ${state.partnerName}`
          : targetAssignee === 'player'
            ? '🐶 Cloud-Pup'
            : 'both of you';

      set((prev) => ({
        quests: [newQuest, ...prev.quests],
        updatedAt: now,
        toast: pushToast(
          `Quest sent to ${recipientLabel}!`,
          newQuest.starReward,
          newQuest.pearlReward
        ),
      }));

      const cloud = getCloudContext(get());
      if (!cloud) {
        persistLocal(get());
        return;
      }

      void cloud.adapter
        .insertQuest(cloud.roomId, newQuest)
        .then((saved) => {
          set((prev) => ({ quests: upsertQuestList(prev.quests, saved) }));
        })
        .catch(() => {
          set({
            ...rollback,
            toast: pushToast('Could not send quest — please try again.'),
          });
        });
    },

    editQuest: (questId, patch) => {
      const state = get();
      const activeRole = getActivePersonaRole(state);
      const target = state.quests.find((q) => q.id === questId);
      if (!target || target.completed || !canRoleManageQuest(target, activeRole)) return;

      const cleanPatch: QuestUpdatePatch = {};
      if (patch.title !== undefined) {
        const trimmed = patch.title.trim().slice(0, 120);
        if (!trimmed) return;
        cleanPatch.title = trimmed;
      }
      if (patch.category !== undefined) cleanPatch.category = patch.category;
      if (patch.priority !== undefined) cleanPatch.priority = patch.priority;
      if (patch.pace !== undefined) cleanPatch.pace = patch.pace;
      if (patch.starReward !== undefined) cleanPatch.starReward = clampReward(patch.starReward);
      if (patch.pearlReward !== undefined) cleanPatch.pearlReward = clampReward(patch.pearlReward);
      if (patch.passed !== undefined) cleanPatch.passed = patch.passed;

      if (Object.keys(cleanPatch).length === 0) return;

      const rollback = { quests: state.quests, updatedAt: state.updatedAt };
      const updatedQuest: Quest = { ...target, ...cleanPatch };

      set({
        quests: state.quests.map((q) => (q.id === questId ? updatedQuest : q)),
        updatedAt: Date.now(),
        toast: pushToast('Quest updated!'),
      });

      const cloud = getCloudContext(get());
      if (!cloud) {
        persistLocal(get());
        return;
      }

      void cloud.adapter
        .updateQuest(cloud.roomId, questId, cleanPatch)
        .then((saved) => {
          set((prev) => ({ quests: upsertQuestList(prev.quests, saved) }));
        })
        .catch(() => {
          set({
            ...rollback,
            toast: pushToast('Could not update quest — changes reverted.'),
          });
        });
    },

    deleteQuest: (questId) => {
      const state = get();
      const activeRole = getActivePersonaRole(state);
      const target = state.quests.find((q) => q.id === questId);
      if (!target || !canRoleManageQuest(target, activeRole)) return;

      const rollback = { quests: state.quests, updatedAt: state.updatedAt };

      set({
        quests: state.quests.filter((q) => q.id !== questId),
        updatedAt: Date.now(),
        toast: pushToast('Quest removed.'),
      });

      const cloud = getCloudContext(get());
      if (!cloud) {
        persistLocal(get());
        return;
      }

      void cloud.adapter.deleteQuest(cloud.roomId, questId).catch(() => {
        set({
          ...rollback,
          toast: pushToast('Could not remove quest — restored it for you.'),
        });
      });
    },

    sendBonusPearls: (amount) => {
      if (!Number.isFinite(amount) || amount <= 0) return;
      const gift = Math.max(1, Math.min(500, Math.round(amount)));
      const state = get();
      const nextPearls = state.pearls + gift;
      const rollback = { pearls: state.pearls, updatedAt: state.updatedAt };

      set({
        pearls: nextPearls,
        celebrateNonce: state.celebrateNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(`Sent +${gift} bonus Pearls!`, undefined, gift),
      });

      syncPlayerPatchWithRollback(
        { pearls: nextPearls },
        rollback,
        'Could not send bonus Pearls — please try again.'
      );
    },

    restorePassedQuests: () => {
      const state = get();
      const activeRole = getActivePersonaRole(state);
      const visibleIds = new Set(
        getVisibleQuests(state.quests, state.partnerMode, activeRole).map((q) => q.id)
      );
      const rollback = {
        quests: state.quests,
        dailyCycleProgress: state.dailyCycleProgress,
        updatedAt: state.updatedAt,
      };
      const cloud = getCloudContext(state);

      set((prev) => ({
        quests: prev.quests.map((q) => {
          if (!visibleIds.has(q.id)) return q;
          return cloud
            ? { ...q, passed: false }
            : { ...q, completed: false, passed: false, completedAt: null };
        }),
        dailyCycleProgress: 1,
        updatedAt: Date.now(),
        toast: pushToast('Fresh set of daily quests ready!'),
      }));

      if (!cloud) {
        persistLocal(get());
        return;
      }

      const toUnpass = state.quests.filter(
        (q) => visibleIds.has(q.id) && !q.completed && q.passed
      );
      if (toUnpass.length === 0) return;

      void Promise.all(
        toUnpass.map((q) => cloud.adapter.updateQuest(cloud.roomId, q.id, { passed: false }))
      ).catch(() => {
        set({
          ...rollback,
          toast: pushToast('Could not refresh quests — please try again.'),
        });
      });
    },

    selectIsland: (islandId) => {
      const state = get();
      if (!state.unlockedIslandIds.includes(islandId)) return;
      const rollback = {
        activeIslandId: state.activeIslandId,
        updatedAt: state.updatedAt,
      };

      const nextSceneLocation: SceneLocation = 'island';

      set({
        activeIslandId: islandId,
        sceneLocation: nextSceneLocation,
        decorateMode: false,
        selectedCottageSlot: null,
        islandPickerOpen: false,
        outdoorDecorOpen: false,
        mysteryModalOpen: false,
        localSitSpot: null,
        fishing: { ...IDLE_FISHING_STATE },
        avatarTarget: [0, 0, 1.35],
        updatedAt: Date.now(),
        toast: pushToast(`Flew to ${ISLANDS.find((i) => i.id === islandId)?.name ?? islandId}!`),
      });

      publishLocalHangout(
        { sceneLocation: nextSceneLocation, islandId, position: [0, 0, 1.35], sitSpot: null },
        true
      );

      syncPlayerPatchWithRollback(
        { activeIslandId: islandId },
        rollback,
        'Could not switch islands — restored previous island.'
      );
    },

    unlockIsland: (islandId) => {
      const state = get();
      const island = ISLANDS.find((i) => i.id === islandId);
      if (!island) return false;
      if (state.unlockedIslandIds.includes(islandId)) {
        get().selectIsland(islandId);
        return true;
      }
      if (state.pearls < island.costPearls || state.stars < island.costStars) {
        set({
          toast: pushToast(
            `Need ${island.costStars} Stars & ${island.costPearls} Pearls to unlock!`
          ),
        });
        return false;
      }

      const rollback = {
        stars: state.stars,
        pearls: state.pearls,
        unlockedIslandIds: state.unlockedIslandIds,
        activeIslandId: state.activeIslandId,
        updatedAt: state.updatedAt,
      };

      const nextStars = state.stars - island.costStars;
      const nextPearls = state.pearls - island.costPearls;
      const nextUnlocked = [...state.unlockedIslandIds, islandId];

      const nextSceneLocation: SceneLocation = 'island';

      set({
        stars: nextStars,
        pearls: nextPearls,
        unlockedIslandIds: nextUnlocked,
        activeIslandId: islandId,
        sceneLocation: nextSceneLocation,
        decorateMode: false,
        selectedCottageSlot: null,
        outdoorDecorOpen: false,
        mysteryModalOpen: false,
        localSitSpot: null,
        fishing: { ...IDLE_FISHING_STATE },
        avatarTarget: [0, 0, 1.35],
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(`Unlocked ${island.name}!`),
      });

      publishLocalHangout(
        { sceneLocation: nextSceneLocation, islandId, position: [0, 0, 1.35], sitSpot: null },
        true
      );

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          pearls: nextPearls,
          unlockedIslandIds: nextUnlocked,
          activeIslandId: islandId,
        },
        rollback,
        `Could not unlock ${island.name} — currency restored.`
      );
      return true;
    },

    unlockOutfitPiece: (pieceId) => {
      const state = get();
      const piece = OUTFIT_CATALOG.find((p) => p.id === pieceId);
      if (!piece) return false;
      if (state.unlockedOutfitIds.includes(pieceId)) {
        get().toggleEquipOutfitPiece(pieceId);
        return true;
      }

      const starCost = piece.costStars ?? 0;
      const pearlCost = piece.costPearls;

      if (state.pearls < pearlCost || state.stars < starCost) {
        set({
          toast: pushToast(
            starCost > 0
              ? `Need ${pearlCost} Pearls & ${starCost} Stars!`
              : `Need ${pearlCost} Pearls to unlock ${piece.name}!`
          ),
        });
        return false;
      }

      const isPartner = getActivePersonaRole(state) === 'partner';
      const currentEquipped = isPartner ? state.partnerEquippedOutfit : state.equippedOutfit;

      const rollback: Partial<GameStore> = {
        stars: state.stars,
        pearls: state.pearls,
        unlockedOutfitIds: state.unlockedOutfitIds,
        ...(isPartner
          ? { partnerEquippedOutfit: state.partnerEquippedOutfit }
          : { equippedOutfit: state.equippedOutfit }),
        updatedAt: state.updatedAt,
      };

      const nextStars = state.stars - starCost;
      const nextPearls = state.pearls - pearlCost;
      const nextUnlocked = [...state.unlockedOutfitIds, pieceId];
      const nextEquipped: EquippedOutfit = {
        ...currentEquipped,
        [piece.slot]: piece.id,
      };

      set({
        stars: nextStars,
        pearls: nextPearls,
        unlockedOutfitIds: nextUnlocked,
        ...(isPartner
          ? { partnerEquippedOutfit: nextEquipped }
          : { equippedOutfit: nextEquipped }),
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(`Unlocked & wore ${piece.name}!`),
      });

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          pearls: nextPearls,
          unlockedOutfitIds: nextUnlocked,
          ...(isPartner
            ? { partnerEquippedOutfit: nextEquipped }
            : { equippedOutfit: nextEquipped }),
        },
        rollback,
        `Could not unlock ${piece.name} — Pearls restored.`
      );
      return true;
    },

    toggleEquipOutfitPiece: (pieceId) => {
      const state = get();
      const piece = OUTFIT_CATALOG.find((p) => p.id === pieceId);
      if (!piece || !state.unlockedOutfitIds.includes(pieceId)) return;

      const isPartner = getActivePersonaRole(state) === 'partner';
      const currentEquipped = isPartner ? state.partnerEquippedOutfit : state.equippedOutfit;
      const isEquipped = currentEquipped[piece.slot] === pieceId;

      const rollback: Partial<GameStore> = {
        ...(isPartner
          ? { partnerEquippedOutfit: state.partnerEquippedOutfit }
          : { equippedOutfit: state.equippedOutfit }),
        updatedAt: state.updatedAt,
      };
      const nextEquipped: EquippedOutfit = {
        ...currentEquipped,
        [piece.slot]: isEquipped ? null : pieceId,
      };

      set({
        ...(isPartner
          ? { partnerEquippedOutfit: nextEquipped }
          : { equippedOutfit: nextEquipped }),
        celebrateNonce: isEquipped ? state.celebrateNonce : state.celebrateNonce + 1,
        updatedAt: Date.now(),
      });

      syncPlayerPatchWithRollback(
        isPartner ? { partnerEquippedOutfit: nextEquipped } : { equippedOutfit: nextEquipped },
        rollback,
        'Could not save outfit change — restored previous look.'
      );
    },

    equipOutfitSet: (setId) => {
      const state = get();
      const setMeta = OUTFIT_SETS.find((s) => s.id === setId);
      if (!setMeta) return;

      const isPartner = getActivePersonaRole(state) === 'partner';
      const currentEquipped = isPartner ? state.partnerEquippedOutfit : state.equippedOutfit;
      const nextEquipped: EquippedOutfit = { ...currentEquipped };
      let equippedCount = 0;

      for (const slot of OUTFIT_SLOTS) {
        const pieceId = setMeta.pieceIds[slot];
        if (pieceId && state.unlockedOutfitIds.includes(pieceId)) {
          nextEquipped[slot] = pieceId;
          equippedCount += 1;
        }
      }

      if (equippedCount === 0) return;

      const rollback: Partial<GameStore> = {
        ...(isPartner
          ? { partnerEquippedOutfit: state.partnerEquippedOutfit }
          : { equippedOutfit: state.equippedOutfit }),
        updatedAt: state.updatedAt,
      };

      set({
        ...(isPartner
          ? { partnerEquippedOutfit: nextEquipped }
          : { equippedOutfit: nextEquipped }),
        celebrateNonce: state.celebrateNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(`Wearing ${setMeta.name}!`),
      });

      syncPlayerPatchWithRollback(
        isPartner ? { partnerEquippedOutfit: nextEquipped } : { equippedOutfit: nextEquipped },
        rollback,
        `Could not save ${setMeta.name} — restored previous look.`
      );
    },

    openMysteryBox: (boxId) => {
      const state = get();
      const box = MYSTERY_BOXES.find((b) => b.id === boxId);
      if (!box) return { ok: false };
      if (state.stars < box.costStars || state.pearls < box.costPearls) {
        set({
          toast: pushToast(
            `Need ${box.costStars} Stars${box.costPearls ? ` & ${box.costPearls} Pearls` : ''}!`
          ),
        });
        return { ok: false };
      }

      // Weighted rarity roll by box tier
      const roll = Math.random();
      const rareCutoff =
        box.id === 'box-starlight-chest' ? 0.55 : box.id === 'box-shell-capsule' ? 0.3 : 0.14;
      const sweetCutoff =
        box.id === 'box-starlight-chest' ? 0.92 : box.id === 'box-shell-capsule' ? 0.72 : 0.48;

      const targetRarity = roll < rareCutoff ? 'Rare' : roll < sweetCutoff ? 'Sweet' : 'Cozy';
      const rarityCandidates = COLLECTIBLE_POOL.filter((i) => i.rarity === targetRarity);
      const pool = rarityCandidates.length > 0 ? rarityCandidates : COLLECTIBLE_POOL;
      const picked = pool[Math.floor(Math.random() * pool.length)];

      const bonusPearls =
        box.id === 'box-starlight-chest'
          ? 7
          : box.id === 'box-shell-capsule'
            ? 4
            : picked.rarity === 'Rare'
              ? 3
              : 2;
      const bonusStars =
        box.id === 'box-starlight-chest' ? 20 : box.id === 'box-shell-capsule' ? 12 : 8;

      const existing = state.bagItems.find((item) => item.id === picked.id);
      const nextBag = existing
        ? state.bagItems.map((item) =>
            item.id === picked.id ? { ...item, count: item.count + 1 } : item
          )
        : [...state.bagItems, { ...picked, count: 1 }];

      const rollback = {
        stars: state.stars,
        pearls: state.pearls,
        bagItems: state.bagItems,
        updatedAt: state.updatedAt,
      };

      const nextStars = state.stars - box.costStars + bonusStars;
      const nextPearls = state.pearls - box.costPearls + bonusPearls;

      set({
        stars: nextStars,
        pearls: nextPearls,
        bagItems: nextBag,
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(`Found ${picked.emoji} ${picked.name}!`, bonusStars, bonusPearls),
      });

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          pearls: nextPearls,
          bagItems: nextBag,
        },
        rollback,
        'Could not save mystery box reward — balance restored.'
      );

      return {
        ok: true,
        rewardTitle: picked.name,
        rewardEmoji: picked.emoji,
        rarity: picked.rarity,
        bonusPearls,
        bonusStars,
        boxName: box.name,
      };
    },

    enterCottage: () => {
      set({
        sceneLocation: 'cottage',
        activeTab: 'explore',
        avatarTarget: [0, 0, 1.35],
        walkMarker: null,
        localSitSpot: null,
        fishing: { ...IDLE_FISHING_STATE },
        settingsOpen: false,
        islandPickerOpen: false,
        mailboxOpen: false,
        gardenOpen: false,
        cafeOpen: false,
        photoMode: false,
        outdoorDecorOpen: false,
        mysteryModalOpen: false,
      });
      publishLocalHangout({ sceneLocation: 'cottage', position: [0, 0, 1.35], sitSpot: null }, true);
    },

    exitCottage: () => {
      set({
        sceneLocation: 'island',
        decorateMode: false,
        selectedCottageSlot: null,
        outdoorDecorOpen: false,
        mysteryModalOpen: false,
        localSitSpot: null,
        avatarTarget: [-0.9, 0, -0.35],
        walkMarker: null,
      });
      publishLocalHangout({ sceneLocation: 'island', position: [-0.9, 0, -0.35], sitSpot: null }, true);
    },

    setDecorateMode: (on) =>
      set((prev) => ({
        decorateMode: on,
        selectedCottageSlot: on ? (prev.selectedCottageSlot ?? 'rug') : prev.selectedCottageSlot,
        ...(on
          ? {
              activeTab: 'explore' as TabId,
              settingsOpen: false,
              islandPickerOpen: false,
              mailboxOpen: false,
              chatOpen: false,
              gardenOpen: false,
              cafeOpen: false,
              photoMode: false,
              outdoorDecorOpen: false,
              mysteryModalOpen: false,
            }
          : {}),
      })),

    setSelectedCottageSlot: (slot) =>
      set({
        selectedCottageSlot: slot,
      }),

    buyFurniture: (itemId) => {
      const state = get();
      const item = getFurnitureById(itemId);
      if (!item) return false;

      if (state.cottageState.unlockedFurnitureIds.includes(itemId)) {
        if (state.selectedCottageSlot && canPlaceInSlot(item, state.selectedCottageSlot)) {
          get().placeFurniture(state.selectedCottageSlot, itemId);
        }
        return true;
      }

      if (state.stars < item.costStars || state.pearls < item.costPearls) {
        const parts: string[] = [];
        if (item.costStars > 0) parts.push(`${item.costStars} Stars`);
        if (item.costPearls > 0) parts.push(`${item.costPearls} Pearls`);
        set({
          toast: pushToast(`Need ${parts.join(' & ')} to unlock ${item.name}!`),
        });
        return false;
      }

      const rollback = {
        stars: state.stars,
        pearls: state.pearls,
        cottageState: state.cottageState,
        updatedAt: state.updatedAt,
      };

      const nextStars = state.stars - item.costStars;
      const nextPearls = state.pearls - item.costPearls;
      const nextUnlocked = [...state.cottageState.unlockedFurnitureIds, itemId];
      const nextPlaced: Partial<Record<CottageSlotId, PlacedFurniture>> = {
        ...state.cottageState.placed,
      };

      let autoPlaced = false;
      if (state.selectedCottageSlot && canPlaceInSlot(item, state.selectedCottageSlot)) {
        nextPlaced[state.selectedCottageSlot] = { itemId, rotation: 0 };
        autoPlaced = true;
      }

      const nextCottageState: CottageState = {
        ...state.cottageState,
        unlockedFurnitureIds: nextUnlocked,
        placed: nextPlaced,
      };

      set({
        stars: nextStars,
        pearls: nextPearls,
        cottageState: nextCottageState,
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(
          autoPlaced ? `Bought & placed ${item.name}!` : `Unlocked ${item.name}!`
        ),
      });

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          pearls: nextPearls,
          cottageState: nextCottageState,
        },
        rollback,
        `Could not buy ${item.name} — currency restored.`
      );
      return true;
    },

    placeFurniture: (slot, itemId) => {
      const state = get();
      const item = getFurnitureById(itemId);
      if (!item) return;
      if (!state.cottageState.unlockedFurnitureIds.includes(itemId)) return;
      if (!canPlaceInSlot(item, slot)) return;

      const rollback = {
        cottageState: state.cottageState,
        updatedAt: state.updatedAt,
      };

      const nextCottageState: CottageState = {
        ...state.cottageState,
        placed: {
          ...state.cottageState.placed,
          [slot]: { itemId, rotation: 0 },
        },
      };

      set({
        cottageState: nextCottageState,
        celebrateNonce: state.celebrateNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(`Placed ${item.name}!`),
      });

      syncPlayerPatchWithRollback(
        { cottageState: nextCottageState },
        rollback,
        `Could not place ${item.name} — restored cottage layout.`
      );
    },

    rotateFurniture: (slot) => {
      const state = get();
      const current = state.cottageState.placed[slot];
      if (!current) return;

      const rollback = {
        cottageState: state.cottageState,
        updatedAt: state.updatedAt,
      };

      const nextRotation = ((current.rotation + 90) % 360) as 0 | 90 | 180 | 270;
      const nextCottageState: CottageState = {
        ...state.cottageState,
        placed: {
          ...state.cottageState.placed,
          [slot]: { ...current, rotation: nextRotation },
        },
      };

      set({
        cottageState: nextCottageState,
        updatedAt: Date.now(),
      });

      syncPlayerPatchWithRollback(
        { cottageState: nextCottageState },
        rollback,
        'Could not rotate furniture — restored previous angle.'
      );
    },

    removeFurniture: (slot) => {
      const state = get();
      const current = state.cottageState.placed[slot];
      if (!current) return;

      const rollback = {
        cottageState: state.cottageState,
        updatedAt: state.updatedAt,
      };

      const nextPlaced: Partial<Record<CottageSlotId, PlacedFurniture>> = {
        ...state.cottageState.placed,
      };
      delete nextPlaced[slot];

      const nextCottageState: CottageState = {
        ...state.cottageState,
        placed: nextPlaced,
      };

      const item = getFurnitureById(current.itemId);
      set({
        cottageState: nextCottageState,
        updatedAt: Date.now(),
        toast: pushToast(item ? `Stored ${item.name} away.` : 'Stored furniture away.'),
      });

      syncPlayerPatchWithRollback(
        { cottageState: nextCottageState },
        rollback,
        'Could not remove furniture — restored cottage layout.'
      );
    },

    toggleLamp: () => {
      const state = get();
      const rollback = {
        cottageState: state.cottageState,
        updatedAt: state.updatedAt,
      };

      const nextCottageState: CottageState = {
        ...state.cottageState,
        lampOn: !state.cottageState.lampOn,
      };

      set({
        cottageState: nextCottageState,
        updatedAt: Date.now(),
      });

      syncPlayerPatchWithRollback(
        { cottageState: nextCottageState },
        rollback,
        'Could not toggle cottage lamp — restored previous state.'
      );
    },

    setMailboxOpen: (open) => {
      const state = get();
      const shouldWalk = open && state.sceneLocation === 'island';
      const mailboxSpot: [number, number, number] = [-0.38, 0, -0.82];
      set({
        mailboxOpen: open,
        ...(open
          ? {
              settingsOpen: false,
              islandPickerOpen: false,
              chatOpen: false,
              gardenOpen: false,
              cafeOpen: false,
              photoMode: false,
              outdoorDecorOpen: false,
              mysteryModalOpen: false,
              ...(shouldWalk ? { avatarTarget: mailboxSpot, localSitSpot: null, walkMarker: null } : {}),
            }
          : {}),
      });
      if (shouldWalk) {
        publishLocalHangout({ position: mailboxSpot, sitSpot: null }, true);
      }
    },

    sendPartnerMail: (input) => {
      const state = get();
      const activeRole = getActivePersonaRole(state);
      const otherRole: RoomRole = activeRole === 'partner' ? 'player' : 'partner';
      const pearlsGift = clampReward(input.pearlsGift, 500);
      const validGift =
        input.furnitureGiftId && VALID_FURNITURE_MAP.has(input.furnitureGiftId)
          ? input.furnitureGiftId
          : null;
      const trimmedNote = input.note.trim().slice(0, 140);
      if (pearlsGift <= 0 && !validGift && !trimmedNote) return;

      const fromName =
        (input.fromName ?? (activeRole === 'partner' ? state.partnerName : 'Cloud-Pup'))
          .trim()
          .slice(0, 24) || 'Mochi';
      const note =
        trimmedNote ||
        (validGift
          ? 'A surprise cottage gift & cozy love note for you!'
          : 'A little pearl surprise for your cozy day!');

      const now = Date.now();
      const newMessage: MailboxMessage = {
        id: createQuestId(),
        fromName,
        fromRole: activeRole,
        toRole: input.toRole ?? otherRole,
        note,
        pearlsGift,
        furnitureGiftId: validGift,
        createdAt: now,
        claimed: false,
      };

      const rollback = {
        mailboxMessages: state.mailboxMessages,
        updatedAt: state.updatedAt,
      };

      const nextMessages = [newMessage, ...state.mailboxMessages].slice(0, 50);

      set({
        mailboxMessages: nextMessages,
        updatedAt: now,
        toast: pushToast('Postcard sent to Cloud Post Mailbox!'),
      });

      syncPlayerPatchWithRollback(
        { mailboxMessages: nextMessages },
        rollback,
        'Could not send Cloud Post postcard — please try again.'
      );
    },

    claimMailboxMessage: (messageId) => {
      const state = get();
      const activeRole = getActivePersonaRole(state);
      const target = state.mailboxMessages.find((m) => m.id === messageId);
      if (!target || target.claimed || !isMailboxMessageForRole(target, activeRole)) return;

      const rollback = {
        pearls: state.pearls,
        cottageState: state.cottageState,
        mailboxMessages: state.mailboxMessages,
        updatedAt: state.updatedAt,
      };

      const pearlsEarned = Math.max(0, target.pearlsGift);
      const nextPearls = state.pearls + pearlsEarned;
      const nextMessages = state.mailboxMessages.map((m) =>
        m.id === messageId ? { ...m, claimed: true } : m
      );

      let nextCottageState = state.cottageState;
      let cottageChanged = false;
      let giftItemName: string | null = null;

      if (target.furnitureGiftId) {
        const giftItem = getFurnitureById(target.furnitureGiftId);
        if (giftItem) {
          giftItemName = giftItem.name;
          const alreadyUnlocked = state.cottageState.unlockedFurnitureIds.includes(giftItem.id);
          const nextUnlocked = alreadyUnlocked
            ? state.cottageState.unlockedFurnitureIds
            : [...state.cottageState.unlockedFurnitureIds, giftItem.id];
          const nextPlaced: Partial<Record<CottageSlotId, PlacedFurniture>> = {
            ...state.cottageState.placed,
          };

          const emptySlot = COTTAGE_SLOTS.find(
            (slot) => canPlaceInSlot(giftItem, slot.id) && !nextPlaced[slot.id]
          );
          if (emptySlot) {
            nextPlaced[emptySlot.id] = { itemId: giftItem.id, rotation: 0 };
            cottageChanged = true;
          }

          if (!alreadyUnlocked || cottageChanged) {
            cottageChanged = true;
            nextCottageState = {
              ...state.cottageState,
              unlockedFurnitureIds: nextUnlocked,
              placed: nextPlaced,
            };
          }
        }
      }

      const toastMsg = giftItemName
        ? `Claimed postcard & unlocked ${giftItemName}!`
        : pearlsEarned > 0
          ? `Claimed +${pearlsEarned} Pearls from ${target.fromName}!`
          : `Opened postcard from ${target.fromName}!`;

      set({
        pearls: nextPearls,
        cottageState: nextCottageState,
        mailboxMessages: nextMessages,
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(toastMsg, undefined, pearlsEarned > 0 ? pearlsEarned : undefined),
      });

      const patch: PlayerStatePatch = {
        pearls: nextPearls,
        mailboxMessages: nextMessages,
        ...(cottageChanged ? { cottageState: nextCottageState } : {}),
      };

      syncPlayerPatchWithRollback(
        patch,
        rollback,
        'Could not claim postcard — please try again.'
      );
    },

    setLocalPersonaRole: (role) => {
      const state = get();
      if (state.syncMode === 'supabase') return;
      const peerRole: RoomRole = role === 'partner' ? 'player' : 'partner';
      set({
        localPersonaRole: role,
        peerPresence: {
          ...state.peerPresence,
          role: peerRole,
          name: peerRole === 'partner' ? state.partnerName : 'Cloud-Pup',
        },
        toast: pushToast(
          role === 'partner'
            ? `Playing as ${state.partnerName} the Bear 🐻`
            : 'Playing as Cloud-Pup 🐶'
        ),
      });
    },

    setChatOpen: (open) =>
      set((prev) => ({
        chatOpen: open,
        ...(open
          ? {
              unreadChatCount: 0,
              activeTab: 'explore' as TabId,
              settingsOpen: false,
              islandPickerOpen: false,
              mailboxOpen: false,
              decorateMode: false,
              gardenOpen: false,
              cafeOpen: false,
              photoMode: false,
              outdoorDecorOpen: false,
              mysteryModalOpen: false,
            }
          : { unreadChatCount: prev.unreadChatCount }),
      })),

    sendChatMessage: (text) => {
      const clean = text.trim().slice(0, 160);
      if (!clean) return;

      const state = get();
      const activeRole = getActivePersonaRole(state);
      const senderName = activeRole === 'partner' ? state.partnerName : 'Cloud-Pup';
      const now = Date.now();
      const msg: ChatMessage = {
        id: createQuestId(),
        senderRole: activeRole,
        senderName,
        text: clean,
        emote: null,
        createdAt: now,
      };

      set((prev) => ({
        chatMessages: [...prev.chatMessages, msg].slice(-80),
        speechBubbles: {
          ...prev.speechBubbles,
          [activeRole]: {
            text: clean,
            emote: null,
            expiresAt: now + 6500,
            nonce: ++speechBubbleSeq,
          },
        },
        updatedAt: now,
      }));

      const cloud = getCloudContext(get());
      if (!cloud) {
        persistLocal(get());
        return;
      }

      void cloud.adapter.insertChatMessage(cloud.roomId, msg).catch(() => undefined);
    },

    sendEmote: (emote) => {
      const state = get();
      const activeRole = getActivePersonaRole(state);
      const nextNonce = state.localEmoteNonce + 1;
      const now = Date.now();

      set((prev) => ({
        localEmote: emote,
        localEmoteNonce: nextNonce,
        speechBubbles: {
          ...prev.speechBubbles,
          [activeRole]: {
            text: EMOTE_BUBBLE_TEXT[emote],
            emote,
            expiresAt: now + 3500,
            nonce: ++speechBubbleSeq,
          },
        },
      }));

      publishLocalHangout({ emote, emoteNonce: nextNonce }, false);
    },

    sitAtSpot: (spotId) => {
      const spot = SIT_SPOTS[spotId];
      if (!spot) return;

      const target: [number, number, number] = [...spot.position];
      set({
        avatarTarget: target,
        walkMarker: null,
        localSitSpot: spotId,
        fishing: { ...IDLE_FISHING_STATE },
      });

      publishLocalHangout({ position: target, sitSpot: spotId }, true);
    },

    standUp: () => {
      const state = get();
      if (!state.localSitSpot) return;
      set({ localSitSpot: null });
      publishLocalHangout({ sitSpot: null }, true);
    },

    eatSnack: () => {
      const state = get();
      const spot = state.localSitSpot ? SIT_SPOTS[state.localSitSpot] : null;
      if (!spot || (spot.prop !== 'berry' && spot.prop !== 'tea')) return;

      const activeRole = getActivePersonaRole(state);
      const isBerry = spot.prop === 'berry';
      const berryLines = ['🍓 Munch~ Yum!', '🧁 So sweet!', '😋 Nom nom!'];
      const teaLines = ['☕ Warm sip~', '🍵 So cozy!', '😋 Delicious!'];
      const lines = isBerry ? berryLines : teaLines;
      const line = lines[state.eatNonce % lines.length];
      const now = Date.now();
      const nextEmoteNonce = state.localEmoteNonce + 1;

      set((prev) => ({
        eatNonce: prev.eatNonce + 1,
        localEmoteNonce: nextEmoteNonce,
        speechBubbles: {
          ...prev.speechBubbles,
          [activeRole]: {
            text: line,
            emote: 'chill',
            expiresAt: now + 3400,
            nonce: ++speechBubbleSeq,
          },
        },
        toast: pushToast(isBerry ? 'Enjoying a sweet picnic snack! 🍓' : 'Sipping cozy warm tea! ☕'),
      }));

      publishLocalHangout({ emote: 'chill', emoteNonce: nextEmoteNonce }, false);
    },

    forageSpot: (spotId) => {
      const state = get();
      const spot = FORAGE_SPOTS.find((entry) => entry.id === spotId);
      if (!spot) return false;

      const today = getLocalDateKey();
      const currentIds =
        state.worldState.foragedDate === today ? state.worldState.foragedSpotIds : [];
      if (currentIds.includes(spotId)) {
        set({ toast: pushToast(`${spot.name} was already foraged today!`) });
        return false;
      }

      const rollback = {
        stars: state.stars,
        pearls: state.pearls,
        bagItems: state.bagItems,
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const nextStars = state.stars + spot.starReward;
      const nextPearls = state.pearls + spot.pearlReward;
      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        foragedDate: today,
        foragedSpotIds: [...currentIds, spotId],
      };
      const nextBag = addItemToBag(state.bagItems, {
        id: spot.itemId,
        name: spot.name,
        emoji: spot.emoji,
        rarity: spot.pearlReward >= 3 ? 'Sweet' : 'Cozy',
        description: `Freshly foraged from ${spot.name} on the island.`,
      });

      // Walk smoothly over beside the forage spot
      const [fx, , fz] = spot.position;
      const dist = Math.hypot(fx, fz);
      const scale = dist > 0.45 ? (dist - 0.35) / dist : 1;
      const walkTarget: [number, number, number] = [fx * scale, 0, fz * scale];

      set({
        stars: nextStars,
        pearls: nextPearls,
        bagItems: nextBag,
        worldState: nextWorldState,
        avatarTarget: walkTarget,
        localSitSpot: null,
        walkMarker: null,
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(`Foraged ${spot.emoji} ${spot.name}!`, spot.starReward, spot.pearlReward),
      });

      publishLocalHangout({ position: walkTarget, sitSpot: null }, true);

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          pearls: nextPearls,
          bagItems: nextBag,
          worldState: nextWorldState,
        },
        rollback,
        `Could not save forage reward for ${spot.name} — restored previous state.`
      );
      return true;
    },

    plantGardenSeed: (plotIndex, seedId) => {
      const state = get();
      const seed = GARDEN_SEEDS.find((s) => s.id === seedId);
      const plot = state.worldState.gardenPlots.find((p) => p.plotIndex === plotIndex);
      if (!seed || !plot) return false;

      if (plot.seedId !== null) {
        set({ toast: pushToast('That garden plot already has a flower growing!') });
        return false;
      }

      if (state.stars < seed.costStars) {
        set({ toast: pushToast(`Need ${seed.costStars} Stars to plant ${seed.name}!`) });
        return false;
      }

      const rollback = {
        stars: state.stars,
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const now = Date.now();
      const nextStars = state.stars - seed.costStars;
      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        gardenPlots: state.worldState.gardenPlots.map((p) =>
          p.plotIndex === plotIndex
            ? { plotIndex, seedId, stage: 1 as const, lastWateredAt: now }
            : p
        ),
      };

      set({
        stars: nextStars,
        worldState: nextWorldState,
        celebrateNonce: state.celebrateNonce + 1,
        updatedAt: now,
        toast: pushToast(`Planted ${seed.emoji} ${seed.name} sprout!`),
      });

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          worldState: nextWorldState,
        },
        rollback,
        `Could not plant ${seed.name} — Stars restored.`
      );
      return true;
    },

    waterGardenPlot: (plotIndex) => {
      const state = get();
      const plot = state.worldState.gardenPlots.find((p) => p.plotIndex === plotIndex);
      if (!plot || !plot.seedId) return false;

      if (plot.stage >= 3) {
        set({ toast: pushToast('Full bloom! Ready to harvest for Pearls 💐') });
        return false;
      }

      const seed = GARDEN_SEEDS.find((s) => s.id === plot.seedId);
      const nextStage = Math.min(3, plot.stage + 1) as 1 | 2 | 3;
      const now = Date.now();

      const rollback = {
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        gardenPlots: state.worldState.gardenPlots.map((p) =>
          p.plotIndex === plotIndex ? { ...p, stage: nextStage, lastWateredAt: now } : p
        ),
      };

      set({
        worldState: nextWorldState,
        celebrateNonce: state.celebrateNonce + 1,
        updatedAt: now,
        toast: pushToast(
          nextStage === 3
            ? `${seed?.emoji ?? '🌸'} ${seed?.name ?? 'Flower'} reached full bloom!`
            : `Watered ${seed?.name ?? 'sprout'} — now budding! 💧`
        ),
      });

      syncPlayerPatchWithRollback(
        { worldState: nextWorldState },
        rollback,
        'Could not water garden plot — restored previous stage.'
      );
      return true;
    },

    harvestGardenPlot: (plotIndex) => {
      const state = get();
      const plot = state.worldState.gardenPlots.find((p) => p.plotIndex === plotIndex);
      if (!plot || !plot.seedId || plot.stage !== 3) return false;

      const seed = GARDEN_SEEDS.find((s) => s.id === plot.seedId);
      if (!seed) return false;

      const rollback = {
        pearls: state.pearls,
        bagItems: state.bagItems,
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const nextPearls = state.pearls + seed.harvestPearls;
      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        gardenPlots: state.worldState.gardenPlots.map((p) =>
          p.plotIndex === plotIndex
            ? { plotIndex, seedId: null, stage: 0 as const, lastWateredAt: 0 }
            : p
        ),
      };
      const nextBag = addItemToBag(state.bagItems, {
        id: `bouquet-${seed.id}`,
        name: `${seed.name} Bouquet`,
        emoji: seed.emoji,
        rarity: seed.harvestPearls >= 6 ? 'Rare' : 'Sweet',
        description: `Freshly harvested ${seed.name} bouquet from your shared garden.`,
      });

      set({
        pearls: nextPearls,
        bagItems: nextBag,
        worldState: nextWorldState,
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(
          `Harvested ${seed.emoji} ${seed.name} Bouquet!`,
          undefined,
          seed.harvestPearls
        ),
      });

      syncPlayerPatchWithRollback(
        {
          pearls: nextPearls,
          bagItems: nextBag,
          worldState: nextWorldState,
        },
        rollback,
        `Could not harvest ${seed.name} — restored garden plot.`
      );
      return true;
    },

    unlockIslet: (isletId) => {
      const state = get();
      const config = ISLET_CONFIGS.find((entry) => entry.id === isletId);
      if (!config) return false;
      if (state.worldState.unlockedIslets.includes(isletId)) {
        return true;
      }

      if (state.stars < config.costStars || state.pearls < config.costPearls) {
        set({
          toast: pushToast(
            `Need ${config.costStars} ★ & ${config.costPearls} 🦪 to unlock ${config.name}!`
          ),
        });
        return false;
      }

      const rollback = {
        stars: state.stars,
        pearls: state.pearls,
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const nextStars = state.stars - config.costStars;
      const nextPearls = state.pearls - config.costPearls;
      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        unlockedIslets: [...state.worldState.unlockedIslets, isletId],
      };

      set({
        stars: nextStars,
        pearls: nextPearls,
        worldState: nextWorldState,
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(`Unlocked bridge to ${config.emoji} ${config.name}!`),
      });

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          pearls: nextPearls,
          worldState: nextWorldState,
        },
        rollback,
        `Could not unlock ${config.name} — currency restored.`
      );
      return true;
    },

    craftCafeTreat: (recipeId) => {
      const state = get();
      const recipe = CAFE_RECIPES.find((entry) => entry.id === recipeId);
      if (!recipe) return false;

      if (state.stars < recipe.costStars) {
        set({
          toast: pushToast(`Need ${recipe.costStars} Stars to craft ${recipe.name}!`),
        });
        return false;
      }

      const rollback = {
        stars: state.stars,
        pearls: state.pearls,
        bagItems: state.bagItems,
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const nextStars = state.stars - recipe.costStars;
      const nextPearls = state.pearls + recipe.pearlReward;
      const nextBag = addItemToBag(state.bagItems, {
        id: `treat-${recipe.id}`,
        name: recipe.name,
        emoji: recipe.emoji,
        rarity: recipe.pearlReward >= 7 ? 'Rare' : recipe.pearlReward >= 5 ? 'Sweet' : 'Cozy',
        description: recipe.description,
      });
      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        treatsCraftedCount: state.worldState.treatsCraftedCount + 1,
      };

      const cafeTarget: [number, number, number] | null =
        state.sceneLocation === 'island' && state.worldState.unlockedIslets.includes('cafe-deck')
          ? [-7.92, 0, 3.68]
          : null;

      set({
        stars: nextStars,
        pearls: nextPearls,
        bagItems: nextBag,
        worldState: nextWorldState,
        ...(cafeTarget ? { avatarTarget: cafeTarget, localSitSpot: null, walkMarker: null } : {}),
        celebrateNonce: state.celebrateNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(`Crafted ${recipe.emoji} ${recipe.name}!`, undefined, recipe.pearlReward),
      });

      if (cafeTarget) {
        publishLocalHangout({ position: cafeTarget, sitSpot: null }, true);
      }

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          pearls: nextPearls,
          bagItems: nextBag,
          worldState: nextWorldState,
        },
        rollback,
        `Could not craft ${recipe.name} — Stars restored.`
      );
      return true;
    },

    startFishing: () => {
      const state = get();
      const needsExitCottage = state.sceneLocation === 'cottage';
      const nextSceneLocation: SceneLocation = needsExitCottage ? 'island' : state.sceneLocation;
      let pierTarget: [number, number, number] = [3.62, -0.06, 7.05];
      if (nextSceneLocation === 'mystery') {
        const layout = generateMysteryIsland(
          state.worldState.mysteryIsland.seed,
          state.worldState.mysteryIsland.biome
        );
        pierTarget = [layout.pierPos[0], -0.06, layout.pierPos[2] + 0.55];
      }
      set({
        sceneLocation: nextSceneLocation,
        activeTab: 'explore',
        avatarTarget: pierTarget,
        walkMarker: null,
        localSitSpot: null,
        settingsOpen: false,
        islandPickerOpen: false,
        mailboxOpen: false,
        chatOpen: false,
        decorateMode: false,
        gardenOpen: false,
        cafeOpen: false,
        photoMode: false,
        outdoorDecorOpen: false,
        mysteryModalOpen: false,
        fishing: {
          phase: 'casting',
          lastCatch: null,
          coopBonus: false,
        },
      });
      publishLocalHangout(
        { sceneLocation: nextSceneLocation, position: pierTarget, sitSpot: null },
        true
      );
    },

    setFishingPhase: (phase) => {
      set((prev) => ({
        fishing: {
          ...prev.fishing,
          phase,
        },
      }));
    },

    reelFish: () => {
      const state = get();
      if (state.fishing.phase !== 'biting') return null;

      // Weighted rarity roll across FISH_CATALOG (boosted Rare odds on Mystery Islands!)
      const roll = Math.random();
      const isMystery = state.sceneLocation === 'mystery';
      const rareCutoff = isMystery ? 0.45 : 0.18;
      const sweetCutoff = isMystery ? 0.82 : 0.55;
      const targetRarity = roll < rareCutoff ? 'Rare' : roll < sweetCutoff ? 'Sweet' : 'Cozy';
      const candidates = FISH_CATALOG.filter((f) => f.rarity === targetRarity);
      const pool = candidates.length > 0 ? candidates : FISH_CATALOG;
      const picked = pool[Math.floor(Math.random() * pool.length)];

      const coopBonus = state.peerPresence.online;
      const earnedStars = picked.starReward;
      const earnedPearls = picked.pearlReward + (coopBonus ? 2 : 0);

      const rollback = {
        stars: state.stars,
        pearls: state.pearls,
        bagItems: state.bagItems,
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const nextStars = state.stars + earnedStars;
      const nextPearls = state.pearls + earnedPearls;
      const nextBag = addItemToBag(state.bagItems, {
        id: picked.id,
        name: picked.name,
        emoji: picked.emoji,
        rarity: picked.rarity,
        description: picked.description,
      });
      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        fishCaughtCount: state.worldState.fishCaughtCount + 1,
      };

      set({
        stars: nextStars,
        pearls: nextPearls,
        bagItems: nextBag,
        worldState: nextWorldState,
        fishing: {
          phase: 'caught',
          lastCatch: picked,
          coopBonus,
        },
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(
          coopBonus
            ? `Co-op catch! ${picked.emoji} ${picked.name} (+2 🦪 luck!)`
            : `Caught ${picked.emoji} ${picked.name}!`,
          earnedStars,
          earnedPearls
        ),
      });

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          pearls: nextPearls,
          bagItems: nextBag,
          worldState: nextWorldState,
        },
        rollback,
        'Could not save fishing catch — restored previous balance.'
      );

      return picked;
    },

    cancelFishing: () => {
      set({
        fishing: { ...IDLE_FISHING_STATE },
      });
    },

    triggerCoupleInteraction: (kind) => {
      const state = get();
      const meta = COUPLE_INTERACTION_META[kind];
      if (!meta) return;

      const activeRole = getActivePersonaRole(state);
      const nextNonce = state.localCoupleNonce + 1;
      const now = Date.now();

      set((prev) => ({
        localCoupleInteraction: kind,
        localCoupleNonce: nextNonce,
        celebrateNonce: prev.celebrateNonce + 1,
        speechBubbles: {
          ...prev.speechBubbles,
          [activeRole]: {
            text: meta.bubble,
            emote: meta.emote,
            expiresAt: now + 3800,
            nonce: ++speechBubbleSeq,
          },
        },
        toast: pushToast(meta.toast),
      }));

      publishLocalHangout({ coupleInteraction: kind, coupleNonce: nextNonce }, false);
    },

    setWeatherMode: (mode) => {
      const state = get();
      if (state.worldState.weather === mode) return;

      const rollback = {
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        weather: mode,
      };

      const label =
        mode === 'rain'
          ? 'Cozy pastel rain falling 🌧️'
          : mode === 'petals'
            ? 'Drifting blossom petals 🌸'
            : 'Warm sunny skies ☀️';

      set({
        worldState: nextWorldState,
        updatedAt: Date.now(),
        toast: pushToast(label),
      });

      syncPlayerPatchWithRollback(
        { worldState: nextWorldState },
        rollback,
        'Could not save weather setting — restored previous weather.'
      );
    },

    setTimeOfDayMode: (mode) => {
      saveLocalTimeOfDayMode(mode);
      set({ timeOfDayMode: mode });
    },

    setGardenOpen: (open) => {
      const state = get();
      const shouldWalk = open && state.sceneLocation === 'island';
      const gardenSpot: [number, number, number] = [-2.12, 0, 0.92];
      set({
        gardenOpen: open,
        ...(open
          ? {
              activeTab: 'explore' as TabId,
              cafeOpen: false,
              photoMode: false,
              settingsOpen: false,
              islandPickerOpen: false,
              mailboxOpen: false,
              chatOpen: false,
              decorateMode: false,
              outdoorDecorOpen: false,
              mysteryModalOpen: false,
              ...(shouldWalk ? { avatarTarget: gardenSpot, localSitSpot: null, walkMarker: null } : {}),
            }
          : {}),
      });
      if (shouldWalk) {
        publishLocalHangout({ position: gardenSpot, sitSpot: null }, true);
      }
    },

    setCafeOpen: (open) =>
      set({
        cafeOpen: open,
        ...(open
          ? {
              activeTab: 'explore' as TabId,
              gardenOpen: false,
              photoMode: false,
              settingsOpen: false,
              islandPickerOpen: false,
              mailboxOpen: false,
              chatOpen: false,
              decorateMode: false,
              outdoorDecorOpen: false,
              mysteryModalOpen: false,
            }
          : {}),
      }),

    setPhotoMode: (open) =>
      set({
        photoMode: open,
        ...(open
          ? {
              activeTab: 'explore' as TabId,
              gardenOpen: false,
              cafeOpen: false,
              settingsOpen: false,
              islandPickerOpen: false,
              mailboxOpen: false,
              chatOpen: false,
              decorateMode: false,
              outdoorDecorOpen: false,
              mysteryModalOpen: false,
              fishing: { ...IDLE_FISHING_STATE },
            }
          : {}),
      }),

    setOutdoorDecorOpen: (open) =>
      set((prev) => ({
        outdoorDecorOpen: open,
        selectedOutdoorSlot: open ? (prev.selectedOutdoorSlot ?? 'yard-lamp') : prev.selectedOutdoorSlot,
        ...(open
          ? {
              activeTab: 'explore' as TabId,
              mysteryModalOpen: false,
              gardenOpen: false,
              cafeOpen: false,
              photoMode: false,
              settingsOpen: false,
              islandPickerOpen: false,
              mailboxOpen: false,
              chatOpen: false,
              decorateMode: false,
            }
          : {}),
      })),

    setSelectedOutdoorSlot: (slot) =>
      set({
        selectedOutdoorSlot: slot,
      }),

    setMysteryModalOpen: (open) =>
      set({
        mysteryModalOpen: open,
        ...(open
          ? {
              outdoorDecorOpen: false,
              gardenOpen: false,
              cafeOpen: false,
              photoMode: false,
              settingsOpen: false,
              islandPickerOpen: false,
              mailboxOpen: false,
              chatOpen: false,
              decorateMode: false,
            }
          : {}),
      }),

    buyOutdoorDecor: (itemId) => {
      const state = get();
      const item = getOutdoorDecorById(itemId);
      if (!item) return false;

      if (state.worldState.unlockedOutdoorDecorIds.includes(itemId)) {
        get().placeOutdoorDecor(item.slot, itemId);
        return true;
      }

      if (state.stars < item.costStars || state.pearls < item.costPearls) {
        const parts: string[] = [];
        if (item.costStars > 0) parts.push(`${item.costStars} ★`);
        if (item.costPearls > 0) parts.push(`${item.costPearls} 🦪`);
        set({
          toast: pushToast(`Need ${parts.join(' & ')} to unlock ${item.name}!`),
        });
        return false;
      }

      const rollback = {
        stars: state.stars,
        pearls: state.pearls,
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const nextStars = state.stars - item.costStars;
      const nextPearls = state.pearls - item.costPearls;
      const nextUnlocked = [...state.worldState.unlockedOutdoorDecorIds, itemId];
      const nextPlaced: Partial<Record<OutdoorSlotId, string>> = {
        ...state.worldState.placedOutdoorDecor,
      };

      const shouldAutoPlace =
        !nextPlaced[item.slot] || state.selectedOutdoorSlot === item.slot;
      if (shouldAutoPlace) {
        nextPlaced[item.slot] = itemId;
      }

      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        unlockedOutdoorDecorIds: nextUnlocked,
        placedOutdoorDecor: nextPlaced,
      };

      set({
        stars: nextStars,
        pearls: nextPearls,
        worldState: nextWorldState,
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(
          shouldAutoPlace
            ? `Bought & placed ${item.emoji} ${item.name}!`
            : `Unlocked ${item.emoji} ${item.name}!`
        ),
      });

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          pearls: nextPearls,
          worldState: nextWorldState,
        },
        rollback,
        `Could not buy ${item.name} — currency restored.`
      );
      return true;
    },

    placeOutdoorDecor: (slot, itemId) => {
      const state = get();
      const item = getOutdoorDecorById(itemId);
      if (!item || item.slot !== slot) return;
      if (!state.worldState.unlockedOutdoorDecorIds.includes(itemId)) return;

      const rollback = {
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        placedOutdoorDecor: {
          ...state.worldState.placedOutdoorDecor,
          [slot]: itemId,
        },
      };

      set({
        worldState: nextWorldState,
        celebrateNonce: state.celebrateNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(`Placed ${item.emoji} ${item.name} in your yard!`),
      });

      syncPlayerPatchWithRollback(
        { worldState: nextWorldState },
        rollback,
        `Could not place ${item.name} — restored yard layout.`
      );
    },

    removeOutdoorDecor: (slot) => {
      const state = get();
      const currentId = state.worldState.placedOutdoorDecor[slot];
      if (!currentId) return;

      const rollback = {
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const nextPlaced: Partial<Record<OutdoorSlotId, string>> = {
        ...state.worldState.placedOutdoorDecor,
      };
      delete nextPlaced[slot];

      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        placedOutdoorDecor: nextPlaced,
      };

      const item = getOutdoorDecorById(currentId);
      set({
        worldState: nextWorldState,
        updatedAt: Date.now(),
        toast: pushToast(item ? `Stored ${item.emoji} ${item.name} away.` : 'Stored yard decor away.'),
      });

      syncPlayerPatchWithRollback(
        { worldState: nextWorldState },
        rollback,
        'Could not remove yard decor — restored yard layout.'
      );
    },

    sailToMysteryIsland: (reroll = false) => {
      const state = get();
      const currentMystery = state.worldState.mysteryIsland;

      if (!reroll) {
        const layout = generateMysteryIsland(currentMystery.seed, currentMystery.biome);
        const spawnTarget: [number, number, number] = [...layout.spawnPos];
        set({
          sceneLocation: 'mystery',
          activeTab: 'explore',
          avatarTarget: spawnTarget,
          walkMarker: null,
          localSitSpot: null,
          fishing: { ...IDLE_FISHING_STATE },
          mysteryModalOpen: false,
          outdoorDecorOpen: false,
          decorateMode: false,
          selectedCottageSlot: null,
          settingsOpen: false,
          islandPickerOpen: false,
          mailboxOpen: false,
          gardenOpen: false,
          cafeOpen: false,
          photoMode: false,
          chatOpen: false,
          toast: pushToast(`Sailed to ${layout.biomeConfig.emoji} ${layout.biomeConfig.name}!`),
        });
        publishLocalHangout(
          { sceneLocation: 'mystery', position: spawnTarget, sitSpot: null },
          true
        );
        return true;
      }

      const today = getLocalDateKey();
      const isFreeToday =
        currentMystery.voyagesDate !== today || !currentMystery.freeVoyageUsed;
      const rerollCost = isFreeToday ? 0 : 25;

      if (state.stars < rerollCost) {
        set({
          toast: pushToast('Need 25 Stars to chart a new Mystery Island!'),
        });
        return false;
      }

      let nextSeed = 1000 + Math.floor(Math.random() * 99000);
      if (nextSeed === currentMystery.seed) {
        nextSeed = nextSeed >= 99999 ? 1000 : nextSeed + 1;
      }
      const nextBiome = pickNextMysteryBiome(nextSeed, currentMystery.biome);
      const nextMysteryIsland: MysteryIslandState = {
        seed: nextSeed,
        biome: nextBiome,
        chestOpened: false,
        foragedIndices: [],
        voyagesDate: today,
        freeVoyageUsed: true,
        totalVoyages: currentMystery.totalVoyages + 1,
      };
      const layout = generateMysteryIsland(nextSeed, nextBiome);
      const spawnTarget: [number, number, number] = [...layout.spawnPos];

      const rollback = {
        stars: state.stars,
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const nextStars = state.stars - rerollCost;
      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        mysteryIsland: nextMysteryIsland,
      };

      set({
        stars: nextStars,
        worldState: nextWorldState,
        sceneLocation: 'mystery',
        activeTab: 'explore',
        avatarTarget: spawnTarget,
        walkMarker: null,
        localSitSpot: null,
        fishing: { ...IDLE_FISHING_STATE },
        mysteryModalOpen: false,
        outdoorDecorOpen: false,
        decorateMode: false,
        selectedCottageSlot: null,
        settingsOpen: false,
        islandPickerOpen: false,
        mailboxOpen: false,
        gardenOpen: false,
        cafeOpen: false,
        photoMode: false,
        chatOpen: false,
        celebrateNonce: state.celebrateNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(
          isFreeToday
            ? `Free daily voyage! Discovered ${layout.biomeConfig.emoji} ${layout.biomeConfig.name}!`
            : `Charted ${layout.biomeConfig.emoji} ${layout.biomeConfig.name} (#${nextSeed})!`
        ),
      });

      publishLocalHangout(
        { sceneLocation: 'mystery', position: spawnTarget, sitSpot: null },
        true
      );

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          worldState: nextWorldState,
        },
        rollback,
        'Could not chart new Mystery Island — balance restored.'
      );
      return true;
    },

    returnHomeFromMystery: () => {
      const homeTarget: [number, number, number] = [2.2, 0, 4.6];
      set({
        sceneLocation: 'island',
        activeTab: 'explore',
        avatarTarget: homeTarget,
        walkMarker: null,
        localSitSpot: null,
        fishing: { ...IDLE_FISHING_STATE },
        mysteryModalOpen: false,
        outdoorDecorOpen: false,
        photoMode: false,
        toast: pushToast('Sailed back home to Cloudberry Cove! 🏡'),
      });
      publishLocalHangout(
        { sceneLocation: 'island', position: homeTarget, sitSpot: null },
        true
      );
    },

    forageMysterySpot: (idx) => {
      const state = get();
      const mystery = state.worldState.mysteryIsland;
      if (mystery.foragedIndices.includes(idx)) {
        return false;
      }

      const layout = generateMysteryIsland(mystery.seed, mystery.biome);
      const spot = layout.forageSpots.find((s) => s.idx === idx);
      if (!spot) return false;

      const rollback = {
        stars: state.stars,
        pearls: state.pearls,
        bagItems: state.bagItems,
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const starReward = 20;
      const pearlReward = 3;
      const nextStars = state.stars + starReward;
      const nextPearls = state.pearls + pearlReward;
      const nextBag = addItemToBag(state.bagItems, {
        id: `mystery-forage-${mystery.biome}-${spot.idx}`,
        name: spot.name,
        emoji: spot.emoji,
        rarity: 'Sweet',
        description: `Rare mystery keepsake foraged on ${layout.biomeConfig.name}.`,
      });
      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        mysteryIsland: {
          ...mystery,
          foragedIndices: [...mystery.foragedIndices, idx].sort((a, b) => a - b),
        },
      };

      const walkTarget: [number, number, number] = [spot.x * 0.92, 0, spot.z * 0.92];

      set({
        stars: nextStars,
        pearls: nextPearls,
        bagItems: nextBag,
        worldState: nextWorldState,
        avatarTarget: walkTarget,
        localSitSpot: null,
        walkMarker: null,
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(`Foraged ${spot.emoji} ${spot.name}!`, starReward, pearlReward),
      });

      publishLocalHangout({ position: walkTarget, sitSpot: null }, true);

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          pearls: nextPearls,
          bagItems: nextBag,
          worldState: nextWorldState,
        },
        rollback,
        `Could not save forage reward for ${spot.name} — restored previous state.`
      );
      return true;
    },

    openMysteryChest: () => {
      const state = get();
      const mystery = state.worldState.mysteryIsland;
      if (mystery.chestOpened) {
        return false;
      }

      const rarePool = COLLECTIBLE_POOL.filter((item) => item.rarity === 'Rare');
      const pool = rarePool.length > 0 ? rarePool : COLLECTIBLE_POOL;
      const picked = pool[Math.floor(Math.random() * pool.length)];

      const rollback = {
        stars: state.stars,
        pearls: state.pearls,
        bagItems: state.bagItems,
        worldState: state.worldState,
        updatedAt: state.updatedAt,
      };

      const starReward = 45;
      const pearlReward = 6;
      const nextStars = state.stars + starReward;
      const nextPearls = state.pearls + pearlReward;
      const nextBag = addItemToBag(state.bagItems, picked);
      const nextWorldState: WorldExpansionState = {
        ...state.worldState,
        mysteryIsland: {
          ...mystery,
          chestOpened: true,
        },
      };

      const layout = generateMysteryIsland(mystery.seed, mystery.biome);
      const chestWalkTarget: [number, number, number] = [
        layout.chestPos[0] * 0.85,
        0,
        layout.chestPos[2] * 0.85,
      ];

      set({
        stars: nextStars,
        pearls: nextPearls,
        bagItems: nextBag,
        worldState: nextWorldState,
        avatarTarget: chestWalkTarget,
        localSitSpot: null,
        walkMarker: null,
        celebrateNonce: state.celebrateNonce + 1,
        confettiNonce: state.confettiNonce + 1,
        updatedAt: Date.now(),
        toast: pushToast(
          `Treasure Chest! Found ${picked.emoji} ${picked.name}!`,
          starReward,
          pearlReward
        ),
      });

      publishLocalHangout({ position: chestWalkTarget, sitSpot: null }, true);

      syncPlayerPatchWithRollback(
        {
          stars: nextStars,
          pearls: nextPearls,
          bagItems: nextBag,
          worldState: nextWorldState,
        },
        rollback,
        'Could not save treasure chest reward — restored previous state.'
      );
      return true;
    },

    dismissToast: () => set({ toast: null }),

    resetAllProgress: async () => {
      if (get().syncMode === 'supabase') {
        set({
          settingsOpen: false,
          toast: pushToast('Reset is only available in LocalAdapter offline dev mode.'),
        });
        return;
      }

      await activeAdapter.clear();
      const fresh = createInitialPersistedState();
      set((prev) => ({
        ...prev,
        ...fresh,
        settingsOpen: false,
        islandPickerOpen: false,
        mailboxOpen: false,
        chatOpen: false,
        unreadChatCount: 0,
        localPersonaRole: 'player',
        peerPresence: createDefaultPeerPresence('partner', fresh.partnerName),
        speechBubbles: { player: null, partner: null },
        localEmote: null,
        localSitSpot: null,
        localCoupleInteraction: null,
        localCoupleNonce: 0,
        fishing: { ...IDLE_FISHING_STATE },
        gardenOpen: false,
        cafeOpen: false,
        photoMode: false,
        outdoorDecorOpen: false,
        selectedOutdoorSlot: null,
        mysteryModalOpen: false,
        sceneLocation: 'island',
        decorateMode: false,
        selectedCottageSlot: null,
        activeTab: 'explore',
        avatarTarget: [0, 0, 1.35],
        toast: pushToast('Island refreshed for a brand-new cozy day!'),
      }));
      persistLocal(get());
    },
  };
});
