import {
  defaultSyncAdapter,
  LocalAdapter,
  LocalStorageSyncAdapter,
  type AuthSessionInfo,
  type CloudSyncAdapter,
  type CompleteQuestResult,
  type PlayerStatePatch,
  type PlayerStateSnapshot,
  type RealtimeChangeHandlers,
  type RoomMembership,
  type SyncAdapter,
} from './SyncAdapter';
import { SupabaseAdapter } from './SupabaseAdapter';

function getSupabaseEnv(): { url: string; anonKey: string } | null {
  const url =
    typeof import.meta.env.VITE_SUPABASE_URL === 'string'
      ? import.meta.env.VITE_SUPABASE_URL.trim()
      : '';
  const rawKey =
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    import.meta.env.VITE_SUPABASE_ANON_KEY;
  const anonKey = typeof rawKey === 'string' ? rawKey.trim() : '';

  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseEnv() !== null;
}

export function isCloudSyncAdapter(adapter: SyncAdapter): adapter is CloudSyncAdapter {
  return adapter.mode === 'supabase';
}

export function createSyncAdapter(): SyncAdapter {
  const env = getSupabaseEnv();
  if (env) {
    return new SupabaseAdapter(env.url, env.anonKey);
  }
  return new LocalStorageSyncAdapter();
}

export {
  defaultSyncAdapter,
  LocalAdapter,
  LocalStorageSyncAdapter,
  SupabaseAdapter,
  type AuthSessionInfo,
  type CloudSyncAdapter,
  type CompleteQuestResult,
  type PlayerStatePatch,
  type PlayerStateSnapshot,
  type RealtimeChangeHandlers,
  type RoomMembership,
  type SyncAdapter,
};
