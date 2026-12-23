import type {
  BagItem,
  ChatMessage,
  CottageState,
  CoupleInteractionType,
  EquippedOutfit,
  HangoutEmote,
  IslandId,
  MailboxMessage,
  PersistedGameState,
  Quest,
  QuestUpdatePatch,
  RoomRole,
  SceneLocation,
  SitSpotId,
  SyncMode,
  WorldExpansionState,
} from '../types/game';

export interface AuthSessionInfo {
  userId: string;
  email: string | null;
}

export interface RoomMembership {
  roomId: string;
  role: RoomRole;
}

export interface PlayerStateSnapshot {
  stars: number;
  pearls: number;
  level: number;
  hearts: number;
  dailyCycleProgress: number;
  totalCompleted: number;
  activeIslandId: IslandId;
  unlockedIslandIds: IslandId[];
  unlockedOutfitIds: string[];
  equippedOutfit: EquippedOutfit;
  partnerEquippedOutfit: EquippedOutfit;
  bagItems: BagItem[];
  cottageState: CottageState;
  mailboxMessages: MailboxMessage[];
  chatMessages?: ChatMessage[];
  worldState: WorldExpansionState;
  partnerMode: boolean;
  partnerName: string;
  updatedAt: number;
}

export type PlayerStatePatch = Partial<Omit<PlayerStateSnapshot, 'updatedAt'>>;

export interface HangoutPresencePayload {
  role: RoomRole;
  name: string;
  sceneLocation: SceneLocation;
  islandId: IslandId;
  position: [number, number, number];
  sitSpot?: SitSpotId | null;
  coupleInteraction?: CoupleInteractionType | null;
  coupleNonce?: number;
}

export interface HangoutBroadcastPayload extends HangoutPresencePayload {
  emote?: HangoutEmote | null;
  emoteNonce?: number;
}

export interface CompleteQuestResult {
  alreadyCompleted: boolean;
  leveledUp: boolean;
  earnedStars: number;
  earnedPearls: number;
  quest: Quest | null;
  playerState: PlayerStateSnapshot | null;
}

export interface RealtimeChangeHandlers {
  onQuestUpsert: (quest: Quest) => void;
  onQuestDelete: (questId: string) => void;
  onPlayerStateChange: (state: PlayerStateSnapshot) => void;
  onChatMessage?: (message: ChatMessage) => void;
  onPeerBroadcast?: (payload: HangoutBroadcastPayload) => void;
  onPresenceSync?: (members: HangoutPresencePayload[]) => void;
  onConnectionChange?: (connected: boolean) => void;
}

/**
 * Clean persistence & realtime abstraction.
 * Offline dev uses LocalStorageSyncAdapter (also exported as LocalAdapter).
 * Cloud sync uses SupabaseAdapter implementing the same base contract plus
 * Supabase Auth, room bootstrap, single-channel Realtime, and atomic RPCs.
 */
export interface SyncAdapter {
  readonly name: string;
  readonly mode: SyncMode;
  load(): Promise<PersistedGameState | null>;
  save(state: PersistedGameState): Promise<void>;
  subscribe(onRemoteState: (state: PersistedGameState) => void): () => void;
  clear(): Promise<void>;
}

export interface CloudSyncAdapter extends SyncAdapter {
  readonly mode: 'supabase';
  getSession(): Promise<AuthSessionInfo | null>;
  onAuthStateChange(cb: (session: AuthSessionInfo | null) => void): () => void;
  signInWithPassword(
    email: string,
    password: string
  ): Promise<{ session: AuthSessionInfo | null; error: string | null }>;
  signOut(): Promise<void>;
  fetchRoomMembership(userId: string): Promise<RoomMembership | null>;
  hydrateRoom(roomId: string): Promise<{
    playerState: PlayerStateSnapshot | null;
    quests: Quest[];
    chatMessages: ChatMessage[];
  }>;
  subscribeToRoom(roomId: string, handlers: RealtimeChangeHandlers): Promise<() => void>;
  unsubscribeFromRoom(): Promise<void>;
  trackPresence(payload: HangoutPresencePayload): Promise<void>;
  broadcastHangout(payload: HangoutBroadcastPayload): Promise<void>;
  insertChatMessage(roomId: string, msg: ChatMessage): Promise<ChatMessage>;
  completeQuestAtomic(questId: string): Promise<CompleteQuestResult>;
  insertQuest(roomId: string, quest: Quest): Promise<Quest>;
  insertQuests(roomId: string, quests: Quest[]): Promise<Quest[]>;
  updateQuest(
    roomId: string,
    questId: string,
    patch: QuestUpdatePatch & { completed?: boolean; completedAt?: number | null }
  ): Promise<Quest>;
  deleteQuest(roomId: string, questId: string): Promise<void>;
  updatePlayerState(roomId: string, patch: PlayerStatePatch): Promise<void>;
  restorePassedQuests(roomId: string): Promise<void>;
}

const STORAGE_KEY = 'cloudberry_cove_state_v1';

export class LocalStorageSyncAdapter implements SyncAdapter {
  readonly name = 'LocalAdapter';
  readonly mode: SyncMode = 'local';

  async load(): Promise<PersistedGameState | null> {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as PersistedGameState;
      if (typeof parsed !== 'object' || parsed === null || typeof parsed.version !== 'number') {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  async save(state: PersistedGameState): Promise<void> {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota / Safari private browsing restrictions gracefully
    }
  }

  subscribe(onRemoteState: (state: PersistedGameState) => void): () => void {
    const handler = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue) as PersistedGameState;
        if (parsed && typeof parsed.version === 'number') {
          onRemoteState(parsed);
        }
      } catch {
        // Ignore malformed cross-tab payloads
      }
    };

    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }

  async clear(): Promise<void> {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // No-op
    }
  }
}

export { LocalStorageSyncAdapter as LocalAdapter };

export const defaultSyncAdapter: SyncAdapter = new LocalStorageSyncAdapter();
