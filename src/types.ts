export const HTTP_METHODS = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'HEAD',
  'OPTIONS',
] as const;

export type HttpMethod = (typeof HTTP_METHODS)[number];

export type BodyLanguage = 'json' | 'text' | 'xml';

export interface HeaderRow {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

export interface EnvironmentVariable {
  id: string;
  key: string;
  value: string;
  secret: boolean;
}

export interface Environment {
  id: string;
  name: string;
  variables: EnvironmentVariable[];
}

export type ResponseFamily = '2xx' | '3xx' | '4xx' | '5xx' | 'other';

export interface ResponseData {
  status: number;
  statusText: string;
  responseTimeMs: number;
  sizeBytes: number;
  headers: Array<{ key: string; value: string }>;
  body: string;
  contentType: string;
}

export type ErrorType = 'network' | 'cors' | 'timeout';

export interface RequestError {
  type: ErrorType;
  title: string;
  message: string;
  suggestion: string;
}

export interface InterpolationResult {
  output: string;
  unresolved: string[];
  /** exact resolved substrings that came from a variable marked `secret: true` */
  secretSubstrings: string[];
}

export type AuthConfig =
  | { type: 'none' }
  | { type: 'bearer'; token: string }
  | { type: 'basic'; username: string; password: string }
  | { type: 'apiKey'; key: string; value: string; placement: 'header' | 'query' };

export const NO_AUTH: AuthConfig = { type: 'none' };

/** A request-level auth setting can defer to the parent collection's auth. */
export type RequestAuth = AuthConfig | { type: 'inherit' };

export interface DraftRequest {
  method: HttpMethod;
  url: string;
  headers: HeaderRow[];
  body: string;
  bodyLanguage: BodyLanguage;
  timeoutMs: number;
  auth: RequestAuth;
}

export interface SavedRequest {
  id: string;
  name: string;
  order: number;
  draft: DraftRequest;
  createdAt: number;
  updatedAt: number;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  auth: AuthConfig;
  requests: SavedRequest[];
  createdAt: number;
  updatedAt: number;
}

export interface HistoryRequestSnapshot {
  method: HttpMethod;
  url: string;
  headers: HeaderRow[];
  body: string;
  bodyLanguage: BodyLanguage;
  auth: RequestAuth;
  timeoutMs: number;
}

export interface HistoryEntry {
  id: string;
  method: HttpMethod;
  interpolatedUrl: string;
  status: number | null;
  statusText: string;
  responseTimeMs: number | null;
  sizeBytes: number | null;
  timestamp: number;
  errorType: ErrorType | null;
  request: HistoryRequestSnapshot;
}

export interface Tab {
  id: string;
  title: string;
  draft: DraftRequest;
  sourceRequestId: string | null;
  sourceCollectionId: string | null;
  isDirty: boolean;
  createdAt: number;
}

export interface PersistedTabsState {
  tabs: Tab[];
  activeTabId: string | null;
}

/** @deprecated legacy Phase-1 shape, read once for migration then discarded */
export interface LegacyPersistedState {
  draft: {
    method: HttpMethod;
    url: string;
    headers: HeaderRow[];
    body: string;
    bodyLanguage: BodyLanguage;
    timeoutMs: number;
  };
  activeEnvironmentId: string;
}
