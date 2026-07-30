import { useState } from 'react';
import { Modal } from './Modal';
import { useUiStore } from '../../stores/uiStore';
import { useTabsStore } from '../../stores/tabsStore';
import { parseCurlCommand } from '../../utils/curl';

const PLACEHOLDER = `curl -X POST https://api.example.com/users \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Ada"}'`;

export function CurlImportModal() {
  const closeModal = useUiStore((state) => state.closeModal);
  const showToast = useUiStore((state) => state.showToast);
  const openTab = useTabsStore((state) => state.openTab);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  function handleImport() {
    const result = parseCurlCommand(text);
    if (!result.success || !result.draft) {
      setError(result.error ?? 'Could not parse this command.');
      return;
    }

    openTab({ draft: result.draft, title: 'Imported from cURL' });

    if (result.unsupportedFlags?.length) {
      showToast(`Imported, but ${result.unsupportedFlags.length} part(s) could not be parsed — see console.`, 'info');
      console.warn('cURL import — unparsed parts:', result.unsupportedFlags);
    } else {
      showToast('Imported from cURL', 'success');
    }
    closeModal();
  }

  return (
    <Modal
      title="Import cURL"
      onClose={closeModal}
      width="md"
      footer={
        <>
          <button type="button" className="ghost-button" onClick={closeModal}>
            Cancel
          </button>
          <button type="button" className="primary-button" onClick={handleImport} disabled={!text.trim()}>
            Import
          </button>
        </>
      }
    >
      <label className="curl-import-label">
        Paste a cURL command
        <textarea
          autoFocus
          className="mono curl-textarea"
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError(null);
          }}
          placeholder={PLACEHOLDER}
          rows={8}
          spellCheck={false}
        />
      </label>
      {error && (
        <p className="curl-import-error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}
