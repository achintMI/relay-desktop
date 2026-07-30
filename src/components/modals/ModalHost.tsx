import { useUiStore } from '../../stores/uiStore';
import { useCollectionsStore } from '../../stores/collectionsStore';
import { useEnvironmentsStore } from '../../stores/environmentsStore';
import { useHistoryStore } from '../../stores/historyStore';
import { useTabsStore } from '../../stores/tabsStore';
import { CollectionFormModal } from '../collections/CollectionFormModal';
import { SaveRequestModal } from '../collections/SaveRequestModal';
import { RenameRequestModal } from '../collections/RenameRequestModal';
import { CollectionAuthModal } from '../collections/CollectionAuthModal';
import { EnvironmentModal } from '../environments/EnvironmentModal';
import { CurlImportModal } from './CurlImportModal';
import { ConfirmDialog } from './ConfirmDialog';

export function ModalHost() {
  const modal = useUiStore((state) => state.modal);
  const closeModal = useUiStore((state) => state.closeModal);
  const showToast = useUiStore((state) => state.showToast);
  const deleteCollection = useCollectionsStore((state) => state.deleteCollection);
  const deleteSavedRequest = useCollectionsStore((state) => state.deleteSavedRequest);
  const collections = useCollectionsStore((state) => state.collections);
  const deleteEnvironment = useEnvironmentsStore((state) => state.deleteEnvironment);
  const environments = useEnvironmentsStore((state) => state.environments);
  const clearHistory = useHistoryStore((state) => state.clear);
  const closeTab = useTabsStore((state) => state.closeTab);
  const tabs = useTabsStore((state) => state.tabs);

  if (!modal) return null;

  switch (modal.type) {
    case 'createCollection':
      return <CollectionFormModal mode="create" />;

    case 'renameCollection':
      return <CollectionFormModal mode="rename" collectionId={modal.collectionId} />;

    case 'saveRequest':
      return <SaveRequestModal collectionId={modal.collectionId} />;

    case 'editCollectionAuth':
      return <CollectionAuthModal collectionId={modal.collectionId} />;

    case 'confirmDeleteCollection': {
      const collection = collections.find((c) => c.id === modal.collectionId);
      return (
        <ConfirmDialog
          title="Delete collection?"
          message={`"${collection?.name ?? 'This collection'}" and its ${collection?.requests.length ?? 0} saved request(s) will be permanently deleted.`}
          confirmLabel="Delete"
          danger
          onClose={closeModal}
          onConfirm={() => {
            deleteCollection(modal.collectionId);
            showToast(`Deleted "${collection?.name}"`, 'success');
          }}
        />
      );
    }

    case 'renameRequest':
      return <RenameRequestModal collectionId={modal.collectionId} requestId={modal.requestId} />;

    case 'confirmDeleteRequest': {
      const collection = collections.find((c) => c.id === modal.collectionId);
      const request = collection?.requests.find((r) => r.id === modal.requestId);
      return (
        <ConfirmDialog
          title="Delete request?"
          message={`"${request?.name ?? 'This request'}" will be permanently deleted.`}
          confirmLabel="Delete"
          danger
          onClose={closeModal}
          onConfirm={() => {
            deleteSavedRequest(modal.collectionId, modal.requestId);
            showToast(`Deleted "${request?.name}"`, 'success');
          }}
        />
      );
    }

    case 'manageEnvironments':
      return <EnvironmentModal />;

    case 'confirmDeleteEnvironment': {
      const environment = environments.find((e) => e.id === modal.environmentId);
      return (
        <ConfirmDialog
          title="Delete environment?"
          message={`"${environment?.name ?? 'This environment'}" and its variables will be permanently deleted.`}
          confirmLabel="Delete"
          danger
          onClose={closeModal}
          onConfirm={() => {
            deleteEnvironment(modal.environmentId);
            showToast(`Deleted "${environment?.name}"`, 'success');
          }}
        />
      );
    }

    case 'confirmClearHistory':
      return (
        <ConfirmDialog
          title="Clear history?"
          message="All request history will be permanently deleted. This cannot be undone."
          confirmLabel="Clear History"
          danger
          onClose={closeModal}
          onConfirm={() => {
            clearHistory();
            showToast('History cleared', 'success');
          }}
        />
      );

    case 'importCurl':
      return <CurlImportModal />;

    case 'confirmCloseTab': {
      const tab = tabs.find((t) => t.id === modal.tabId);
      return (
        <ConfirmDialog
          title="Close tab with unsaved changes?"
          message={`"${tab?.title ?? 'This tab'}" has unsaved changes that will be lost.`}
          confirmLabel="Close Tab"
          danger
          onClose={closeModal}
          onConfirm={() => closeTab(modal.tabId)}
        />
      );
    }

    default:
      return null;
  }
}
