import { useEffect, useMemo, useState } from 'react';
import { TopBar } from './components/layout/TopBar';
import { Sidebar } from './components/layout/Sidebar';
import { TabStrip } from './components/tabs/TabStrip';
import { RequestBuilder } from './components/request/RequestBuilder';
import { ResponsePanel, type BodyViewMode } from './components/response/ResponsePanel';
import { ModalHost } from './components/modals/ModalHost';
import { ToastContainer } from './components/ui/ToastContainer';
import { CommandPalette } from './components/ui/CommandPalette';
import { CodeSnippetPanel } from './components/request/CodeSnippetPanel';
import type { ResponseTab } from './components/response/ResponsePanel';
import { ResizeHandle } from './components/ui/ResizeHandle';
import { useResizable } from './hooks/useResizable';
import { useTabsStore } from './stores/tabsStore';
import type { Tab } from './types';
import { useEnvironmentsStore } from './stores/environmentsStore';
import { useCollectionsStore } from './stores/collectionsStore';
import { useHistoryStore } from './stores/historyStore';
import { useUiStore } from './stores/uiStore';
import type { HeaderRow, RequestError, ResponseData } from './types';
import { NO_ENVIRONMENT_ID, interpolateVariables } from './utils/interpolation';
import { estimateBodySize, formatJsonIfValid } from './utils/formatting';
import { applyMethodBodyRule, inferRequestError, parseHeaders } from './utils/http';
import { createHeaderRow } from './utils/id';
import { applyAuth, resolveEffectiveAuth } from './utils/auth';
import { performFetch } from './utils/httpClient';

interface TabRuntimeState {
  isSending: boolean;
  response: ResponseData | null;
  error: RequestError | null;
  responseTab: ResponseTab;
  bodyViewMode: BodyViewMode;
}

const DEFAULT_RUNTIME: TabRuntimeState = {
  isSending: false,
  response: null,
  error: null,
  responseTab: 'body',
  bodyViewMode: 'raw',
};

