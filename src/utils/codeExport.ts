import type { AuthConfig, DraftRequest, Environment, HttpMethod } from '../types';
import { interpolateVariables } from './interpolation';
import { resolveEffectiveAuth } from './auth';

export type ExportLanguage = 'curl' | 'fetch' | 'python';

interface ExportRequestParts {
  method: HttpMethod;
  url: string;
  headers: Array<{ key: string; value: string }>;
  body: string;
  basicAuth: { username: string; password: string } | null;
}

function buildExportParts(
  draft: DraftRequest,
  environment: Environment,
  collectionAuth: AuthConfig | undefined,
  resolveVariables: boolean,
): ExportRequestParts {
  const resolve = (text: string) => (resolveVariables ? interpolateVariables(text, environment).output : text);

  const headers: Array<{ key: string; value: string }> = [];
  for (const row of draft.headers) {
    if (!row.enabled || !row.key.trim()) continue;
    headers.push({ key: resolve(row.key).trim(), value: resolve(row.value) });
  }

  let url = resolve(draft.url);
  let basicAuth: { username: string; password: string } | null = null;
  const effectiveAuth = resolveEffectiveAuth(draft.auth, collectionAuth);

  if (effectiveAuth.type === 'bearer') {
    const token = resolve(effectiveAuth.token);
    if (token) headers.push({ key: 'Authorization', value: `Bearer ${token}` });
  } else if (effectiveAuth.type === 'basic') {
    basicAuth = { username: resolve(effectiveAuth.username), password: resolve(effectiveAuth.password) };
  } else if (effectiveAuth.type === 'apiKey') {
    const key = resolve(effectiveAuth.key);
    const value = resolve(effectiveAuth.value);
    if (key) {
      if (effectiveAuth.placement === 'header') {
        headers.push({ key, value });
      } else {
        url += url.includes('?') ? `&${key}=${value}` : `?${key}=${value}`;
      }
    }
  }

  return { method: draft.method, url, headers, body: resolve(draft.body), basicAuth };
}

function escapeShellSingleQuoted(value: string): string {
  return value.replaceAll("'", `'\\''`);
}

function generateCurl(parts: ExportRequestParts): string {
  const lines = [`curl -X ${parts.method} '${escapeShellSingleQuoted(parts.url)}'`];
  for (const header of parts.headers) {
    lines.push(`  -H '${escapeShellSingleQuoted(header.key)}: ${escapeShellSingleQuoted(header.value)}'`);
  }
  if (parts.basicAuth) {
    lines.push(`  -u '${escapeShellSingleQuoted(`${parts.basicAuth.username}:${parts.basicAuth.password}`)}'`);
  }
  if (parts.body) {
    lines.push(`  -d '${escapeShellSingleQuoted(parts.body)}'`);
  }
  return lines.join(' \\\n');
}

function generateFetch(parts: ExportRequestParts): string {
  const headerLines = parts.headers.map((h) => `    ${JSON.stringify(h.key)}: ${JSON.stringify(h.value)},`);
  if (parts.basicAuth) {
    headerLines.push(
      `    'Authorization': 'Basic ' + btoa(${JSON.stringify(`${parts.basicAuth.username}:${parts.basicAuth.password}`)}),`,
    );
  }

  const optionLines = [`  method: ${JSON.stringify(parts.method)},`];
  if (headerLines.length > 0) {
    optionLines.push(`  headers: {\n${headerLines.join('\n')}\n  },`);
  }
  if (parts.body) {
    optionLines.push(`  body: ${JSON.stringify(parts.body)},`);
  }

  return [
    `fetch(${JSON.stringify(parts.url)}, {`,
    optionLines.join('\n'),
    `})`,
    `  .then((response) => response.json())`,
    `  .then((data) => console.log(data))`,
    `  .catch((error) => console.error(error));`,
  ].join('\n');
}

function generatePython(parts: ExportRequestParts): string {
  const lines = ['import requests', '', `url = ${JSON.stringify(parts.url)}`];

  if (parts.headers.length > 0) {
    lines.push('headers = {');
    for (const h of parts.headers) {
      lines.push(`    ${JSON.stringify(h.key)}: ${JSON.stringify(h.value)},`);
    }
    lines.push('}');
  }

  if (parts.body) {
    lines.push(`data = ${JSON.stringify(parts.body)}`);
  }

  lines.push('');
  const callArgs = ['url'];
  if (parts.headers.length > 0) callArgs.push('headers=headers');
  if (parts.body) callArgs.push('data=data');
  if (parts.basicAuth) {
    callArgs.push(`auth=(${JSON.stringify(parts.basicAuth.username)}, ${JSON.stringify(parts.basicAuth.password)})`);
  }

  lines.push(`response = requests.${parts.method.toLowerCase()}(${callArgs.join(', ')})`);
  lines.push('print(response.status_code)');
  lines.push('print(response.text)');
  return lines.join('\n');
}

export function generateCodeSnippet(
  language: ExportLanguage,
  draft: DraftRequest,
  environment: Environment,
  collectionAuth: AuthConfig | undefined,
  resolveVariables: boolean,
): string {
  const parts = buildExportParts(draft, environment, collectionAuth, resolveVariables);
  switch (language) {
    case 'curl':
      return generateCurl(parts);
    case 'fetch':
      return generateFetch(parts);
    case 'python':
      return generatePython(parts);
  }
}
