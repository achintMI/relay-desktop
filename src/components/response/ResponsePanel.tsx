import type { RequestError, ResponseData } from '../../types';
import { formatBytes } from '../../utils/formatting';
import { getStatusColorClass, sanitizeHtml } from '../../utils/http';
import { HighlightedJson } from './HighlightedJson';
import { ResponseSkeleton } from './ResponseSkeleton';

export type BodyViewMode = 'raw' | 'preview';
export type ResponseTab = 'body' | 'headers';

interface ResponsePanelProps {
  isSending: boolean;
  error: RequestError | null;
  response: ResponseData | null;
  responseTab: ResponseTab;
  onResponseTabChange: (tab: ResponseTab) => void;
  bodyViewMode: BodyViewMode;
  onBodyViewModeChange: (mode: BodyViewMode) => void;
}

export function ResponsePanel({
  isSending,
  error,
  response,
  responseTab,
  onResponseTabChange,
  bodyViewMode,
  onBodyViewModeChange,
}: ResponsePanelProps) {
  const responseIsHtml = response?.contentType.includes('text/html') ?? false;
  const canShowPreview = Boolean(responseIsHtml && response);
  const statusClass = response ? getStatusColorClass(response.status) : '';

  return (
    <section className="response-panel" aria-live="polite">
      <div className="response-header">
        <h2>Response</h2>
        {response && (
          <div className="response-meta">
            <span className={`status-pill ${statusClass}`}>
              {response.status} {response.statusText}
            </span>
            <span>{response.responseTimeMs} ms</span>
            <span>{formatBytes(response.sizeBytes)}</span>
          </div>
        )}
      </div>

      {isSending && <ResponseSkeleton />}

      {!isSending && error && (
        <div className={`error-card error-${error.type}`} role="alert">
          <h3>{error.title}</h3>
          <p>{error.message}</p>
          <p className="suggestion">{error.suggestion}</p>
        </div>
      )}

      {!isSending && !error && !response && (
        <div className="empty-state">
          No response yet. Send a request above to inspect status, headers, and body.
        </div>
      )}

      {!isSending && response && (
        <>
          <div className="editor-tabs" role="tablist" aria-label="Response tabs">
            <button
              type="button"
              role="tab"
              aria-selected={responseTab === 'body'}
              className={responseTab === 'body' ? 'active' : ''}
              onClick={() => onResponseTabChange('body')}
            >
              Body
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={responseTab === 'headers'}
              className={responseTab === 'headers' ? 'active' : ''}
              onClick={() => onResponseTabChange('headers')}
            >
              Headers ({response.headers.length})
            </button>
            {responseTab === 'body' && canShowPreview && (
              <div className="toggle-wrap response-view-toggle">
                <button
                  type="button"
                  className={bodyViewMode === 'raw' ? 'active' : ''}
                  onClick={() => onBodyViewModeChange('raw')}
                >
                  Raw
                </button>
                <button
                  type="button"
                  className={bodyViewMode === 'preview' ? 'active' : ''}
                  onClick={() => onBodyViewModeChange('preview')}
                >
                  Preview
                </button>
              </div>
            )}
          </div>

          {responseTab === 'headers' ? (
            <div className="headers-table mono">
              {response.headers.map((item) => (
                <div key={`${item.key}-${item.value}`} className="headers-table-row">
                  <span>{item.key}</span>
                  <span>{item.value}</span>
                </div>
              ))}
            </div>
          ) : bodyViewMode === 'preview' && canShowPreview ? (
            <iframe
              className="html-preview"
              title="HTML response preview"
              sandbox=""
              srcDoc={sanitizeHtml(response.body)}
            />
          ) : response.contentType.includes('application/json') ? (
            <HighlightedJson text={response.body} />
          ) : (
            <pre className="mono raw-body">{response.body}</pre>
          )}
        </>
      )}
    </section>
  );
}
