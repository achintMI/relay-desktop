import { useMemo } from 'react';
import { FolderPlus, Plus, Search } from 'lucide-react';
import { HTTP_METHODS } from '../../types';
import { getMethodColorClass } from '../../utils/http';
import { useCollectionsStore } from '../../stores/collectionsStore';
import { useUiStore } from '../../stores/uiStore';
import { CollectionItem } from '../collections/CollectionItem';
import { HistoryPanel } from '../history/HistoryPanel';

export function Sidebar() {
  const collections = useCollectionsStore((state) => state.collections);
  const openModal = useUiStore((state) => state.openModal);
  const search = useUiStore((state) => state.sidebarSearch);
  const setSearch = useUiStore((state) => state.setSidebarSearch);
  const methodFilter = useUiStore((state) => state.sidebarMethodFilter);
  const toggleMethodFilter = useUiStore((state) => state.toggleSidebarMethodFilter);
  const sidebarView = useUiStore((state) => state.sidebarView);
  const setSidebarView = useUiStore((state) => state.setSidebarView);

  const query = search.trim().toLowerCase();
  const isSearching = query.length > 0;
  const isFiltering = isSearching || methodFilter.length > 0;

  const visibleCollections = useMemo(() => {
    if (!isFiltering) {
      return collections.map((collection) => ({ collection, visibleRequestIds: null as Set<string> | null }));
    }
    return collections
      .map((collection) => {
        const matchIds = collection.requests
          .filter(
            (r) =>
              (!isSearching || r.name.toLowerCase().includes(query)) &&
              (methodFilter.length === 0 || methodFilter.includes(r.draft.method)),
          )
          .map((r) => r.id);
        return { collection, visibleRequestIds: new Set(matchIds) };
      })
      .filter((entry) => entry.visibleRequestIds.size > 0);
  }, [collections, isFiltering, isSearching, query, methodFilter]);

  return (
    <aside className="sidebar">
      <div className="sidebar-view-toggle" role="tablist" aria-label="Sidebar view">
        <button
          type="button"
          role="tab"
          aria-selected={sidebarView === 'collections'}
          className={sidebarView === 'collections' ? 'active' : ''}
          onClick={() => setSidebarView('collections')}
        >
          Collections
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sidebarView === 'history'}
          className={sidebarView === 'history' ? 'active' : ''}
          onClick={() => setSidebarView('history')}
        >
          History
        </button>
      </div>

      {sidebarView === 'history' ? (
        <HistoryPanel />
      ) : (
        <>
          <div className="sidebar-head">
            <h2>Collections</h2>
            <button
              type="button"
              className="icon-btn icon-btn-ghost"
              aria-label="New collection"
              onClick={() => openModal({ type: 'createCollection' })}
            >
              <Plus size={15} />
            </button>
          </div>

          <div className="sidebar-search">
            <Search size={13} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search requests..."
              aria-label="Search requests"
            />
          </div>

          <div className="method-filter-row" role="group" aria-label="Filter by method">
            {HTTP_METHODS.map((method) => (
              <button
                key={method}
                type="button"
                className={`method-filter-chip ${getMethodColorClass(method)} ${
                  methodFilter.includes(method) ? 'active' : ''
                }`}
                aria-pressed={methodFilter.includes(method)}
                onClick={() => toggleMethodFilter(method)}
              >
                {method}
              </button>
            ))}
          </div>

          <div className="collection-list">
            {collections.length === 0 ? (
              <div className="sidebar-empty">
                <FolderPlus size={22} />
                <p>No collections yet.</p>
                <p className="muted">Save a request to get started, or create an empty collection.</p>
                <button type="button" className="ghost-button" onClick={() => openModal({ type: 'createCollection' })}>
                  New Collection
                </button>
              </div>
            ) : isFiltering && visibleCollections.length === 0 ? (
              <div className="sidebar-empty">
                <p>No requests match your filters{isSearching ? ` "${search}"` : ''}.</p>
              </div>
            ) : (
              visibleCollections.map(({ collection, visibleRequestIds }) => (
                <CollectionItem
                  key={collection.id}
                  collection={collection}
                  forceExpanded={isFiltering}
                  visibleRequestIds={visibleRequestIds}
                />
              ))
            )}
          </div>
        </>
      )}
    </aside>
  );
}
