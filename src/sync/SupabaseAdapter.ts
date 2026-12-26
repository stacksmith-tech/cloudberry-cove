import {
  createClient,
  type RealtimeChannel,
  type Session,
  type SupabaseClient,
} from '@supabase/supabase-js';
import type {
  BagItem,
  ChatMessage,
  CottageSlotId,
  CottageState,
  CoupleInteractionType,
  EquippedOutfit,
  HangoutEmote,
  IslandId,
  MailboxMessage,
  PersistedGameState,
  PlacedFurniture,
  Quest,
  QuestAssignee,
  QuestCategory,
  QuestPace,
  QuestPriority,
  QuestUpdatePatch,
  RoomRole,
  SceneLocation,
  SitSpotId,
} from '../types/game';
import {
  canPlaceInSlot,
  COTTAGE_SLOTS,
  createDefaultCottageState,
  createDefaultMailboxMessages,
  FURNITURE_CATALOG,
  STARTER_FURNITURE_IDS,
} from '../data/furnitureCatalog';
import { sanitizeWorldState, SIT_SPOTS } from '../data/worldCatalog';
import type {
  AuthSessionInfo,
  CloudSyncAdapter,
  CompleteQuestResult,
  HangoutBroadcastPayload,
  HangoutPresencePayload,
  PlayerStatePatch,
  PlayerStateSnapshot,
  RealtimeChangeHandlers,
  RoomMembership,
} from './SyncAdapter';

interface PlayerStateRow {
  room_id: string;
  stars: number;
  pearls: number;
  level: number;
  hearts: number;
  daily_cycle_progress: number;
  total_completed: number;
  active_island: string;
  unlocked_islands: unknown;
  unlocked_items: unknown;
  equipped: unknown;
  partner_equipped?: unknown;
  bag_items: unknown;
  cottage_state?: unknown;
  mailbox_notes?: unknown;
  world_state?: unknown;
  partner_mode?: boolean | null;
  partner_name: string | null;
  updated_at: string | null;
}

interface RoomMessageRow {
  id: string;
  room_id: string;
  sender_role: string;
  sender_name: string;
  text: string;
  emote: string | null;
  created_at: string;
}

interface QuestRow {
  id: string;
  room_id: string;
  title: string;
  category: string;
  priority: string | null;
  pace: string | null;
  star_reward: number;
  pearl_reward: number;
  completed: boolean;
  passed: boolean;
  partner_only?: boolean | null;
  created_by: string | null;
  assigned_to?: string | null;
  completed_at: string | null;
  created_at: string;
}

interface RoomMemberRow {
  room_id: string;
  role: string;
}

interface CompleteQuestRpcPayload {
  already_completed?: boolean;
  leveled_up?: boolean;
  earned_stars?: number;
  earned_pearls?: number;
  quest?: QuestRow | null;
  player_state?: PlayerStateRow | null;
}

const VALID_CATEGORIES = new Set<QuestCategory>([
  'Life',
  'Health',
  'Errands',
  'Fun',
  'Self-Care',
  'Home',
  'Focus',
  'Kindness',
  'Wellness',
]);

const VALID_PRIORITIES = new Set<QuestPriority>(['low', 'normal', 'high']);
const VALID_PACES = new Set<QuestPace>(['gentle', 'today', 'anytime']);
const VALID_ROLES = new Set<RoomRole>(['player', 'partner']);
const VALID_EMOTES = new Set<HangoutEmote>(['wave', 'heart', 'jump', 'chill']);
const VALID_SCENE_LOCATIONS = new Set<SceneLocation>(['island', 'cottage', 'mystery']);
const VALID_SIT_SPOTS = new Set<SitSpotId>(Object.keys(SIT_SPOTS) as SitSpotId[]);
const VALID_COUPLE_INTERACTIONS = new Set<CoupleInteractionType>([
  'hug',
  'high-five',
  'share-tea',
]);
const VALID_ISLAND_IDS = new Set<IslandId>([
  'cloudberry-cove',
  'starlight-lagoon',
  'matcha-meadow',
]);
const VALID_FURNITURE_MAP = new Map(FURNITURE_CATALOG.map((item) => [item.id, item]));
const VALID_ROTATIONS = new Set<0 | 90 | 180 | 270>([0, 90, 180, 270]);

const DEFAULT_PARTNER_OUTFIT: EquippedOutfit = {
  hat: null,
  top: 'cloud-post-top',
  bottom: null,
  accessory: null,
};

const PLAYER_STATE_BASE_COLS = [
  'room_id',
  'stars',
  'pearls',
  'level',
  'hearts',
  'daily_cycle_progress',
  'total_completed',
  'active_island',
  'unlocked_islands',
  'unlocked_items',
  'equipped',
  'bag_items',
  'partner_mode',
  'partner_name',
  'updated_at',
] as const;

function buildPlayerStateSelect(
  includePhase4: boolean,
  includePhase6: boolean,
  includePhase7: boolean
): string {
  const cols: string[] = [...PLAYER_STATE_BASE_COLS];
  if (includePhase4) {
    cols.push('cottage_state', 'mailbox_notes');
  }
  if (includePhase6) {
    cols.push('partner_equipped');
  }
  if (includePhase7) {
    cols.push('world_state');
  }
  return cols.join(', ');
}

