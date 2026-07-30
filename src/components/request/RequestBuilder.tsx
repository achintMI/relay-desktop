import { useState } from 'react';
import { Code2, Save } from 'lucide-react';
import type { AuthConfig, BodyLanguage, Environment, HeaderRow, HttpMethod, RequestAuth } from '../../types';
import { HTTP_METHODS } from '../../types';
import { HeadersEditor } from './HeadersEditor';
import { BodyEditor } from './BodyEditor';
import { AuthEditor } from './AuthEditor';
import { VariableAwareInput } from './VariableAwareInput';
import { useUiStore } from '../../stores/uiStore';
import { IS_MAC } from '../../utils/platform';
import { getMethodColorClass } from '../../utils/http';

type EditorTab = 'headers' | 'body' | 'auth';

interface RequestBuilderProps {
  panelHeight: number;
  method: HttpMethod;
  onMethodChange: (method: HttpMethod) => void;
  url: string;
  onUrlChange: (url: string) => void;
  onSend: () => void;
  isSending: boolean;
  unresolvedVariables: string[];
  timeoutMs: number;
  onTimeoutChange: (timeoutMs: number) => void;
  headers: HeaderRow[];
  onUpdateHeader: (id: string, field: keyof HeaderRow, value: string | boolean) => void;
  onAddHeader: () => void;
  onRemoveHeader: (id: string) => void;
  body: string;
  bodyLanguage: BodyLanguage;
  onBodyChange: (value: string) => void;
  onBodyLanguageChange: (language: BodyLanguage) => void;
  onBodyBlur: () => void;
  tabTitle: string;
  isDirty: boolean;
  isBound: boolean;
  onSave: () => void;
  environment: Environment;
  auth: RequestAuth;
  onAuthChange: (auth: RequestAuth) => void;
  collectionAuth: AuthConfig | undefined;
}

export function RequestBuilder({
  panelHeight,
  method,
  onMethodChange,
  url,
  onUrlChange,
  onSend,
  isSending,
  unresolvedVariables,
  timeoutMs,
  onTimeoutChange,
  headers,
  onUpdateHeader,
  onAddHeader,
  onRemoveHeader,
  body,
  bodyLanguage,
  onBodyChange,
  onBodyLanguageChange,
  onBodyBlur,
  tabTitle,
  isDirty,
  isBound,
  onSave,
  environment,
  auth,
  onAuthChange,
  collectionAuth,
}: RequestBuilderProps) {
  const [editorTab, setEditorTab] = useState<EditorTab>('headers');
  const codeSnippetPanelOpen = useUiStore((state) => state.codeSnippetPanelOpen);
  const setCodeSnippetPanelOpen = useUiStore((state) => state.setCodeSnippetPanelOpen);

  return (
    <section className="request-panel" style={{ height: panelHeight }}>
      <div className="request-title-row">
        <span className="request-title">
          {tabTitle}
          {isDirty && <span className="dirty-dot" title="Unsaved changes" />}
        </span>
        <div className="request-title-actions">
          <button
            type="button"
            className={`ghost-button ${codeSnippetPanelOpen ? 'active' : ''}`}
            onClick={() => setCodeSnippetPanelOpen(!codeSnippetPanelOpen)}
            title="View code snippet"
          >
            <Code2 size={13} />
            Code
          </button>
          <button type="button" className="ghost-button save-button" onClick={onSave} disabled={isBound && !isDirty}>
            <Save size={13} />
            {isBound ? 'Save' : 'Save as...'}
          </button>
        </div>
      </div>
      <div className="request-row">
        <select
          className={`method-select mono ${getMethodColorClass(method)}`}
          value={method}
          onChange={(event) => onMethodChange(event.target.value as HttpMethod)}
          aria-label="HTTP method"
        >
          {HTTP_METHODS.map((item) => (
            <option key={item} value={item} className={getMethodColorClass(item)}>
              {item}
            </option>
          ))}
        </select>

        <VariableAwareInput
          className="url-input"
          value={url}
          onChange={onUrlChange}
          environment={environment}
          placeholder="https://api.example.com/resource"
          ariaLabel="Request URL"
        />

        <button
          className="send-button"
          type="button"
          onClick={onSend}
          disabled={isSending}
          title="Send (Ctrl/Cmd + Enter)"
        >
          {isSending ? 'Sending…' : 'Send'}
          <span className="hint">{IS_MAC ? '⌘↵' : 'Ctrl+↵'}</span>
        </button>
      </div>

      {unresolvedVariables.length > 0 && (
        <div className="warning-banner" role="alert" title={`Missing: ${unresolvedVariables.join(', ')}`}>
          Unresolved variables: {unresolvedVariables.join(', ')}
        </div>
      )}

      <div className="editor-card">
        <div className="editor-tabs" role="tablist" aria-label="Request editor tabs">
          <button
            type="button"
            role="tab"
            aria-selected={editorTab === 'headers'}
            className={editorTab === 'headers' ? 'active' : ''}
            onClick={() => setEditorTab('headers')}
          >
            Headers
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={editorTab === 'body'}
            className={editorTab === 'body' ? 'active' : ''}
            onClick={() => setEditorTab('body')}
          >
            Body
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={editorTab === 'auth'}
            className={editorTab === 'auth' ? 'active' : ''}
            onClick={() => setEditorTab('auth')}
          >
            Auth
          </button>
          <div className="inline-controls">
            <label>
              Timeout (ms)
              <input
                className="mono timeout-input"
                type="number"
                min={1000}
                value={timeoutMs}
                onChange={(event) => onTimeoutChange(Number(event.target.value))}
                aria-label="Timeout in milliseconds"
              />
            </label>
          </div>
        </div>

        {editorTab === 'headers' && (
          <HeadersEditor
            headers={headers}
            onUpdate={onUpdateHeader}
            onAdd={onAddHeader}
            onRemove={onRemoveHeader}
            environment={environment}
          />
        )}
        {editorTab === 'body' && (
          <BodyEditor
            body={body}
            bodyLanguage={bodyLanguage}
            onBodyChange={onBodyChange}
            onBodyLanguageChange={onBodyLanguageChange}
            onBlur={onBodyBlur}
            environment={environment}
          />
        )}
        {editorTab === 'auth' && (
          <AuthEditor
            auth={auth}
            onChange={onAuthChange}
            environment={environment}
            isBound={isBound}
            collectionAuth={collectionAuth}
          />
        )}
      </div>
    </section>
  );
}
