import type { HeaderRow } from '../types';

export function generateId(): string {
  return crypto.randomUUID();
}

export function createHeaderRow(partial?: Partial<HeaderRow>): HeaderRow {
  return {
    id: generateId(),
    key: partial?.key ?? '',
    value: partial?.value ?? '',
    enabled: partial?.enabled ?? true,
  };
}