function isMissingColumnError(
  error: { code?: string; message?: string } | null | undefined,
  columns: string[]
): boolean {
  if (!error) return false;
  const msg = (error.message ?? '').toLowerCase();
  const mentionsCol = columns.some((c) => msg.includes(c.toLowerCase()));
  if (mentionsCol) {
    return (
      error.code === '42703' ||
      error.code === 'PGRST204' ||
      msg.includes('column') ||
      msg.includes('schema cache') ||
      msg.includes('does not exist')
    );
  }
  return error.code === '42703' || error.code === 'PGRST204';
}

function isMissingRoomMessagesTableError(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const msg = (error.message ?? '').toLowerCase();
  return (
    msg.includes('room_messages') &&
    (msg.includes('does not exist') ||
      msg.includes('relation') ||
      msg.includes('schema cache') ||
      msg.includes('could not find'))
  );
}

function toEmote(raw: unknown): HangoutEmote | null {
  if (typeof raw === 'string' && VALID_EMOTES.has(raw as HangoutEmote)) {
    return raw as HangoutEmote;
  }
  return null;
}

function toSitSpot(raw: unknown): SitSpotId | null {
  if (typeof raw === 'string' && VALID_SIT_SPOTS.has(raw as SitSpotId)) {
    return raw as SitSpotId;
  }
  return null;
}

function toCoupleInteraction(raw: unknown): CoupleInteractionType | null {
  if (
    typeof raw === 'string' &&
    VALID_COUPLE_INTERACTIONS.has(raw as CoupleInteractionType)
  ) {
    return raw as CoupleInteractionType;
  }
  return null;
}

function toSceneLocation(raw: unknown): SceneLocation {
  if (typeof raw === 'string' && VALID_SCENE_LOCATIONS.has(raw as SceneLocation)) {
    return raw as SceneLocation;
  }
  return 'island';
}

function toIslandId(raw: unknown): IslandId {
  if (typeof raw === 'string' && VALID_ISLAND_IDS.has(raw as IslandId)) {
    return raw as IslandId;
  }
  return 'cloudberry-cove';
}

function toPositionTuple(raw: unknown): [number, number, number] {
  if (
    Array.isArray(raw) &&
    raw.length >= 3 &&
    typeof raw[0] === 'number' &&
    typeof raw[1] === 'number' &&
    typeof raw[2] === 'number' &&
    Number.isFinite(raw[0]) &&
    Number.isFinite(raw[1]) &&
    Number.isFinite(raw[2])
  ) {
    return [raw[0], raw[1], raw[2]];
  }
  return [0.95, 0, -0.55];
}

function parseHangoutPresencePayload(raw: unknown): HangoutPresencePayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.role !== 'string' || !VALID_ROLES.has(obj.role as RoomRole)) {
    return null;
  }
  const role = obj.role as RoomRole;
  const name =
    typeof obj.name === 'string' && obj.name.trim()
      ? obj.name.trim().slice(0, 24)
      : role === 'partner'
        ? 'Mochi'
        : 'Cloud-Pup';
  return {
    role,
    name,
    sceneLocation: toSceneLocation(obj.sceneLocation),
    islandId: toIslandId(obj.islandId),
    position: toPositionTuple(obj.position),
    ...(obj.sitSpot !== undefined ? { sitSpot: toSitSpot(obj.sitSpot) } : {}),
    ...(obj.coupleInteraction !== undefined
      ? { coupleInteraction: toCoupleInteraction(obj.coupleInteraction) }
      : {}),
    ...(typeof obj.coupleNonce === 'number' && Number.isFinite(obj.coupleNonce)
      ? { coupleNonce: obj.coupleNonce }
      : {}),
  };
}

function parseHangoutBroadcastPayload(raw: unknown): HangoutBroadcastPayload | null {
  const base = parseHangoutPresencePayload(raw);
  if (!base) return null;
  const obj = raw as Record<string, unknown>;
  return {
    ...base,
    emote: toEmote(obj.emote),
    emoteNonce:
      typeof obj.emoteNonce === 'number' && Number.isFinite(obj.emoteNonce)
        ? obj.emoteNonce
        : undefined,
  };
}

function parseBroadcastChatMessage(raw: unknown): ChatMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== 'string' || !obj.id.trim()) return null;
  const text = typeof obj.text === 'string' ? obj.text.trim().slice(0, 160) : '';
  if (!text) return null;
  const senderRole = toRole(obj.senderRole);
  const senderName =
    typeof obj.senderName === 'string' && obj.senderName.trim()
      ? obj.senderName.trim().slice(0, 24)
      : senderRole === 'partner'
        ? 'Mochi'
        : 'Cloud-Pup';
  return {
    id: obj.id,
    senderRole,
    senderName,
    text,
    emote: toEmote(obj.emote),
    createdAt: toTimestamp(obj.createdAt as string | number | null | undefined, Date.now()),
  };
}

