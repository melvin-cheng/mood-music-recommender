import { useEffect, useRef } from 'react';
import './DeleteDialog.css';

// The browser's own <dialog> handles the Escape key and keeps focus inside.
export function DeleteDialog({ onCancel, onDelete }: { onCancel: () => void; onDelete: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="delete-dialog"
      aria-labelledby="delete-title"
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <h2 id="delete-title">Delete this entry?</h2>
      <p>This removes the entry and its song suggestions. You can’t undo this.</p>
      <div className="delete-dialog-actions">
        <button type="button" className="button button-outline delete-dialog-cancel" autoFocus onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="button button-primary" onClick={onDelete}>
          Delete entry
        </button>
      </div>
    </dialog>
  );
}
