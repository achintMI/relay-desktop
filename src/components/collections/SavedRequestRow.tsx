import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';
import type { SavedRequest } from '../../types';
import { MethodBadge } from '../ui/Badge';
import { KebabMenu } from '../ui/KebabMenu';

interface SavedRequestRowProps {
  request: SavedRequest;
  isActive: boolean;
  onOpen: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function SavedRequestRow({ request, isActive, onOpen, onRename, onDuplicate, onDelete }: SavedRequestRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: request.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`saved-request-row ${isActive ? 'active' : ''} ${isDragging ? 'dragging' : ''}`}
      onClick={onOpen}
    >
      <button
        type="button"
        className="drag-handle"
        aria-label="Reorder request"
        {...attributes}
        {...listeners}
        onClick={(event) => event.stopPropagation()}
      >
        <GripVertical size={13} />
      </button>
      <MethodBadge method={request.draft.method} />
      <span className="request-name">{request.name}</span>
      <KebabMenu
        label={`${request.name} actions`}
        items={[
          { label: 'Rename', onSelect: onRename },
          { label: 'Duplicate', onSelect: onDuplicate },
          { label: 'Delete', onSelect: onDelete, danger: true },
        ]}
      />
    </div>
  );
}
