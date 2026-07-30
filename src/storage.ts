import type {
  Collection,
  Environment,
  HistoryEntry,
  LegacyPersistedState,
  PersistedTabsState,
} from './types';

const KEYS = {
  legacy: 'relay.v1.state',
  collections: 'relay.collections.v1',
  environments: 'relay.environments.v1',
  activeEnvironmentId: 'relay.activeEnvironmentId.v1',
  history: 'relay.history.v1',
  tabs: 'relay.tabs.v1',
} as const;

export const HISTORY_CAP = 500;

export interface RelayStorage {
  loadCollections(): Collection[];
  saveCollections(collections: Collection[]): void;

  loadEnvironments(): Environment[] | null;
  saveEnvironments(environments: Environment[]): void;

  loadActiveEnvironmentId(): string | null;
  saveActiveEnvironmentId(id: string): void;

  loadHistory(): HistoryEntry[];
  saveHistory(entries: HistoryEntry[]): void;

  loadTabs(): PersistedTabsState | null;
  saveTabs(state: PersistedTabsState): void;

  loadLegacyState(): LegacyPersistedState | null;
  clearLegacyState(): void;

  /**
   * Transitional pass-through to the legacy blob, used only until Step 3
   * moves App.tsx's draft persistence onto tabsStore. Remove once that lands.
   */
  loadState(): LegacyPersistedState | null;
  saveState(state: LegacyPersistedState): void;
}

function safeGet<T>(key: string): T | null {
  const raw = localStorage.getItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function safeSet(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (caught) {
    if (caught instanceof DOMException && caught.name === 'QuotaExceededError') {
      // Degrade gracefully: history is the only unbounded-growth domain, so trim
      // it and retry once rather than losing this write outright.
      if (key === KEYS.history && Array.isArray(value) && value.length > 1) {
        safeSet(key, value.slice(0, Math.floor(value.length / 2)));
        return;
      }
      console.warn(`Relay: storage quota exceeded writing "${key}"; write dropped.`);
      return;
    }
    throw caught;
  }
}

export class LocalRelayStorage implements RelayStorage {
  loadCollections(): Collection[] {
    return safeGet<Collection[]>(KEYS.collections) ?? [];
  }

  saveCollections(collections: Collection[]): void {
    safeSet(KEYS.collections, collections);
  }

  loadEnvironments(): Environment[] | null {
    return safeGet<Environment[]>(KEYS.environments);
  }

  saveEnvironments(environments: Environment[]): void {
    safeSet(KEYS.environments, environments);
  }

  loadActiveEnvironmentId(): string | null {
    return localStorage.getItem(KEYS.activeEnvironmentId);
  }

  saveActiveEnvironmentId(id: string): void {
    localStorage.setItem(KEYS.activeEnvironmentId, id);
  }

  loadHistory(): HistoryEntry[] {
    return safeGet<HistoryEntry[]>(KEYS.history) ?? [];
  }

  saveHistory(entries: HistoryEntry[]): void {
    safeSet(KEYS.history, entries.slice(0, HISTORY_CAP));
  }

  loadTabs(): PersistedTabsState | null {
    return safeGet<PersistedTabsState>(KEYS.tabs);
  }

  saveTabs(state: PersistedTabsState): void {
    safeSet(KEYS.tabs, state);
  }

  loadLegacyState(): LegacyPersistedState | null {
    return safeGet<LegacyPersistedState>(KEYS.legacy);
  }

  clearLegacyState(): void {
    localStorage.removeItem(KEYS.legacy);
  }

  loadState(): LegacyPersistedState | null {
    return this.loadLegacyState();
  }

  saveState(state: LegacyPersistedState): void {
    safeSet(KEYS.legacy, state);
  }
}
