import type { HttpMethod } from '../../types';
import { getMethodColorClass } from '../../utils/http';

export function MethodBadge({ method }: { method: HttpMethod }) {
  return <span className={`method-badge mono ${getMethodColorClass(method)}`}>{method}</span>;
}
