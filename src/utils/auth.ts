import type { AuthConfig, Environment, RequestAuth } from '../types';
import { interpolateVariables } from './interpolation';

export function resolveEffectiveAuth(requestAuth: RequestAuth, collectionAuth: AuthConfig | undefined): AuthConfig {
  if (requestAuth.type === 'inherit') return collectionAuth ?? { type: 'none' };
  return requestAuth;
}

export function describeAuth(auth: AuthConfig): string {
  switch (auth.type) {
    case 'bearer':
      return 'Bearer Token';
    case 'basic':
      return 'Basic Auth';
    case 'apiKey':
      return 'API Key';
    default:
      return 'No Auth';
  }
}

export function createAuthOfType(type: AuthConfig['type']): AuthConfig {
  switch (type) {
    case 'bearer':
      return { type: 'bearer', token: '' };
    case 'basic':
      return { type: 'basic', username: '', password: '' };
    case 'apiKey':
      return { type: 'apiKey', key: '', value: '', placement: 'header' };
    default:
      return { type: 'none' };
  }
}

/**
 * Applies auth to the outgoing request, mutating `headers` in place and
 * returning the (possibly query-string-modified) URL. Collects any resolved
 * secret-variable substrings into `secretSubstrings` so history logging can
 * redact them from the displayed/stored interpolated URL.
 */
export function applyAuth(
  auth: AuthConfig,
  url: string,
  headers: Headers,
  environment: Environment,
  secretSubstrings: Set<string>,
): string {
  switch (auth.type) {
    case 'none':
      return url;

    case 'bearer': {
      const token = interpolateVariables(auth.token, environment);
      token.secretSubstrings.forEach((s) => secretSubstrings.add(s));
      if (token.output) headers.set('Authorization', `Bearer ${token.output}`);
      return url;
    }

    case 'basic': {
      const username = interpolateVariables(auth.username, environment);
      const password = interpolateVariables(auth.password, environment);
      username.secretSubstrings.forEach((s) => secretSubstrings.add(s));
      password.secretSubstrings.forEach((s) => secretSubstrings.add(s));
      headers.set('Authorization', `Basic ${btoa(`${username.output}:${password.output}`)}`);
      return url;
    }

    case 'apiKey': {
      const key = interpolateVariables(auth.key, environment);
      const value = interpolateVariables(auth.value, environment);
      key.secretSubstrings.forEach((s) => secretSubstrings.add(s));
      value.secretSubstrings.forEach((s) => secretSubstrings.add(s));
      if (!key.output) return url;

      if (auth.placement === 'header') {
        headers.set(key.output, value.output);
        return url;
      }

      try {
        const parsed = new URL(url);
        parsed.searchParams.set(key.output, value.output);
        return parsed.toString();
      } catch {
        return url;
      }
    }
  }
}
