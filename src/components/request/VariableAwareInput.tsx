import { useMemo, useRef } from 'react';
import type { Environment } from '../../types';
import { findUnresolvedVariables } from '../../utils/interpolation';

interface VariableAwareInputProps {
  value: string;
  onChange: (value: string) => void;
  environment: Environment;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
}

const TOKEN_SPLIT_REGEX = /({{\s*[a-zA-Z0-9_.-]+\s*}})/g;
const TOKEN_MATCH_REGEX = /^{{\s*([a-zA-Z0-9_.-]+)\s*}}$/;

export function VariableAwareInput({
  value,
  onChange,
  environment,
  placeholder,
  ariaLabel,
  className = '',
}: VariableAwareInputProps) {
  const unresolved = useMemo(() => new Set(findUnresolvedVariables(value, environment)), [value, environment]);
  const mirrorRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function syncScroll() {
    if (mirrorRef.current && inputRef.current) {
      mirrorRef.current.scrollLeft = inputRef.current.scrollLeft;
    }
  }

  const parts = value.split(TOKEN_SPLIT_REGEX).filter((part) => part.length > 0);

  return (
    <div className="variable-aware-input">
      <div className={`variable-mirror mono ${className}`} ref={mirrorRef} aria-hidden="true">
        {value.length === 0 && <span className="mirror-placeholder">{placeholder}</span>}
        {parts.map((part, index) => {
          const match = TOKEN_MATCH_REGEX.exec(part);
          if (!match) return <span key={index}>{part}</span>;
          const name = match[1];
          const isUnresolved = unresolved.has(name);
          return (
            <span
              key={index}
              className={isUnresolved ? 'var-token unresolved' : 'var-token'}
              title={isUnresolved ? `Missing variable: ${name}` : undefined}
            >
              {part}
            </span>
          );
        })}
      </div>
      <input
        ref={inputRef}
        className={`variable-real-input mono ${className}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onScroll={syncScroll}
        placeholder={placeholder}
        spellCheck={false}
        aria-label={ariaLabel}
      />
    </div>
  );
}
