import { Modal } from '../modals/Modal';
import { useCollectionsStore } from '../../stores/collectionsStore';
import { useEnvironmentsStore } from '../../stores/environmentsStore';
import { useUiStore } from '../../stores/uiStore';
import { NO_ENVIRONMENT_ID } from '../../utils/interpolation';
import { AuthFieldsEditor } from '../request/AuthFieldsEditor';

export function CollectionAuthModal({ collectionId }: { collectionId: string }) {
  const closeModal = useUiStore((state) => state.closeModal);
  const collection = useCollectionsStore((state) => state.collections.find((c) => c.id === collectionId));
  const setCollectionAuth = useCollectionsStore((state) => state.setCollectionAuth);
  const environments = useEnvironmentsStore((state) => state.environments);
  const activeEnvironmentId = useEnvironmentsStore((state) => state.activeEnvironmentId);
  const environment =
    environments.find((e) => e.id === activeEnvironmentId) ?? environments.find((e) => e.id === NO_ENVIRONMENT_ID) ?? environments[0];

  if (!collection) return null;

  return (
    <Modal title={`Auth · ${collection.name}`} onClose={closeModal} width="sm">
      <p className="modal-hint">Requests in this collection inherit this auth unless overridden individually.</p>
      <AuthFieldsEditor auth={collection.auth} onChange={(auth) => setCollectionAuth(collection.id, auth)} environment={environment} />
    </Modal>
  );
}
