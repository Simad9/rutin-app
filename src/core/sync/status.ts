import { create } from 'zustand'

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error'

interface SyncState {
  status: SyncStatus
  lastSyncedAt: string | null
  error: string | null
  set: (patch: Partial<Omit<SyncState, 'set'>>) => void
}

/** State UI global untuk ikon status sinkron. Data tetap di Dexie. */
export const useSyncStatus = create<SyncState>((set) => ({
  status: 'local',
  lastSyncedAt: null,
  error: null,
  set: (patch) => set(patch),
}))
