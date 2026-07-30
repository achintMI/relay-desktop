import { useTabsStore } from '../stores/tabsStore';
import type { HistoryEntry } from '../types';

export function useRestoreHistoryEntry() {
  const activeTabId = useTabsStore((state) => state.activeTabId);
  const loadDraftIntoTab = useTabsStore((state) => state.loadDraftIntoTab);

  return (entry: HistoryEntry) => {
    const { method, url, headers, body, bodyLanguage, auth, timeoutMs } = entry.request;
    loadDraftIntoTab(
      activeTabId,
      { method, url, headers, body, bodyLanguage, auth, timeoutMs },
      'Restored from history',
      null,
      null,
    );
  };
}
