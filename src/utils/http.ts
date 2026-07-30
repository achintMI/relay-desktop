import type { HttpMethod, RequestError, ResponseFamily } from '../types';

export function parseResponseFamily(status: number): ResponseFamily {
  if (status >= 200 && status < 300) return '2xx';
  if (status >= 300 && status < 400) return '3xx';
  if (status >= 400 && status < 500) return '4xx';
  if (status >= 500 && status < 600) return '5xx';
  return 'other';
}

export function parseHeaders(headers: Headers): Array<{ key: string; value: string }> {
  return [...headers.entries()].map(([key, value]) => ({ key, value }));
}

export function inferRequestError(error: unknown, requestUrl: string): RequestError {
  if (error instanceof DOMException && error.name === 'AbortError') {
    return {
      type: 'timeout',
      title: 'Request timed out',
      message: 'Relay cancelled this request because it exceeded the timeout window.',
      suggestion: 'Increase timeout and retry, or confirm the API is reachable and responsive.',
    };
  }

  const currentOrigin = window.location.origin;
  const isCrossOrigin = safeParseUrl(requestUrl)?.origin !== currentOrigin;

  if (error instanceof TypeError) {
    if (isCrossOrigin) {
      return {
        type: 'cors',
        title: 'Possible CORS restriction',
        message:
          'Browser blocked access to this cross-origin response. The server may not allow this origin.',
        suggestion:
          'Try enabling CORS on the API for this origin, use same-origin endpoint, or use a future desktop/proxy mode.',
      };
    }

    return {
      type: 'network',
      title: 'Network request failed',
      message: 'The request could not reach the server or the response was interrupted.',
      suggestion: 'Verify URL, internet connectivity, DNS resolution, and whether the API server is running.',
    };
  }

  return {
    type: 'network',
    title: 'Unexpected request failure',
    message: 'Relay hit an unexpected error while sending the request.',
    suggestion: 'Retry once and check browser console details if this keeps happening.',
  };
}

function safeParseUrl(url: string): URL | null {
  try {
    return new URL(url);
  } catch {
    return null;
  }
}

export function sanitizeHtml(html: string): string {
  return html.replaceAll('<script', '&lt;script').replaceAll('</script>', '&lt;/script&gt;');
}

export function getStatusColorClass(status: number): string {
  switch (parseResponseFamily(status)) {
    case '2xx':
      return 'status-2xx';
    case '3xx':
      return 'status-3xx';
    case '4xx':
      return 'status-4xx';
    case '5xx':
      return 'status-5xx';
    default:
      return 'status-other';
  }
}

export function applyMethodBodyRule(method: HttpMethod, body: string): string | undefined {
  return method === 'GET' || method === 'HEAD' ? undefined : body;
}

export function getMethodColorClass(method: HttpMethod): string {
  return `method-${method.toLowerCase()}`;
}
