import { create } from 'zustand';
import { LocalRelayStorage } from '../storage';
import type { DraftRequest, Tab } from '../types';
import { NO_AUTH } from '../types';
import { createHeaderRow, generateId } from '../utils/id';

const storage = new LocalRelayStorage();

export function createDefaultDraft(): DraftRequest {
  return {
    method: 'GET',
    url: '',
    headers: [createHeaderRow()],
    body: '',
    bodyLanguage: 'json',
    timeoutMs: 15000,
    auth: NO_AUTH,
  };
}

function createTab(partial?: { draft?: DraftRequest; title?: string; sourceRequestId?: string; sourceCollectionId?: string }): Tab {
  return {
    id: generateId(),
    title: partial?.title ?? 'Untitled Request',
    draft: partial?.draft ?? createDefaultDraft(),
    sourceRequestId: partial?.sourceRequestId ?? null,
    sourceCollectionId: partial?.sourceCollectionId ?? null,
    isDirty: false,
    createdAt: Date.now(),
  };
}

function migrateLegacyDraft(): Tab | null {
  const legacy = storage.loadLegacyState();
  if (!legacy) return null;
  storage.clearLegacyState();
  return createTab({
    title: 'Untitled Request',
    draft: {
      method: legacy.draft.method,
      url: legacy.draft.url,
      headers: legacy.draft.headers,
      body: legacy.draft.body,
      bodyLanguage: legacy.draft.bodyLanguage,
      timeoutMs: legacy.draft.timeoutMs,
      auth: NO_AUTH,
    },
  });
}

/** Seeds a fresh install with a working example so Send produces a result immediately. */
function createExampleTab(): Tab {
  return createTab({
    draft: { ...createDefaultDraft(), url: 'https://jsonplaceholder.typicode.com/todos/1' },
  });
}

function loadInitialTabs(): { tabs: Tab[]; activeTabId: string } {
  const persisted = storage.loadTabs();
  if (persisted && persisted.tabs.length > 0) {
    const activeTabId =
      persisted.activeTabId && persisted.tabs.some((t) => t.id === persisted.activeTabId)
        ? persisted.activeTabId
        : persisted.tabs[0].id;
    return { tabs: persisted.tabs, activeTabId };
  }

  const migrated = migrateLegacyDraft();
  const tab = migrated ?? createExampleTab();
  return { tabs: [tab], activeTabId: tab.id };
}

interface TabsState {
  tabs: Tab[];
  activeTabId: string;

  openTab: (options?: { draft?: DraftRequest; title?: string; sourceRequestId?: string; sourceCollectionId?: string }) => string;
  closeTab: (id: string) => void;
  setActiveTab: (id: string) => void;
  nextTab: () => void;
  prevTab: () => void;
  updateDraft: (tabId: string, patch: Partial<DraftRequest>) => void;
  renameTab: (tabId: string, title: string) => void;
  markClean: (tabId: string, sourceRequestId?: string, sourceCollectionId?: string) => void;
  /** Replaces a tab's draft wholesale and marks it clean — used when opening a saved request or history entry, as opposed to a live user edit. */
  loadDraftIntoTab: (
    tabId: string,
    draft: DraftRequest,
    title: string,
    sourceRequestId: string | null,
    sourceCollectionId: string | null,
  ) => void;
}

const initial = loadInitialTabs();

export const useTabsStore = create<TabsState>()((set, get) => ({
  tabs: initial.tabs,
  activeTabId: initial.activeTabId,

  openTab: (options) => {
    const tab = createTab(options);
    set((state) => ({ tabs: [...state.tabs, tab], activeTabId: tab.id }));
    return tab.id;
  },

  closeTab: (id) => {
    const { tabs, activeTabId } = get();
    const index = tabs.findIndex((t) => t.id === id);
    if (index === -1) return;

    const remaining = tabs.filter((t) => t.id !== id);
    if (remaining.length === 0) {
      const fresh = createTab();
      set({ tabs: [fresh], activeTabId: fresh.id });
      return;
    }

    let nextActiveId = activeTabId;
    if (activeTabId === id) {
      const fallback = tabs[index + 1] ?? tabs[index - 1];
      nextActiveId = fallback.id;
    }
    set({ tabs: remaining, activeTabId: nextActiveId });
  },

  setActiveTab: (id) => {
    if (get().tabs.some((t) => t.id === id)) set({ activeTabId: id });
  },

  nextTab: () => {
    const { tabs, activeTabId } = get();
    const index = tabs.findIndex((t) => t.id === activeTabId);
    const next = tabs[(index + 1) % tabs.length];
    if (next) set({ activeTabId: next.id });
  },

  prevTab: () => {
    const { tabs, activeTabId } = get();
    const index = tabs.findIndex((t) => t.id === activeTabId);
    const prev = tabs[(index - 1 + tabs.length) % tabs.length];
    if (prev) set({ activeTabId: prev.id });
  },

  updateDraft: (tabId, patch) => {
    set((state) => ({
      tabs: state.tabs.map((t) => (t.id === tabId ? { ...t, draft: { ...t.draft, ...patch }, isDirty: true } : t)),
    }));
  },

  renameTab: (tabId, title) => {
    set((state) => ({ tabs: state.tabs.map((t) => (t.id === tabId ? { ...t, title } : t)) }));
  },

  markClean: (tabId, sourceRequestId, sourceCollectionId) => {
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === tabId
          ? {
              ...t,
              isDirty: false,
              sourceRequestId: sourceRequestId ?? t.sourceRequestId,
              sourceCollectionId: sourceCollectionId ?? t.sourceCollectionId,
            }
          : t,
      ),
    }));
  },

  loadDraftIntoTab: (tabId, draft, title, sourceRequestId, sourceCollectionId) => {
    set((state) => ({
      tabs: state.tabs.map((t) =>
        t.id === tabId ? { ...t, draft, title, sourceRequestId, sourceCollectionId, isDirty: false } : t,
      ),
    }));
  },
}));

useTabsStore.subscribe((state) => {
  storage.saveTabs({ tabs: state.tabs, activeTabId: state.activeTabId });
});
