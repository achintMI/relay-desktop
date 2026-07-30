import type { HeaderRow, HistoryRequestSnapshot, RequestAuth } from '../types';

const SECRET_PLACEHOLDER = '••••••••';

/**
 * A header/auth field with no `{{var}}` reference at all was hand-typed
 * literally rather than sourced from an environment variable, so there's no
 * "secret" flag to check — redact it outright when persisting to history.
 */
function isLikelyLiteralSecret(value: string): boolean {
  return value.length > 0 && !value.includes('{{');
}

function maskHeaders(headers: HeaderRow[]): HeaderRow[] {
  return headers.map((h) =>
    h.key.trim().toLowerCase() === 'authorization' && isLikelyLiteralSecret(h.value)
      ? { ...h, value: SECRET_PLACEHOLDER }
      : h,
  );
}

function maskAuth(auth: RequestAuth): RequestAuth {
  if (auth.type === 'bearer' && isLikelyLiteralSecret(auth.token)) {
    return { ...auth, token: SECRET_PLACEHOLDER };
  }
  if (auth.type === 'basic' && isLikelyLiteralSecret(auth.password)) {
    return { ...auth, password: SECRET_PLACEHOLDER };
  }
  if (auth.type === 'apiKey' && isLikelyLiteralSecret(auth.value)) {
    return { ...auth, value: SECRET_PLACEHOLDER };
  }
  return auth;
}

/** Snapshot fields keep raw `{{var}}` syntax, so this only catches hand-typed literals. */
export function maskRequestSnapshot(snapshot: HistoryRequestSnapshot): HistoryRequestSnapshot {
  return { ...snapshot, headers: maskHeaders(snapshot.headers), auth: maskAuth(snapshot.auth) };
}

/** Redacts resolved secret-variable substrings out of already-interpolated display text. */
export function maskResolvedText(text: string, secretSubstrings: string[]): string {
  let masked = text;
  for (const secret of secretSubstrings) {
    if (!secret) continue;
    masked = masked.split(secret).join(SECRET_PLACEHOLDER);
  }
  return masked;
}
