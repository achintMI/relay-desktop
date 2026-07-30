import type { BodyLanguage, DraftRequest, HttpMethod } from '../types';
import { HTTP_METHODS, NO_AUTH } from '../types';
import { createHeaderRow } from './id';

export interface CurlParseResult {
  success: boolean;
  error?: string;
  draft?: DraftRequest;
  unsupportedFlags?: string[];
}

const VALUE_FLAG_ALIASES: Record<string, 'method' | 'header' | 'data' | 'user' | 'url' | 'userAgent' | 'cookie' | 'referer' | 'maxTime'> = {
  '-X': 'method',
  '--request': 'method',
  '-H': 'header',
  '--header': 'header',
  '-d': 'data',
  '--data': 'data',
  '--data-raw': 'data',
  '--data-ascii': 'data',
  '--data-binary': 'data',
  '--data-urlencode': 'data',
  '-u': 'user',
  '--user': 'user',
  '--url': 'url',
  '-A': 'userAgent',
  '--user-agent': 'userAgent',
  '-b': 'cookie',
  '--cookie': 'cookie',
  '-e': 'referer',
  '--referer': 'referer',
  '-m': 'maxTime',
  '--max-time': 'maxTime',
  '--connect-timeout': 'maxTime',
};

/** Flags that don't affect the resulting request shape — safe to ignore silently. */
const NO_VALUE_FLAGS_TO_SKIP = new Set([
  '-s', '--silent', '-v', '--verbose', '-i', '--include', '-k', '--insecure', '-L', '--location',
  '--compressed', '-G', '--get', '--http1.1', '--http2', '-#', '--progress-bar', '-f', '--fail',
  '-N', '--no-buffer', '-4', '--ipv4', '-6', '--ipv6',
]);

/** Value-taking flags that don't affect the resulting request shape — skip the flag AND its value. */
const VALUE_FLAGS_TO_SKIP = new Set([
  '-o', '--output', '-c', '--cookie-jar', '-w', '--write-out', '-D', '--dump-header',
  '-E', '--cert', '--key', '-x', '--proxy', '--retry',
]);

function tokenize(input: string): string[] | { error: string } {
  const tokens: string[] = [];
  let i = 0;
  const n = input.length;

  while (i < n) {
    while (i < n && /\s/.test(input[i])) i++;
    if (i >= n) break;

    let token = '';
    while (i < n && !/\s/.test(input[i])) {
      const ch = input[i];
      if (ch === "'") {
        const end = input.indexOf("'", i + 1);
        if (end === -1) return { error: 'Unbalanced single quote in command.' };
        token += input.slice(i + 1, end);
        i = end + 1;
      } else if (ch === '"') {
        i++;
        let closed = false;
        while (i < n) {
          if (input[i] === '"') {
            closed = true;
            i++;
            break;
          }
          if (input[i] === '\\' && i + 1 < n && '"\\$`'.includes(input[i + 1])) {
            token += input[i + 1];
            i += 2;
          } else {
            token += input[i];
            i++;
          }
        }
        if (!closed) return { error: 'Unbalanced double quote in command.' };
      } else if (ch === '\\' && i + 1 < n) {
        token += input[i + 1];
        i += 2;
      } else {
        token += ch;
        i++;
      }
    }
    tokens.push(token);
  }

  return tokens;
}

function detectBodyLanguage(body: string, headers: Array<{ key: string; value: string }>): BodyLanguage {
  const contentType = headers.find((h) => h.key.toLowerCase() === 'content-type')?.value.toLowerCase() ?? '';
  if (contentType.includes('xml')) return 'xml';
  if (contentType.includes('json')) return 'json';
  const trimmed = body.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json';
  if (trimmed.startsWith('<')) return 'xml';
  return 'text';
}

