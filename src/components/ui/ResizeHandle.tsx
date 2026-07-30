interface ResizeHandleProps {
  direction: 'horizontal' | 'vertical';
  onMouseDown: (event: React.MouseEvent) => void;
  label: string;
}

export function ResizeHandle({ direction, onMouseDown, label }: ResizeHandleProps) {
  return (
    <div
      className={`resize-handle resize-handle-${direction}`}
      onMouseDown={onMouseDown}
      role="separator"
      aria-orientation={direction === 'horizontal' ? 'vertical' : 'horizontal'}
      aria-label={label}
    >
      <div className="resize-handle-grip" />
    </div>
  );
}
