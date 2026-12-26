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
  editing: boolean;
  menuOpen: boolean;
  onHandleDown: (e: PointerEvent<HTMLButtonElement>) => void;
  onHandleKey: (e: KeyboardEvent) => void;
  onHandlePress: () => void;
  onMenu: (open: boolean) => void;
  onMove: (to: Place) => void;
  onEdit: (editing: boolean) => void;
  onSave: (title: string) => void;
  onDelete: () => void;
}

export function Card(props: Props) {
  const { task, at, lifted, dragged, editing, menuOpen } = props;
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
      {editing ? (
        <Editor title={task.title} onSave={props.onSave} onCancel={() => props.onEdit(false)} />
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
              onClick={() => props.onEdit(true)}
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

function Editor({ title, onSave, onCancel }: { title: string; onSave: (t: string) => void; onCancel: () => void }) {
  const [text, setText] = useState(title);
  const [refused, setRefused] = useState(false);
  return (
    <form
      className="editor"
      onSubmit={(e) => {
        e.preventDefault();
        if (cleanTitle(text)) onSave(text);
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
          setText(e.target.value);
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
