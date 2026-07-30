import { useTabsStore } from '../stores/tabsStore';
import type { SavedRequest } from '../types';

export function useOpenSavedRequest() {
  const activeTabId = useTabsStore((state) => state.activeTabId);
  const loadDraftIntoTab = useTabsStore((state) => state.loadDraftIntoTab);

  return (collectionId: string, request: SavedRequest) => {
    loadDraftIntoTab(activeTabId, request.draft, request.name, request.id, collectionId);
  };
}