export function parseCurlCommand(input: string): CurlParseResult {
  const trimmedInput = input.trim();
  if (!trimmedInput) {
    return { success: false, error: 'Paste a cURL command to import.' };
  }

  const normalized = trimmedInput.replace(/\\\r?\n/g, ' ');
  const tokens = tokenize(normalized);
  if (!Array.isArray(tokens)) {
    return { success: false, error: tokens.error };
  }

  const words = tokens[0] === 'curl' ? tokens.slice(1) : tokens;

  let explicitMethod: string | null = null;
  let explicitUrl: string | null = null;
  let bareUrl: string | null = null;
  const headerRows: Array<{ key: string; value: string }> = [];
  const dataParts: string[] = [];
  let username: string | null = null;
  let password: string | null = null;
  let userAgent: string | null = null;
  let cookie: string | null = null;
  let referer: string | null = null;
  let maxTimeSeconds: number | null = null;
  const unsupportedFlags: string[] = [];

  for (let i = 0; i < words.length; i++) {
    const word = words[i];

    if (!word.startsWith('-')) {
      if (bareUrl === null && explicitUrl === null) {
        bareUrl = word;
      } else {
        unsupportedFlags.push(`Ignored extra argument: ${word}`);
      }
      continue;
    }

    const kind = VALUE_FLAG_ALIASES[word];
    if (kind) {
      const value = words[i + 1];
      if (value === undefined) {
        unsupportedFlags.push(`Flag ${word} expected a value but none was provided — ignored.`);
        continue;
      }
      i++;

      switch (kind) {
        case 'method':
          explicitMethod = value;
          break;
        case 'header': {
          const separatorIndex = value.indexOf(':');
          if (separatorIndex === -1) {
            unsupportedFlags.push(`Malformed header (expected "Key: Value"): ${value}`);
          } else {
            headerRows.push({
              key: value.slice(0, separatorIndex).trim(),
              value: value.slice(separatorIndex + 1).trim(),
            });
          }
          break;
        }
        case 'data':
          dataParts.push(value);
          break;
        case 'user': {
          const separatorIndex = value.indexOf(':');
          if (separatorIndex === -1) {
            username = value;
            password = '';
          } else {
            username = value.slice(0, separatorIndex);
            password = value.slice(separatorIndex + 1);
          }
          break;
        }
        case 'url':
          explicitUrl = value;
          break;
        case 'userAgent':
          userAgent = value;
          break;
        case 'cookie':
          cookie = value;
          break;
        case 'referer':
          referer = value;
          break;
        case 'maxTime': {
          const parsed = Number(value);
          if (!Number.isNaN(parsed)) maxTimeSeconds = parsed;
          break;
        }
      }
      continue;
    }

    if (NO_VALUE_FLAGS_TO_SKIP.has(word)) continue;

    if (VALUE_FLAGS_TO_SKIP.has(word)) {
      if (words[i + 1] !== undefined && !words[i + 1].startsWith('-')) i++;
      continue;
    }

    unsupportedFlags.push(`Unrecognized flag, ignored: ${word}`);
  }

  const url = explicitUrl ?? bareUrl;
  if (!url) {
    return { success: false, error: 'No URL found in the pasted command.' };
  }

  if (userAgent) headerRows.push({ key: 'User-Agent', value: userAgent });
  if (cookie) headerRows.push({ key: 'Cookie', value: cookie });
  if (referer) headerRows.push({ key: 'Referer', value: referer });

  let method: HttpMethod = 'GET';
  if (explicitMethod) {
    const upper = explicitMethod.toUpperCase();
    if ((HTTP_METHODS as readonly string[]).includes(upper)) {
      method = upper as HttpMethod;
    } else {
      unsupportedFlags.push(`Unsupported HTTP method "${explicitMethod}" — defaulted to GET.`);
    }
  } else if (dataParts.length > 0) {
    method = 'POST';
  }

  const body = dataParts.join('&');
  const bodyLanguage = detectBodyLanguage(body, headerRows);

  const draft: DraftRequest = {
    method,
    url,
    headers: headerRows.length > 0 ? headerRows.map((h) => createHeaderRow(h)) : [createHeaderRow()],
    body,
    bodyLanguage,
    timeoutMs: maxTimeSeconds ? Math.round(maxTimeSeconds * 1000) : 15000,
    auth: username !== null ? { type: 'basic', username, password: password ?? '' } : NO_AUTH,
  };

  return { success: true, draft, unsupportedFlags: unsupportedFlags.length > 0 ? unsupportedFlags : undefined };
}
