export function HighlightedJson({ text }: { text: string }) {
  const escaped = text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replace(
      /(\"(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\\"])*\"\s*:?)|(\btrue\b|\bfalse\b|\bnull\b)|(-?\d+(?:\.\d*)?(?:[eE][+\-]?\d+)?)/g,
      (match: string) => {
        if (match.endsWith(':') && match.startsWith('"')) {
          return `<span class="json-key">${match}</span>`;
        }
        if (match.startsWith('"')) {
          return `<span class="json-string">${match}</span>`;
        }
        if (/true|false/u.test(match)) {
          return `<span class="json-boolean">${match}</span>`;
        }
        if (/null/u.test(match)) {
          return `<span class="json-null">${match}</span>`;
        }
        return `<span class="json-number">${match}</span>`;
      },
    );

  return <pre className="mono raw-body" dangerouslySetInnerHTML={{ __html: escaped }} />;
}