export function mapRoomMessageRow(row: RoomMessageRow): ChatMessage {
  const senderRole = toRole(row.sender_role);
  return {
    id: row.id,
    senderRole,
    senderName:
      typeof row.sender_name === 'string' && row.sender_name.trim()
        ? row.sender_name.trim().slice(0, 24)
        : senderRole === 'partner'
          ? 'Mochi'
          : 'Cloud-Pup',
    text: typeof row.text === 'string' ? row.text.trim().slice(0, 160) : '',
    emote: toEmote(row.emote),
    createdAt: toTimestamp(row.created_at, Date.now()),
  };
}

function mapCottageState(raw: unknown): CottageState {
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
      const placedObj = entry as Record<string, unknown>;
      const itemId = typeof placedObj.itemId === 'string' ? placedObj.itemId : null;
      if (!itemId) continue;
      const item = VALID_FURNITURE_MAP.get(itemId);
      if (!item || !unlockedSet.has(itemId) || !canPlaceInSlot(item, slot.id)) continue;
      const rawRot = placedObj.rotation;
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

function mapMailboxMessages(raw: unknown): MailboxMessage[] {
  if (!Array.isArray(raw)) {
    return createDefaultMailboxMessages();
  }
  const messages: MailboxMessage[] = [];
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
    messages.push({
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
  return messages;
}

function toTimestamp(value: string | number | null | undefined, fallback = Date.now()): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return fallback;
}

function toCategory(raw: unknown): QuestCategory {
  if (typeof raw === 'string' && VALID_CATEGORIES.has(raw as QuestCategory)) {
    return raw as QuestCategory;
  }
  return 'Life';
}

function toPriority(raw: unknown): QuestPriority {
  if (typeof raw === 'string' && VALID_PRIORITIES.has(raw as QuestPriority)) {
    return raw as QuestPriority;
  }
  return 'normal';
}

function toPace(raw: unknown): QuestPace {
  if (typeof raw === 'string' && VALID_PACES.has(raw as QuestPace)) {
    return raw as QuestPace;
  }
  return 'today';
}

function toRole(raw: unknown): RoomRole {
  if (typeof raw === 'string' && VALID_ROLES.has(raw as RoomRole)) {
    return raw as RoomRole;
  }
  return 'player';
}

function toAssignee(raw: unknown): QuestAssignee {
  if (raw === 'player' || raw === 'partner' || raw === 'both') {
    return raw;
  }
  return 'both';
}

function mapSession(session: Session | null): AuthSessionInfo | null {
  if (!session?.user) return null;
  return {
    userId: session.user.id,
    email: session.user.email ?? null,
  };
}

export function mapQuestRow(row: QuestRow): Quest {
  return {
    id: row.id,
    title: row.title,
    category: toCategory(row.category),
    priority: toPriority(row.priority),
    pace: toPace(row.pace),
    starReward: typeof row.star_reward === 'number' ? row.star_reward : 10,
    pearlReward: typeof row.pearl_reward === 'number' ? row.pearl_reward : 5,
    completed: Boolean(row.completed),
    passed: Boolean(row.passed),
    partnerOnly: Boolean(row.partner_only),
    createdBy: toRole(row.created_by),
    assignedTo: toAssignee(row.assigned_to),
    completedAt: row.completed_at ? toTimestamp(row.completed_at, Date.now()) : null,
    createdAt: toTimestamp(row.created_at, Date.now()),
  };
}

function mapEquippedOutfit(raw: unknown, fallback?: EquippedOutfit): EquippedOutfit {
  if (!raw || typeof raw !== 'object') {
    return fallback
      ? { ...fallback }
      : { hat: null, top: null, bottom: null, accessory: null };
  }
  const src = raw as Record<string, unknown>;
  return {
    hat: typeof src.hat === 'string' ? src.hat : null,
    top: typeof src.top === 'string' ? src.top : null,
    bottom: typeof src.bottom === 'string' ? src.bottom : null,
    accessory: typeof src.accessory === 'string' ? src.accessory : null,
  };
}

export function mapPlayerStateRow(row: PlayerStateRow): PlayerStateSnapshot {
  const equippedOutfit = mapEquippedOutfit(row.equipped);
  const partnerEquippedOutfit = mapEquippedOutfit(row.partner_equipped, DEFAULT_PARTNER_OUTFIT);

  return {
    stars: typeof row.stars === 'number' ? row.stars : 0,
    pearls: typeof row.pearls === 'number' ? row.pearls : 0,
    level: typeof row.level === 'number' && row.level >= 1 ? row.level : 1,
    hearts: typeof row.hearts === 'number' ? Math.max(0, Math.min(5, row.hearts)) : 0,
    dailyCycleProgress:
      typeof row.daily_cycle_progress === 'number'
        ? Math.max(1, Math.min(3, row.daily_cycle_progress))
        : 1,
    totalCompleted: typeof row.total_completed === 'number' ? row.total_completed : 0,
    activeIslandId: (row.active_island || 'cloudberry-cove') as IslandId,
    unlockedIslandIds: Array.isArray(row.unlocked_islands)
      ? (row.unlocked_islands.filter((v): v is IslandId => typeof v === 'string') as IslandId[])
      : ['cloudberry-cove'],
    unlockedOutfitIds: Array.isArray(row.unlocked_items)
      ? row.unlocked_items.filter((v): v is string => typeof v === 'string')
      : ['cloud-post-hat', 'cloud-post-top'],
    equippedOutfit,
    partnerEquippedOutfit,
    bagItems: Array.isArray(row.bag_items) ? (row.bag_items as BagItem[]) : [],
    cottageState: mapCottageState(row.cottage_state),
    mailboxMessages: mapMailboxMessages(row.mailbox_notes),
    worldState: sanitizeWorldState(row.world_state),
    partnerMode: typeof row.partner_mode === 'boolean' ? row.partner_mode : true,
    partnerName:
      typeof row.partner_name === 'string' && row.partner_name.trim()
        ? row.partner_name.trim()
        : 'Mochi',
    updatedAt: toTimestamp(row.updated_at, Date.now()),
  };
}

function toPlayerStateDbPatch(
  patch: PlayerStatePatch,
  includePhase4 = true,
  includePhase6 = true,
  includePhase7 = true
): Record<string, unknown> {
  const dbPatch: Record<string, unknown> = {
    updated_at: new Date().toISOString(),
  };

  if (patch.stars !== undefined) dbPatch.stars = patch.stars;
  if (patch.pearls !== undefined) dbPatch.pearls = patch.pearls;
  if (patch.level !== undefined) dbPatch.level = patch.level;
  if (patch.hearts !== undefined) dbPatch.hearts = patch.hearts;
  if (patch.dailyCycleProgress !== undefined) {
    dbPatch.daily_cycle_progress = patch.dailyCycleProgress;
  }
  if (patch.totalCompleted !== undefined) dbPatch.total_completed = patch.totalCompleted;
  if (patch.activeIslandId !== undefined) dbPatch.active_island = patch.activeIslandId;
  if (patch.unlockedIslandIds !== undefined) dbPatch.unlocked_islands = patch.unlockedIslandIds;
  if (patch.unlockedOutfitIds !== undefined) dbPatch.unlocked_items = patch.unlockedOutfitIds;
  if (patch.equippedOutfit !== undefined) dbPatch.equipped = patch.equippedOutfit;
  if (includePhase6 && patch.partnerEquippedOutfit !== undefined) {
    dbPatch.partner_equipped = patch.partnerEquippedOutfit;
  }
  if (patch.bagItems !== undefined) dbPatch.bag_items = patch.bagItems;
  if (includePhase4 && patch.cottageState !== undefined) {
    dbPatch.cottage_state = patch.cottageState;
  }
  if (includePhase4 && patch.mailboxMessages !== undefined) {
    dbPatch.mailbox_notes = patch.mailboxMessages;
  }
  if (includePhase7 && patch.worldState !== undefined) {
    dbPatch.world_state = patch.worldState;
  }
  if (patch.partnerMode !== undefined) dbPatch.partner_mode = patch.partnerMode;
  if (patch.partnerName !== undefined) dbPatch.partner_name = patch.partnerName;

  return dbPatch;
}

export class SupabaseAdapter implements CloudSyncAdapter {
  readonly name = 'SupabaseAdapter';
  readonly mode = 'supabase' as const;
  private readonly client: SupabaseClient;
  private channel: RealtimeChannel | null = null;
  private activeRoomId: string | null = null;
  private channelSeq = 0;
  private activeHandlers: RealtimeChangeHandlers | null = null;
  private activeUnsubscribe: (() => void) | null = null;
  private subscribePromise: Promise<() => void> | null = null;
  private subscribingRoomId: string | null = null;
  private removeChannelPromise: Promise<void> | null = null;
  private subscribeGeneration = 0;
  private channelSubscribed = false;
  private pendingPresence: HangoutPresencePayload | null = null;
  private supportsPhase4Columns = true;
  private supportsPhase6PartnerOutfit = true;
  private supportsPhase7WorldState = true;
  private supportsRoomMessagesTable = true;
  private supportsQuestAssignee = true;

  private getQuestSelectCols(): string {
    return this.supportsQuestAssignee
      ? 'id, room_id, title, category, priority, pace, star_reward, pearl_reward, completed, passed, partner_only, created_by, assigned_to, completed_at, created_at'
      : 'id, room_id, title, category, priority, pace, star_reward, pearl_reward, completed, passed, partner_only, created_by, completed_at, created_at';
  }

  constructor(url: string, anonKey: string) {
    this.client = createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }

  // Base SyncAdapter methods kept compatible (cloud store uses granular room APIs below)
  async load(): Promise<PersistedGameState | null> {
    return null;
  }

  async save(_state: PersistedGameState): Promise<void> {
    // Cloud persistence uses granular updatePlayerState / quest mutations & complete_quest RPC
  }

  subscribe(_onRemoteState: (state: PersistedGameState) => void): () => void {
    return () => {};
  }

  async clear(): Promise<void> {
    // Never wipe a remote Supabase room from a local clear() call
  }

  // Auth methods
  async getSession(): Promise<AuthSessionInfo | null> {
    const { data, error } = await this.client.auth.getSession();
    if (error) {
      throw new Error(error.message);
    }
    return mapSession(data.session);
  }

  onAuthStateChange(cb: (session: AuthSessionInfo | null) => void): () => void {
    const { data } = this.client.auth.onAuthStateChange((_event, session) => {
      cb(mapSession(session));
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }

  async signInWithPassword(
    email: string,
    password: string
  ): Promise<{ session: AuthSessionInfo | null; error: string | null }> {
    const { data, error } = await this.client.auth.signInWithPassword({
      email,
      password,
    });
    if (error) {
      return { session: null, error: error.message };
    }
    return { session: mapSession(data.session), error: null };
  }

  async signOut(): Promise<void> {
    await this.unsubscribeFromRoom();
    const { error } = await this.client.auth.signOut();
    if (error) {
      throw new Error(error.message);
    }
  }

  // Room bootstrap
  async fetchRoomMembership(userId: string): Promise<RoomMembership | null> {
    const { data, error } = await this.client
      .from('room_members')
      .select('room_id, role')
      .eq('user_id', userId)
      .limit(1)
      .maybeSingle<RoomMemberRow>();

    if (error) {
      throw new Error(error.message);
    }
    if (!data) return null;

    return {
      roomId: data.room_id,
      role: toRole(data.role),
    };
  }

  async hydrateRoom(roomId: string): Promise<{
    playerState: PlayerStateSnapshot | null;
    quests: Quest[];
    chatMessages: ChatMessage[];
  }> {
    const selectCols = buildPlayerStateSelect(
      this.supportsPhase4Columns,
      this.supportsPhase6PartnerOutfit,
      this.supportsPhase7WorldState
    );

    const messagesPromise = this.supportsRoomMessagesTable
      ? this.client
          .from('room_messages')
          .select('id, room_id, sender_role, sender_name, text, emote, created_at')
          .eq('room_id', roomId)
          .order('created_at', { ascending: false })
          .limit(60)
      : Promise.resolve({ data: [] as RoomMessageRow[], error: null });

    const [initialPlayerStateRes, questsRes, messagesRes] = await Promise.all([
      this.client
        .from('player_state')
        .select(selectCols)
        .eq('room_id', roomId)
        .maybeSingle<PlayerStateRow>(),
      this.client
        .from('quests')
        .select(this.getQuestSelectCols())
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(200),
      messagesPromise,
    ]);

    let finalQuestsRes = questsRes;
    if (
      finalQuestsRes.error &&
      this.supportsQuestAssignee &&
      isMissingColumnError(finalQuestsRes.error, ['assigned_to'])
    ) {
      this.supportsQuestAssignee = false;
      finalQuestsRes = await this.client
        .from('quests')
        .select(this.getQuestSelectCols())
        .eq('room_id', roomId)
        .order('created_at', { ascending: false })
        .limit(200);
    }

    let playerStateRes = initialPlayerStateRes;
    if (
      playerStateRes.error &&
      this.supportsPhase7WorldState &&
      isMissingColumnError(playerStateRes.error, ['world_state'])
    ) {
      // Graceful fallback for Supabase databases that have not run Phase 7 ALTER TABLE yet
      this.supportsPhase7WorldState = false;
      playerStateRes = await this.client
        .from('player_state')
        .select(
          buildPlayerStateSelect(
            this.supportsPhase4Columns,
            this.supportsPhase6PartnerOutfit,
            false
          )
        )
        .eq('room_id', roomId)
        .maybeSingle<PlayerStateRow>();
    }

    if (
      playerStateRes.error &&
      this.supportsPhase6PartnerOutfit &&
      isMissingColumnError(playerStateRes.error, ['partner_equipped'])
    ) {
      // Graceful fallback for Supabase databases that have not run Phase 6 ALTER TABLE yet
      this.supportsPhase6PartnerOutfit = false;
      playerStateRes = await this.client
        .from('player_state')
        .select(
          buildPlayerStateSelect(
            this.supportsPhase4Columns,
            false,
            this.supportsPhase7WorldState
          )
        )
        .eq('room_id', roomId)
        .maybeSingle<PlayerStateRow>();
    }

    if (
      playerStateRes.error &&
      this.supportsPhase4Columns &&
      isMissingColumnError(playerStateRes.error, ['cottage_state', 'mailbox_notes'])
    ) {
      // Graceful fallback for Supabase databases that have not run Phase 4 ALTER TABLE yet
      this.supportsPhase4Columns = false;
      playerStateRes = await this.client
        .from('player_state')
        .select(
          buildPlayerStateSelect(
            false,
            this.supportsPhase6PartnerOutfit,
            this.supportsPhase7WorldState
          )
        )
        .eq('room_id', roomId)
        .maybeSingle<PlayerStateRow>();
    }

    if (playerStateRes.error) {
      throw new Error(playerStateRes.error.message);
    }
    if (finalQuestsRes.error) {
      throw new Error(finalQuestsRes.error.message);
    }

    let chatMessages: ChatMessage[] = [];
    if (messagesRes.error) {
      if (isMissingRoomMessagesTableError(messagesRes.error)) {
        this.supportsRoomMessagesTable = false;
      }
      chatMessages = [];
    } else {
      chatMessages = ((messagesRes.data ?? []) as RoomMessageRow[])
        .map(mapRoomMessageRow)
        .filter((m) => Boolean(m.text))
        .reverse();
    }

    const playerState = playerStateRes.data ? mapPlayerStateRow(playerStateRes.data) : null;
    const quests = ((finalQuestsRes.data ?? []) as unknown as QuestRow[]).map(mapQuestRow);

    return { playerState, quests, chatMessages };
  }

  private async teardownActiveChannel(): Promise<void> {
    if (this.removeChannelPromise) {
      await this.removeChannelPromise;
    }

    const existingChannel = this.channel;
    const existingHandlers = this.activeHandlers;
    this.channel = null;
    this.channelSubscribed = false;
    this.activeRoomId = null;
    this.activeUnsubscribe = null;
    this.activeHandlers = null;

    if (!existingChannel) {
      return;
    }

    existingHandlers?.onConnectionChange?.(false);

    const teardown = this.client
      .removeChannel(existingChannel)
      .then(
        () => undefined,
        () => undefined
      )
      .finally(() => {
        if (this.removeChannelPromise === teardown) {
          this.removeChannelPromise = null;
        }
      });

    this.removeChannelPromise = teardown;
    await teardown;
  }

  async unsubscribeFromRoom(): Promise<void> {
    this.subscribeGeneration += 1;
    this.pendingPresence = null;
    await this.teardownActiveChannel();
  }

  // Single Supabase Realtime channel for quests, player_state, room_messages, broadcast & presence
  async subscribeToRoom(
    roomId: string,
    handlers: RealtimeChangeHandlers
  ): Promise<() => void> {
    // Deduplicate concurrent subscribe calls for the same room
    if (this.subscribePromise && this.subscribingRoomId === roomId) {
      this.activeHandlers = handlers;
      return this.subscribePromise;
    }

    // Deduplicate duplicate subscribe calls when already subscribed to this room
    if (!this.subscribePromise && this.channel && this.activeRoomId === roomId && this.activeUnsubscribe) {
      this.activeHandlers = handlers;
      return this.activeUnsubscribe;
    }

    const generation = ++this.subscribeGeneration;
    const previousSubscribe = this.subscribePromise;
    this.subscribingRoomId = roomId;

    const runSubscribe = (async (): Promise<() => void> => {
      if (previousSubscribe) {
        await previousSubscribe.catch(() => undefined);
      }

      // Always tear down any existing channel before creating a new one
      await this.teardownActiveChannel();

      // Abort cleanly if superseded by a newer subscribe or an explicit unsubscribe/signOut
      if (generation !== this.subscribeGeneration) {
        return () => {};
      }

      this.activeHandlers = handlers;
      const channelName = `room-${roomId}-${++this.channelSeq}`;
      const channel = this.client
        .channel(channelName, {
          config: {
            broadcast: { self: false },
          },
        })
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'quests',
            filter: `room_id=eq.${roomId}`,
          },
          (payload) => {
            if (this.channel !== channel) return;
            if (payload.eventType === 'DELETE') {
              const oldRow = payload.old as { id?: string } | null;
              if (oldRow?.id) {
                this.activeHandlers?.onQuestDelete(oldRow.id);
              }
              return;
            }

            if (payload.new && typeof payload.new === 'object') {
              this.activeHandlers?.onQuestUpsert(mapQuestRow(payload.new as QuestRow));
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'player_state',
            filter: `room_id=eq.${roomId}`,
          },
          (payload) => {
            if (this.channel !== channel) return;
            if (
              (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') &&
              payload.new &&
              typeof payload.new === 'object'
            ) {
              this.activeHandlers?.onPlayerStateChange(
                mapPlayerStateRow(payload.new as PlayerStateRow)
              );
            }
          }
        )
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'room_messages',
            filter: `room_id=eq.${roomId}`,
          },
          (payload) => {
            if (this.channel !== channel) return;
            if (payload.new && typeof payload.new === 'object') {
              const mapped = mapRoomMessageRow(payload.new as RoomMessageRow);
              if (mapped.text) {
                this.activeHandlers?.onChatMessage?.(mapped);
              }
            }
          }
        )
        .on('broadcast', { event: 'hangout_state' }, (msg) => {
          if (this.channel !== channel) return;
          const parsed = parseHangoutBroadcastPayload(msg?.payload);
          if (parsed) {
            this.activeHandlers?.onPeerBroadcast?.(parsed);
          }
        })
        .on('broadcast', { event: 'hangout_chat' }, (msg) => {
          if (this.channel !== channel) return;
          const parsed = parseBroadcastChatMessage(msg?.payload);
          if (parsed) {
            this.activeHandlers?.onChatMessage?.(parsed);
          }
        })
        .on('presence', { event: 'sync' }, () => {
          if (this.channel !== channel) return;
          const rawState = channel.presenceState<Record<string, unknown>>();
          const members: HangoutPresencePayload[] = [];
          for (const entries of Object.values(rawState)) {
            if (!Array.isArray(entries)) continue;
            for (const entry of entries) {
              const parsed = parseHangoutPresencePayload(entry);
              if (parsed) members.push(parsed);
            }
          }
          this.activeHandlers?.onPresenceSync?.(members);
        });

      this.channel = channel;
      this.activeRoomId = roomId;

      const unsubscribe = () => {
        if (this.channel === channel || (this.subscribingRoomId === roomId && generation === this.subscribeGeneration)) {
          void this.unsubscribeFromRoom();
        }
      };
      this.activeUnsubscribe = unsubscribe;

      channel.subscribe((status) => {
        if (this.channel !== channel) return;
        const isSubscribed = status === 'SUBSCRIBED';
        this.channelSubscribed = isSubscribed;
        this.activeHandlers?.onConnectionChange?.(isSubscribed);
        if (isSubscribed && this.pendingPresence) {
          void channel.track(this.pendingPresence).catch(() => undefined);
        }
      });

      return unsubscribe;
    })().finally(() => {
      if (this.subscribePromise === runSubscribe) {
        this.subscribePromise = null;
        this.subscribingRoomId = null;
      }
    });

    this.subscribePromise = runSubscribe;
    return runSubscribe;
  }

  async trackPresence(payload: HangoutPresencePayload): Promise<void> {
    this.pendingPresence = payload;
    if (!this.channel || !this.channelSubscribed) {
      return;
    }
    try {
      await this.channel.track(payload);
    } catch {
      // Non-fatal presence tracking error
    }
  }

  async broadcastHangout(payload: HangoutBroadcastPayload): Promise<void> {
    if (!this.channel || !this.channelSubscribed) {
      return;
    }
    try {
      await this.channel.send({
        type: 'broadcast',
        event: 'hangout_state',
        payload,
      });
    } catch {
      // Non-fatal broadcast error
    }
  }

  async insertChatMessage(roomId: string, msg: ChatMessage): Promise<ChatMessage> {
    // Instant live chat broadcast even before DB replication or if room_messages is not migrated yet
    if (this.channel && this.channelSubscribed) {
      void this.channel
        .send({
          type: 'broadcast',
          event: 'hangout_chat',
          payload: msg,
        })
        .catch(() => undefined);
    }

    if (!this.supportsRoomMessagesTable) {
      return msg;
    }

    const { data, error } = await this.client
      .from('room_messages')
      .insert({
        id: msg.id,
        room_id: roomId,
        sender_role: msg.senderRole,
        sender_name: msg.senderName,
        text: msg.text,
        emote: msg.emote ?? null,
        created_at: new Date(msg.createdAt).toISOString(),
      })
      .select('id, room_id, sender_role, sender_name, text, emote, created_at')
      .single<RoomMessageRow>();

    if (error) {
      if (isMissingRoomMessagesTableError(error)) {
        this.supportsRoomMessagesTable = false;
      }
      // Graceful fallback: live broadcast already delivered the message
      return msg;
    }

    return mapRoomMessageRow(data);
  }

  // Atomic quest completion RPC (prevents double-claiming rewards)
  async completeQuestAtomic(questId: string): Promise<CompleteQuestResult> {
    const { data, error } = await this.client.rpc('complete_quest', {
      p_quest_id: questId,
    });

    if (error) {
      throw new Error(error.message);
    }

    const payload = (data ?? {}) as CompleteQuestRpcPayload;
    return {
      alreadyCompleted: Boolean(payload.already_completed),
      leveledUp: Boolean(payload.leveled_up),
      earnedStars: typeof payload.earned_stars === 'number' ? payload.earned_stars : 0,
      earnedPearls: typeof payload.earned_pearls === 'number' ? payload.earned_pearls : 0,
      quest: payload.quest ? mapQuestRow(payload.quest) : null,
      playerState: payload.player_state ? mapPlayerStateRow(payload.player_state) : null,
    };
  }

  // Granular quest mutations
  async insertQuest(roomId: string, quest: Quest): Promise<Quest> {
    const buildRow = (includeAssignee: boolean) => ({
      id: quest.id,
      room_id: roomId,
      title: quest.title,
      category: quest.category,
      priority: quest.priority ?? 'normal',
      pace: quest.pace ?? 'today',
      star_reward: quest.starReward,
      pearl_reward: quest.pearlReward,
      completed: quest.completed,
      passed: quest.passed,
      partner_only: Boolean(quest.partnerOnly),
      created_by: quest.createdBy ?? 'player',
      ...(includeAssignee ? { assigned_to: quest.assignedTo ?? 'both' } : {}),
      completed_at: quest.completedAt ? new Date(quest.completedAt).toISOString() : null,
      created_at: new Date(quest.createdAt).toISOString(),
    });

    let res = await this.client
      .from('quests')
      .insert(buildRow(this.supportsQuestAssignee))
      .select(this.getQuestSelectCols())
      .single<QuestRow>();

    if (
      res.error &&
      this.supportsQuestAssignee &&
      isMissingColumnError(res.error, ['assigned_to'])
    ) {
      this.supportsQuestAssignee = false;
      res = await this.client
        .from('quests')
        .insert(buildRow(false))
        .select(this.getQuestSelectCols())
        .single<QuestRow>();
    }

    if (res.error) {
      throw new Error(res.error.message);
    }

    return mapQuestRow(res.data);
  }

  async insertQuests(roomId: string, quests: Quest[]): Promise<Quest[]> {
    if (quests.length === 0) return [];
    const buildRows = (includeAssignee: boolean) =>
      quests.map((quest) => ({
        id: quest.id,
        room_id: roomId,
        title: quest.title,
        category: quest.category,
        priority: quest.priority ?? 'normal',
        pace: quest.pace ?? 'today',
        star_reward: quest.starReward,
        pearl_reward: quest.pearlReward,
        completed: quest.completed,
        passed: quest.passed,
        partner_only: Boolean(quest.partnerOnly),
        created_by: quest.createdBy ?? 'player',
        ...(includeAssignee ? { assigned_to: quest.assignedTo ?? 'both' } : {}),
        completed_at: quest.completedAt ? new Date(quest.completedAt).toISOString() : null,
        created_at: new Date(quest.createdAt).toISOString(),
      }));

    let res = await this.client
      .from('quests')
      .insert(buildRows(this.supportsQuestAssignee))
      .select(this.getQuestSelectCols());

    if (
      res.error &&
      this.supportsQuestAssignee &&
      isMissingColumnError(res.error, ['assigned_to'])
    ) {
      this.supportsQuestAssignee = false;
      res = await this.client
        .from('quests')
        .insert(buildRows(false))
        .select(this.getQuestSelectCols());
    }

    if (res.error) {
      throw new Error(res.error.message);
    }

    return ((res.data ?? []) as unknown as QuestRow[]).map(mapQuestRow);
  }

  async updateQuest(
    roomId: string,
    questId: string,
    patch: QuestUpdatePatch & { completed?: boolean; completedAt?: number | null }
  ): Promise<Quest> {
    const buildPatch = (includeAssignee: boolean) => {
      const dbPatch: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (patch.title !== undefined) dbPatch.title = patch.title;
      if (patch.category !== undefined) dbPatch.category = patch.category;
      if (patch.priority !== undefined) dbPatch.priority = patch.priority;
      if (patch.pace !== undefined) dbPatch.pace = patch.pace;
      if (patch.starReward !== undefined) dbPatch.star_reward = patch.starReward;
      if (patch.pearlReward !== undefined) dbPatch.pearl_reward = patch.pearlReward;
      if (patch.passed !== undefined) dbPatch.passed = patch.passed;
      if (includeAssignee && patch.assignedTo !== undefined) {
        dbPatch.assigned_to = patch.assignedTo;
      }
      if (patch.completed !== undefined) dbPatch.completed = patch.completed;
      if (patch.completedAt !== undefined) {
        dbPatch.completed_at = patch.completedAt ? new Date(patch.completedAt).toISOString() : null;
      }
      return dbPatch;
    };

    let res = await this.client
      .from('quests')
      .update(buildPatch(this.supportsQuestAssignee))
      .eq('id', questId)
      .eq('room_id', roomId)
      .select(this.getQuestSelectCols())
      .single<QuestRow>();

    if (
      res.error &&
      this.supportsQuestAssignee &&
      isMissingColumnError(res.error, ['assigned_to'])
    ) {
      this.supportsQuestAssignee = false;
      res = await this.client
        .from('quests')
        .update(buildPatch(false))
        .eq('id', questId)
        .eq('room_id', roomId)
        .select(this.getQuestSelectCols())
        .single<QuestRow>();
    }

    if (res.error) {
      throw new Error(res.error.message);
    }

    return mapQuestRow(res.data);
  }

  async deleteQuest(roomId: string, questId: string): Promise<void> {
    const { error } = await this.client
      .from('quests')
      .delete()
      .eq('id', questId)
      .eq('room_id', roomId);

    if (error) {
      throw new Error(error.message);
    }
  }

  async updatePlayerState(roomId: string, patch: PlayerStatePatch): Promise<void> {
    const attemptUpdate = async () => {
      const dbPatch = toPlayerStateDbPatch(
        patch,
        this.supportsPhase4Columns,
        this.supportsPhase6PartnerOutfit,
        this.supportsPhase7WorldState
      );
      if (Object.keys(dbPatch).length <= 1) {
        return { error: null };
      }
      return this.client
        .from('player_state')
        .update(dbPatch)
        .eq('room_id', roomId);
    };

    let { error } = await attemptUpdate();

    if (
      error &&
      this.supportsPhase7WorldState &&
      isMissingColumnError(error, ['world_state'])
    ) {
      this.supportsPhase7WorldState = false;
      ({ error } = await attemptUpdate());
    }

    if (
      error &&
      this.supportsPhase6PartnerOutfit &&
      isMissingColumnError(error, ['partner_equipped'])
    ) {
      this.supportsPhase6PartnerOutfit = false;
      ({ error } = await attemptUpdate());
    }

    if (
      error &&
      this.supportsPhase4Columns &&
      isMissingColumnError(error, ['cottage_state', 'mailbox_notes'])
    ) {
      this.supportsPhase4Columns = false;
      ({ error } = await attemptUpdate());
    }

    if (error) {
      throw new Error(error.message);
    }
  }

  async restorePassedQuests(roomId: string): Promise<void> {
    const nowIso = new Date().toISOString();
    const [questsRes, stateRes] = await Promise.all([
      this.client
        .from('quests')
        .update({ passed: false, updated_at: nowIso })
        .eq('room_id', roomId)
        .eq('completed', false),
      this.client
        .from('player_state')
        .update({ daily_cycle_progress: 1, updated_at: nowIso })
        .eq('room_id', roomId),
    ]);

    if (questsRes.error) {
      throw new Error(questsRes.error.message);
    }
    if (stateRes.error) {
      throw new Error(stateRes.error.message);
    }
  }
}
