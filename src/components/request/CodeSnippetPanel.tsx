import { Suspense, lazy, useMemo, useState } from 'react';
import { Copy, X } from 'lucide-react';
import { useTabsStore } from '../../stores/tabsStore';
import { useEnvironmentsStore } from '../../stores/environmentsStore';
import { useCollectionsStore } from '../../stores/collectionsStore';
import { useUiStore } from '../../stores/uiStore';
import { NO_ENVIRONMENT_ID } from '../../utils/interpolation';
import { generateCodeSnippet, type ExportLanguage } from '../../utils/codeExport';

const SnippetViewer = lazy(() => import('./SnippetViewer').then((m) => ({ default: m.SnippetViewer })));

const LANGUAGE_TABS: Array<{ value: ExportLanguage; label: string }> = [
  { value: 'curl', label: 'cURL' },
  { value: 'fetch', label: 'Fetch' },
  { value: 'python', label: 'Python' },
];

export function CodeSnippetPanel({ width }: { width: number }) {
  const setCodeSnippetPanelOpen = useUiStore((state) => state.setCodeSnippetPanelOpen);
  const showToast = useUiStore((state) => state.showToast);

  const tabs = useTabsStore((state) => state.tabs);
  const activeTabId = useTabsStore((state) => state.activeTabId);
  const activeTab = tabs.find((t) => t.id === activeTabId);

  const environments = useEnvironmentsStore((state) => state.environments);
  const activeEnvironmentId = useEnvironmentsStore((state) => state.activeEnvironmentId);
  const environment =
    environments.find((e) => e.id === activeEnvironmentId) ??
    environments.find((e) => e.id === NO_ENVIRONMENT_ID) ??
    environments[0];

  const collections = useCollectionsStore((state) => state.collections);
  const collectionAuth = activeTab?.sourceCollectionId
    ? collections.find((c) => c.id === activeTab.sourceCollectionId)?.auth
    : undefined;

  const [language, setLanguage] = useState<ExportLanguage>('curl');
  const [resolveVariables, setResolveVariables] = useState(false);

  const snippet = useMemo(() => {
    if (!activeTab) return '';
    return generateCodeSnippet(language, activeTab.draft, environment, collectionAuth, resolveVariables);
  }, [activeTab, language, environment, collectionAuth, resolveVariables]);

  if (!activeTab) return null;

  async function handleCopy() {
    await navigator.clipboard.writeText(snippet);
    showToast('Copied to clipboard', 'success');
  }

  return (
    <aside className="code-snippet-panel" style={{ width }}>
      <div className="code-snippet-head">
        <h2>Code</h2>
        <button
          type="button"
          className="icon-btn icon-btn-ghost"
          aria-label="Close code panel"
          onClick={() => setCodeSnippetPanelOpen(false)}
        >
          <X size={15} />
        </button>
      </div>

      <div className="export-tabs" role="tablist" aria-label="Snippet language">
        {LANGUAGE_TABS.map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={language === tab.value}
            className={language === tab.value ? 'active' : ''}
            onClick={() => setLanguage(tab.value)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <label className="export-resolve-toggle">
        <input type="checkbox" checked={resolveVariables} onChange={(event) => setResolveVariables(event.target.checked)} />
        Resolve variables
      </label>

      <div className="export-snippet-wrap">
        <Suspense fallback={<div className="code-editor-loading">Loading…</div>}>
          <SnippetViewer code={snippet} language={language} />
        </Suspense>
        <button
          type="button"
          className="icon-btn icon-btn-ghost export-copy-btn"
          aria-label="Copy to clipboard"
          onClick={() => void handleCopy()}
        >
          <Copy size={14} />
        </button>
      </div>
    </aside>
  );
}
