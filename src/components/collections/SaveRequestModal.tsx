import { useState } from 'react';
import { Modal } from '../modals/Modal';
import { useCollectionsStore } from '../../stores/collectionsStore';
import { useTabsStore } from '../../stores/tabsStore';
import { useUiStore } from '../../stores/uiStore';

const NEW_COLLECTION_VALUE = '__new__';

export function SaveRequestModal({ collectionId }: { collectionId?: string }) {
  const closeModal = useUiStore((state) => state.closeModal);
  const showToast = useUiStore((state) => state.showToast);
  const collections = useCollectionsStore((state) => state.collections);
  const createCollection = useCollectionsStore((state) => state.createCollection);
  const saveRequest = useCollectionsStore((state) => state.saveRequest);

  const tabs = useTabsStore((state) => state.tabs);
  const activeTabId = useTabsStore((state) => state.activeTabId);
  const markClean = useTabsStore((state) => state.markClean);
  const renameTab = useTabsStore((state) => state.renameTab);
  const activeTab = tabs.find((t) => t.id === activeTabId);

  const [name, setName] = useState('');
  const [selectedCollectionId, setSelectedCollectionId] = useState(
    collectionId ?? collections[0]?.id ?? NEW_COLLECTION_VALUE,
  );
  const [newCollectionName, setNewCollectionName] = useState('');

  if (!activeTab) return null;
  const tab = activeTab;

  const isCreatingNew = selectedCollectionId === NEW_COLLECTION_VALUE;
  const canSubmit = name.trim().length > 0 && (!isCreatingNew || newCollectionName.trim().length > 0);

  function handleSubmit() {
    const trimmedName = name.trim();
    if (!trimmedName) return;

    const targetCollectionId = isCreatingNew ? createCollection(newCollectionName.trim()) : selectedCollectionId;
    if (!targetCollectionId) return;

    const requestId = saveRequest(targetCollectionId, trimmedName, tab.draft);
    markClean(tab.id, requestId, targetCollectionId);
    renameTab(tab.id, trimmedName);
    showToast(`Saved "${trimmedName}"`, 'success');
    closeModal();
  }

  return (
    <Modal
      title="Save Request"
      onClose={closeModal}
      width="sm"
      footer={
        <>
          <button type="button" className="ghost-button" onClick={closeModal}>
            Cancel
          </button>
          <button type="button" className="primary-button" onClick={handleSubmit} disabled={!canSubmit}>
            Save
          </button>
        </>
      }
    >
      <form
        className="form-grid"
        onSubmit={(event) => {
          event.preventDefault();
          handleSubmit();
        }}
      >
        <label>
          Request name
          <input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Get user by ID" />
        </label>
        <label>
          Collection
          <select value={selectedCollectionId} onChange={(event) => setSelectedCollectionId(event.target.value)}>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
            <option value={NEW_COLLECTION_VALUE}>+ New collection...</option>
          </select>
        </label>
        {isCreatingNew && (
          <label>
            New collection name
            <input
              value={newCollectionName}
              onChange={(event) => setNewCollectionName(event.target.value)}
              placeholder="e.g. Billing API"
            />
          </label>
        )}
      </form>
    </Modal>
  );
}
