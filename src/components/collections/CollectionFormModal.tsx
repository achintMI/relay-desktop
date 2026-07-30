import { useState } from 'react';
import { Modal } from '../modals/Modal';
import { useCollectionsStore } from '../../stores/collectionsStore';
import { useUiStore } from '../../stores/uiStore';

interface CollectionFormModalProps {
  mode: 'create' | 'rename';
  collectionId?: string;
}

export function CollectionFormModal({ mode, collectionId }: CollectionFormModalProps) {
  const closeModal = useUiStore((state) => state.closeModal);
  const showToast = useUiStore((state) => state.showToast);
  const createCollection = useCollectionsStore((state) => state.createCollection);
  const renameCollection = useCollectionsStore((state) => state.renameCollection);
  const collection = useCollectionsStore((state) =>
    collectionId ? state.collections.find((c) => c.id === collectionId) : undefined,
  );

  const [name, setName] = useState(collection?.name ?? '');
  const [description, setDescription] = useState(collection?.description ?? '');

  function handleSubmit() {
    const trimmed = name.trim();
    if (!trimmed) return;

    if (mode === 'create') {
      createCollection(trimmed, description.trim());
      showToast(`Created collection "${trimmed}"`, 'success');
    } else if (collectionId) {
      renameCollection(collectionId, trimmed);
      showToast(`Renamed collection to "${trimmed}"`, 'success');
    }
    closeModal();
  }

  return (
    <Modal
      title={mode === 'create' ? 'New Collection' : 'Rename Collection'}
      onClose={closeModal}
      width="sm"
      footer={
        <>
          <button type="button" className="ghost-button" onClick={closeModal}>
            Cancel
          </button>
          <button type="button" className="primary-button" onClick={handleSubmit} disabled={!name.trim()}>
            {mode === 'create' ? 'Create' : 'Save'}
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
          <input
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Billing API"
          />
        </label>
        {mode === 'create' && (
          <label>
            Description <span className="optional">(optional)</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="What is this collection for?"
              rows={3}
            />
          </label>
        )}
      </form>
    </Modal>
  );
}
