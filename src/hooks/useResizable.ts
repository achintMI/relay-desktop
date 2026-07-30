import { useCallback, useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';

interface UseResizableOptions {
  initial: number;
  min: number;
  max: number;
  direction: 'horizontal' | 'vertical';
  storageKey?: string;
  /** Set when dragging in the positive axis direction should shrink (not grow) the size. */
  invert?: boolean;
}

function readStoredSize(storageKey: string | undefined, min: number, max: number, fallback: number): number {
  if (!storageKey) return fallback;
  const stored = Number(localStorage.getItem(storageKey));
  if (Number.isNaN(stored) || stored <= 0) return fallback;
  return Math.min(max, Math.max(min, stored));
}

export function useResizable({ initial, min, max, direction, storageKey, invert = false }: UseResizableOptions) {
  const [size, setSize] = useState(() => readStoredSize(storageKey, min, max, initial));
  const dragRef = useRef<{ startPos: number; startSize: number } | null>(null);
  const latestSizeRef = useRef(size);

  const onMouseDown = useCallback(
    (event: ReactMouseEvent) => {
      event.preventDefault();
      const startPos = direction === 'horizontal' ? event.clientX : event.clientY;
      dragRef.current = { startPos, startSize: size };
      document.body.style.cursor = direction === 'horizontal' ? 'col-resize' : 'row-resize';
      document.body.style.userSelect = 'none';

      function onMove(moveEvent: globalThis.MouseEvent) {
        if (!dragRef.current) return;
        const currentPos = direction === 'horizontal' ? moveEvent.clientX : moveEvent.clientY;
        const delta = currentPos - dragRef.current.startPos;
        const next = Math.min(max, Math.max(min, dragRef.current.startSize + (invert ? -delta : delta)));
        latestSizeRef.current = next;
        setSize(next);
      }

      function onUp() {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
        if (storageKey) localStorage.setItem(storageKey, String(latestSizeRef.current));
        dragRef.current = null;
      }

      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [direction, size, min, max, invert, storageKey],
  );

  return { size, onMouseDown };
}
