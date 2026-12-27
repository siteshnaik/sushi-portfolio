import { type KeyboardEvent, type PointerEvent, useState } from 'react';
import { Grip } from './art';
import { cleanTitle, type ColumnId, columns, type Place, type Task, TITLE_MAX } from './board';

interface Props {
  task: Task;
  at: Place;
  count: number;
  /** Picked up with the keyboard. */
  lifted: boolean;
  /** Being dragged by a pointer: kept in the page but out of sight. */
  dragged: boolean;
  /** The text in the editor, or null when the card is not being edited. */
  draft: string | null;
  menuOpen: boolean;
  onHandleDown: (e: PointerEvent<HTMLButtonElement>) => void;
  onHandleKey: (e: KeyboardEvent) => void;
  onHandlePress: () => void;
  onMenu: (open: boolean) => void;
  onMove: (to: Place) => void;
  onEdit: () => void;
  onDraft: (text: string) => void;
  onCancel: () => void;
  onSave: () => void;
  onDelete: () => void;
}

export function Card(props: Props) {
  const { task, at, lifted, dragged, draft, menuOpen } = props;
  const name = `“${task.title}”`;
  const targets: { label: string; to: Place }[] = [
    ...(at.index > 0 ? [{ label: 'Up', to: { ...at, index: at.index - 1 } }] : []),
    ...(at.index < props.count - 1 ? [{ label: 'Down', to: { ...at, index: at.index + 1 } }] : []),
    ...columns
      .filter((c) => c.id !== at.column)
      .map((c) => ({ label: c.title, to: { column: c.id as ColumnId, index: Infinity } })),
  ];

  return (
    <li className={`card${lifted ? ' lifted' : ''}${dragged ? ' dragged' : ''}`} data-task={task.id}>
      {draft !== null ? (
        <Editor text={draft} onChange={props.onDraft} onSave={props.onSave} onCancel={props.onCancel} />
      ) : (
        <>
          <div className="card-main">
            <button
              type="button"
              className="handle"
              data-focus={`handle:${task.id}`}
              aria-label={`Move ${name}`}
              aria-describedby="move-help"
              aria-pressed={lifted}
              onPointerDown={props.onHandleDown}
              onKeyDown={props.onHandleKey}
              // detail 0 means a keyboard or screen reader, not a mouse or finger
              onClick={(e) => e.detail === 0 && props.onHandlePress()}
              onContextMenu={(e) => e.preventDefault()}
            >
              <Grip />
            </button>
            <p className="card-title">
              {task.title}
              {task.sample && <span className="tag">Sample</span>}
            </p>
          </div>
          <div
            className="card-actions"
            onKeyDown={(e) => {
              if (e.key !== 'Escape' || !menuOpen) return;
              e.currentTarget.querySelector<HTMLElement>('[aria-expanded]')!.focus();
              props.onMenu(false);
            }}
          >
            <button
              type="button"
              className="link"
              data-focus={`move:${task.id}`}
              aria-label={`Move to… ${name}`}
              aria-expanded={menuOpen}
              onClick={() => props.onMenu(!menuOpen)}
            >
              Move to…
            </button>
            <button
              type="button"
              className="link"
              data-focus={`edit:${task.id}`}
              aria-label={`Edit ${name}`}
              onClick={props.onEdit}
            >
              Edit
            </button>
            <button type="button" className="link" aria-label={`Delete ${name}`} onClick={props.onDelete}>
              Delete
            </button>
            {menuOpen && (
              <div className="move-menu" role="group" aria-label={`Where to move ${name}`}>
                {targets.map(({ label, to }) => (
                  <button key={label} type="button" className="button small" onClick={() => props.onMove(to)}>
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </li>
  );
}

interface EditorProps {
  text: string;
  onChange: (text: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

function Editor({ text, onChange, onSave, onCancel }: EditorProps) {
  const [refused, setRefused] = useState(false);
  return (
    <form
      className="editor"
      onSubmit={(e) => {
        e.preventDefault();
        if (cleanTitle(text)) onSave();
        else setRefused(true);
      }}
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
    >
      <input
        className="field"
        aria-label="Task title"
        aria-invalid={refused}
        aria-describedby={refused ? 'edit-error' : undefined}
        value={text}
        maxLength={TITLE_MAX}
        autoFocus
        onChange={(e) => {
          onChange(e.target.value);
          setRefused(false);
        }}
      />
      {refused && (
        <p className="error" id="edit-error" role="alert">
          A task needs a few words. Type some, or press Cancel to keep the old title.
        </p>
      )}
      <p className="hint">
        {text.length} of {TITLE_MAX} characters
      </p>
      <div className="editor-actions">
        <button type="submit" className="button small primary">
          Save
        </button>
        <button type="button" className="button small" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
