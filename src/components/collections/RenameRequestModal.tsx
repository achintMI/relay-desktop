import { useState } from 'react';
import { Modal } from '../modals/Modal';
import { useCollectionsStore } from '../../stores/collectionsStore';
import { useTabsStore } from '../../stores/tabsStore';
import { useUiStore } from '../../stores/uiStore';

interface RenameRequestModalProps {
  collectionId: string;
  requestId: string;
}

export function RenameRequestModal({ collectionId, requestId }: RenameRequestModalProps) {
  const closeModal = useUiStore((state) => state.closeModal);
  const showToast = useUiStore((state) => state.showToast);
  const request = useCollectionsStore((state) =>
    state.collections.find((c) => c.id === collectionId)?.requests.find((r) => r.id === requestId),
  );
  const updateSavedRequest = useCollectionsStore((state) => state.updateSavedRequest);
  const tabs = useTabsStore((state) => state.tabs);
  const renameTab = useTabsStore((state) => state.renameTab);

  const [name, setName] = useState(request?.name ?? '');

  if (!request) return null;

  function handleSubmit() {
    const trimmed = name.trim();
    if (!trimmed || !request) return;

    updateSavedRequest(collectionId, requestId, trimmed, request.draft);
    for (const tab of tabs) {
      if (tab.sourceRequestId === requestId) renameTab(tab.id, trimmed);
    }
    showToast(`Renamed to "${trimmed}"`, 'success');
    closeModal();
  }

  return (
    <Modal
      title="Rename Request"
      onClose={closeModal}
      width="sm"
      footer={
        <>
          <button type="button" className="ghost-button" onClick={closeModal}>
            Cancel
          </button>
          <button type="button" className="primary-button" onClick={handleSubmit} disabled={!name.trim()}>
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
          Name
          <input autoFocus value={name} onChange={(event) => setName(event.target.value)} placeholder="Request name" />
        </label>
      </form>
    </Modal>
  );
}