export function App() {
  const tabs = useTabsStore((state) => state.tabs);
  const activeTabId = useTabsStore((state) => state.activeTabId);
  const updateDraft = useTabsStore((state) => state.updateDraft);
  const markClean = useTabsStore((state) => state.markClean);
  const openTab = useTabsStore((state) => state.openTab);
  const closeTab = useTabsStore((state) => state.closeTab);
  const setActiveTab = useTabsStore((state) => state.setActiveTab);
  const nextTab = useTabsStore((state) => state.nextTab);
  const prevTab = useTabsStore((state) => state.prevTab);
  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  const draft = activeTab.draft;

  const collections = useCollectionsStore((state) => state.collections);
  const updateSavedRequest = useCollectionsStore((state) => state.updateSavedRequest);
  const logHistoryEntry = useHistoryStore((state) => state.logEntry);
  const openModal = useUiStore((state) => state.openModal);
  const showToast = useUiStore((state) => state.showToast);
  const codeSnippetPanelOpen = useUiStore((state) => state.codeSnippetPanelOpen);
  const isBound = Boolean(activeTab.sourceRequestId && activeTab.sourceCollectionId);
  const sourceCollection = activeTab.sourceCollectionId
    ? collections.find((c) => c.id === activeTab.sourceCollectionId)
    : undefined;

  const environments = useEnvironmentsStore((state) => state.environments);
  const activeEnvironmentId = useEnvironmentsStore((state) => state.activeEnvironmentId);
  const activeEnvironment =
    environments.find((env) => env.id === activeEnvironmentId) ??
    environments.find((env) => env.id === NO_ENVIRONMENT_ID) ??
    environments[0];

  const [runtimeByTab, setRuntimeByTab] = useState<Record<string, TabRuntimeState>>({});
  const runtime = runtimeByTab[activeTab.id] ?? DEFAULT_RUNTIME;
  const { isSending, response, error, responseTab, bodyViewMode } = runtime;

  const sidebarResize = useResizable({
    initial: 260,
    min: 200,
    max: 480,
    direction: 'horizontal',
    storageKey: 'relay.sidebarWidth',
  });
  const requestPanelResize = useResizable({
    initial: 340,
    min: 160,
    max: 780,
    direction: 'vertical',
    storageKey: 'relay.requestPanelHeight',
  });
  const codeSnippetResize = useResizable({
    initial: 380,
    min: 280,
    max: 640,
    direction: 'horizontal',
    invert: true,
    storageKey: 'relay.codeSnippetWidth',
  });

  function patchRuntime(tabId: string, patch: Partial<TabRuntimeState>) {
    setRuntimeByTab((prev) => ({ ...prev, [tabId]: { ...(prev[tabId] ?? DEFAULT_RUNTIME), ...patch } }));
  }

  useEffect(() => {
    setRuntimeByTab((prev) => {
      const validIds = new Set(tabs.map((t) => t.id));
      let changed = false;
      const next: Record<string, TabRuntimeState> = {};
      for (const [id, value] of Object.entries(prev)) {
        if (validIds.has(id)) next[id] = value;
        else changed = true;
      }
      return changed ? next : prev;
    });
  }, [tabs]);

  const interpolatedUrl = useMemo(
    () => interpolateVariables(draft.url, activeEnvironment),
    [draft.url, activeEnvironment],
  );
  const interpolatedBody = useMemo(
    () => interpolateVariables(draft.body, activeEnvironment),
    [draft.body, activeEnvironment],
  );

  const unresolvedVariables = useMemo(() => {
    const unresolved = new Set<string>([...interpolatedUrl.unresolved, ...interpolatedBody.unresolved]);
    for (const h of draft.headers) {
      if (!h.enabled) continue;
      const keyInterpolation = interpolateVariables(h.key, activeEnvironment);
      const valueInterpolation = interpolateVariables(h.value, activeEnvironment);
      keyInterpolation.unresolved.forEach((item) => unresolved.add(item));
      valueInterpolation.unresolved.forEach((item) => unresolved.add(item));
    }
    return [...unresolved];
  }, [activeEnvironment, draft.headers, interpolatedBody.unresolved, interpolatedUrl.unresolved]);

  function requestCloseTab(tab: Tab) {
    if (tab.isDirty) {
      openModal({ type: 'confirmCloseTab', tabId: tab.id });
    } else {
      closeTab(tab.id);
    }
  }

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      const wantsSend = (event.metaKey || event.ctrlKey) && event.key === 'Enter';
      if (wantsSend) {
        event.preventDefault();
        void sendRequest();
        return;
      }

      if (event.ctrlKey && event.altKey) {
        const key = event.key.toLowerCase();
        if (key === 'n') {
          event.preventDefault();
          openTab();
        } else if (key === 'w') {
          event.preventDefault();
          requestCloseTab(activeTab);
        } else if (event.key === '[') {
          event.preventDefault();
          prevTab();
        } else if (event.key === ']') {
          event.preventDefault();
          nextTab();
        }
      }
    };

    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  });

  async function sendRequest() {
    if (isSending || !draft.url.trim()) return;
    const tabId = activeTab.id;

    patchRuntime(tabId, { isSending: true, error: null, response: null });

    const started = performance.now();
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), draft.timeoutMs);

    const secretSubstrings = new Set<string>(interpolatedUrl.secretSubstrings);
    interpolatedBody.secretSubstrings.forEach((s) => secretSubstrings.add(s));
    let requestUrl = interpolatedUrl.output;

    const historySnapshot = {
      method: draft.method,
      url: draft.url,
      headers: draft.headers,
      body: draft.body,
      bodyLanguage: draft.bodyLanguage,
      auth: draft.auth,
      timeoutMs: draft.timeoutMs,
    };

    try {
      const requestHeaders = new Headers();
      for (const row of draft.headers) {
        if (!row.enabled || !row.key.trim()) continue;
        const keyInterpolation = interpolateVariables(row.key, activeEnvironment);
        const valueInterpolation = interpolateVariables(row.value, activeEnvironment);
        keyInterpolation.secretSubstrings.forEach((s) => secretSubstrings.add(s));
        valueInterpolation.secretSubstrings.forEach((s) => secretSubstrings.add(s));
        requestHeaders.set(keyInterpolation.output.trim(), valueInterpolation.output);
      }

      const effectiveAuth = resolveEffectiveAuth(draft.auth, sourceCollection?.auth);
      requestUrl = applyAuth(effectiveAuth, interpolatedUrl.output, requestHeaders, activeEnvironment, secretSubstrings);

      const requestBody = applyMethodBodyRule(draft.method, interpolatedBody.output);
      const result = await performFetch(requestUrl, {
        method: draft.method,
        headers: requestHeaders,
        body: requestBody,
        signal: controller.signal,
      });

      const rawBody = await result.text();
      const responseTimeMs = Math.round(performance.now() - started);
      const contentType = result.headers.get('content-type') ?? 'text/plain';
      const sizeBytes = estimateBodySize(rawBody);

      patchRuntime(tabId, {
        response: {
          status: result.status,
          statusText: result.statusText,
          responseTimeMs,
          sizeBytes,
          headers: parseHeaders(result.headers),
          body: contentType.includes('application/json') ? formatJsonIfValid(rawBody) : rawBody,
          contentType,
        },
        bodyViewMode: 'raw',
        responseTab: 'body',
      });

      logHistoryEntry({
        method: draft.method,
        interpolatedUrl: requestUrl,
        secretSubstrings: [...secretSubstrings],
        request: historySnapshot,
        status: result.status,
        statusText: result.statusText,
        responseTimeMs,
        sizeBytes,
        errorType: null,
      });
    } catch (caught) {
      const requestError = inferRequestError(caught, requestUrl);
      patchRuntime(tabId, { error: requestError });

      logHistoryEntry({
        method: draft.method,
        interpolatedUrl: requestUrl,
        secretSubstrings: [...secretSubstrings],
        request: historySnapshot,
        status: null,
        statusText: '',
        responseTimeMs: null,
        sizeBytes: null,
        errorType: requestError.type,
      });
    } finally {
      clearTimeout(timeout);
      patchRuntime(tabId, { isSending: false });
    }
  }

  function updateHeader(id: string, field: keyof HeaderRow, value: string | boolean) {
    updateDraft(activeTab.id, {
      headers: draft.headers.map((h) => (h.id === id ? { ...h, [field]: value } : h)),
    });
  }

  function addHeader() {
    updateDraft(activeTab.id, { headers: [...draft.headers, createHeaderRow()] });
  }

  function removeHeader(id: string) {
    const next = draft.headers.length === 1 ? [createHeaderRow()] : draft.headers.filter((h) => h.id !== id);
    updateDraft(activeTab.id, { headers: next });
  }

  function handleBodyBlur() {
    if (draft.bodyLanguage !== 'json') return;
    updateDraft(activeTab.id, { body: formatJsonIfValid(draft.body) });
  }

  function handleSave() {
    if (isBound && activeTab.sourceCollectionId && activeTab.sourceRequestId) {
      updateSavedRequest(activeTab.sourceCollectionId, activeTab.sourceRequestId, activeTab.title, draft);
      markClean(activeTab.id);
      showToast(`Saved "${activeTab.title}"`, 'success');
    } else {
      openModal({ type: 'saveRequest' });
    }
  }

  return (
    <div className="app-shell">
      <TopBar />

      <main
        className="workspace-layout"
        style={{
          gridTemplateColumns: `${sidebarResize.size}px 10px 1fr${
            codeSnippetPanelOpen ? ` 10px ${codeSnippetResize.size}px` : ''
          }`,
        }}
      >
        <Sidebar />

        <ResizeHandle direction="horizontal" onMouseDown={sidebarResize.onMouseDown} label="Resize sidebar" />

        <div className="main-column">
          <TabStrip
            tabs={tabs}
            activeTabId={activeTab.id}
            onSwitch={setActiveTab}
            onRequestClose={requestCloseTab}
            onNewTab={() => openTab()}
          />

          <div className="grid-layout">
          <RequestBuilder
            panelHeight={requestPanelResize.size}
            method={draft.method}
            onMethodChange={(method) => updateDraft(activeTab.id, { method })}
            url={draft.url}
            onUrlChange={(url) => updateDraft(activeTab.id, { url })}
            onSend={() => void sendRequest()}
            isSending={isSending}
            unresolvedVariables={unresolvedVariables}
            timeoutMs={draft.timeoutMs}
            onTimeoutChange={(timeoutMs) => updateDraft(activeTab.id, { timeoutMs })}
            headers={draft.headers}
            onUpdateHeader={updateHeader}
            onAddHeader={addHeader}
            onRemoveHeader={removeHeader}
            body={draft.body}
            bodyLanguage={draft.bodyLanguage}
            onBodyChange={(body) => updateDraft(activeTab.id, { body })}
            onBodyLanguageChange={(bodyLanguage) => updateDraft(activeTab.id, { bodyLanguage })}
            onBodyBlur={handleBodyBlur}
            tabTitle={activeTab.title}
            isDirty={activeTab.isDirty}
            isBound={isBound}
            onSave={handleSave}
            environment={activeEnvironment}
            auth={draft.auth}
            onAuthChange={(auth) => updateDraft(activeTab.id, { auth })}
            collectionAuth={sourceCollection?.auth}
          />

          <ResizeHandle direction="vertical" onMouseDown={requestPanelResize.onMouseDown} label="Resize response panel" />

          <ResponsePanel
            isSending={isSending}
            error={error}
            response={response}
            responseTab={responseTab}
            onResponseTabChange={(tab) => patchRuntime(activeTab.id, { responseTab: tab })}
            bodyViewMode={bodyViewMode}
            onBodyViewModeChange={(mode) => patchRuntime(activeTab.id, { bodyViewMode: mode })}
          />
          </div>
        </div>

        {codeSnippetPanelOpen && (
          <>
            <ResizeHandle
              direction="horizontal"
              onMouseDown={codeSnippetResize.onMouseDown}
              label="Resize code panel"
            />
            <CodeSnippetPanel width={codeSnippetResize.size} />
          </>
        )}
      </main>

      <ModalHost />
      <ToastContainer />
      <CommandPalette onSend={() => void sendRequest()} />
    </div>
  );
}
