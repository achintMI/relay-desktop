import { Plus, Terminal, X } from 'lucide-react';
import type { Tab } from '../../types';
import { MethodBadge } from '../ui/Badge';
import { useUiStore } from '../../stores/uiStore';

interface TabStripProps {
  tabs: Tab[];
  activeTabId: string;
  onSwitch: (id: string) => void;
  onRequestClose: (tab: Tab) => void;
  onNewTab: () => void;
}

export function TabStrip({ tabs, activeTabId, onSwitch, onRequestClose, onNewTab }: TabStripProps) {
  const openModal = useUiStore((state) => state.openModal);

  return (
    <div className="tab-strip" role="tablist" aria-label="Open requests">
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tab"
          aria-selected={tab.id === activeTabId}
          className={`tab-chip ${tab.id === activeTabId ? 'active' : ''}`}
          onClick={() => onSwitch(tab.id)}
        >
          <MethodBadge method={tab.draft.method} />
          <span className="tab-title">{tab.title}</span>
          {tab.isDirty && <span className="dirty-dot" title="Unsaved changes" />}
          <button
            type="button"
            className="tab-close"
            aria-label={`Close ${tab.title}`}
            title="Close tab (Ctrl+Alt+W)"
            onClick={(event) => {
              event.stopPropagation();
              onRequestClose(tab);
            }}
          >
            <X size={12} />
          </button>
        </div>
      ))}
      <button type="button" className="tab-new" aria-label="New tab" title="New tab (Ctrl+Alt+N)" onClick={onNewTab}>
        <Plus size={14} />
      </button>
      <button
        type="button"
        className="tab-new"
        aria-label="Import cURL"
        title="Import cURL command"
        onClick={() => openModal({ type: 'importCurl' })}
      >
        <Terminal size={13} />
      </button>
    </div>
  );
}
