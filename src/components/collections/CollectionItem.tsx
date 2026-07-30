import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus } from 'lucide-react';
import { DndContext, closestCenter } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import type { Collection } from '../../types';
import { useCollectionsStore } from '../../stores/collectionsStore';
import { useUiStore } from '../../stores/uiStore';
import { useTabsStore } from '../../stores/tabsStore';
import { useOpenSavedRequest } from '../../hooks/useOpenSavedRequest';
import { KebabMenu } from '../ui/KebabMenu';
import { SavedRequestRow } from './SavedRequestRow';

interface CollectionItemProps {
  collection: Collection;
  forceExpanded: boolean;
  /** null when not searching (show everything); otherwise the request ids that matched */
  visibleRequestIds: Set<string> | null;
}

export function CollectionItem({ collection, forceExpanded, visibleRequestIds }: CollectionItemProps) {
  const [expanded, setExpanded] = useState(true);
  const isExpanded = forceExpanded || expanded;

  const openModal = useUiStore((state) => state.openModal);
  const showToast = useUiStore((state) => state.showToast);
  const duplicateCollection = useCollectionsStore((state) => state.duplicateCollection);
  const duplicateSavedRequest = useCollectionsStore((state) => state.duplicateSavedRequest);
  const reorderRequests = useCollectionsStore((state) => state.reorderRequests);

  const activeTabId = useTabsStore((state) => state.activeTabId);
  const activeSourceRequestId = useTabsStore(
    (state) => state.tabs.find((t) => t.id === activeTabId)?.sourceRequestId,
  );
  const openSavedRequest = useOpenSavedRequest();

  const sortedRequests = [...collection.requests].sort((a, b) => a.order - b.order);
  const requests = visibleRequestIds ? sortedRequests.filter((r) => visibleRequestIds.has(r.id)) : sortedRequests;

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const ids = sortedRequests.map((r) => r.id);
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from === -1 || to === -1) return;
    const reordered = [...ids];
    const [moved] = reordered.splice(from, 1);
    reordered.splice(to, 0, moved);
    reorderRequests(collection.id, reordered);
  }

  return (
    <div className="collection-item">
      <div className="collection-header" onClick={() => setExpanded((v) => !v)}>
        <span className="collapse-chevron">{isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}</span>
        <span className="collection-name">{collection.name}</span>
        <span className="collection-count">{collection.requests.length}</span>
        <div className="collection-actions" onClick={(event) => event.stopPropagation()}>
          <button
            type="button"
            className="icon-btn icon-btn-ghost"
            aria-label={`Add request to ${collection.name}`}
            onClick={() => openModal({ type: 'saveRequest', collectionId: collection.id })}
          >
            <Plus size={14} />
          </button>
          <KebabMenu
            label={`${collection.name} actions`}
            items={[
              { label: 'Rename', onSelect: () => openModal({ type: 'renameCollection', collectionId: collection.id }) },
              { label: 'Edit Auth', onSelect: () => openModal({ type: 'editCollectionAuth', collectionId: collection.id }) },
              {
                label: 'Duplicate',
                onSelect: () => {
                  duplicateCollection(collection.id);
                  showToast(`Duplicated "${collection.name}"`, 'success');
                },
              },
              {
                label: 'Delete',
                onSelect: () => openModal({ type: 'confirmDeleteCollection', collectionId: collection.id }),
                danger: true,
              },
            ]}
          />
        </div>
      </div>

      {isExpanded &&
        (requests.length === 0 ? (
          <p className="collection-empty">No requests yet.</p>
        ) : (
          <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={requests.map((r) => r.id)} strategy={verticalListSortingStrategy}>
              <div className="saved-request-list">
                {requests.map((request) => (
                  <SavedRequestRow
                    key={request.id}
                    request={request}
                    isActive={activeSourceRequestId === request.id}
                    onOpen={() => openSavedRequest(collection.id, request)}
                    onRename={() => openModal({ type: 'renameRequest', collectionId: collection.id, requestId: request.id })}
                    onDuplicate={() => {
                      duplicateSavedRequest(collection.id, request.id);
                      showToast(`Duplicated "${request.name}"`, 'success');
                    }}
                    onDelete={() =>
                      openModal({ type: 'confirmDeleteRequest', collectionId: collection.id, requestId: request.id })
                    }
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        ))}
    </div>
  );
}
