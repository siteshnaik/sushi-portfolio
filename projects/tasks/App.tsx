import { Fragment, type KeyboardEvent, type PointerEvent, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AddTask } from './AddTask';
import { EmptyPlate, Grip, Nigiri } from './art';
import {
  add, type Board, cleanTitle, type ColumnId, columns, columnTitle, edit, find, insert, load, move, type Place,
  parse, remove, save, STORAGE_KEY, type Task,
} from './board';
import { Card } from './Card';
import { trackPointer } from './drag';

const storage = () => localStorage;

/** A task on its way: where it would land if dropped now. */
interface Moving {
  id: string;
  to: Place;
  by: 'keys' | 'pointer';
}
interface Ghost {
  task: Task;
  width: number;
  height: number;
  /** Where the pointer holds the card. */
  dx: number;
  dy: number;
}

/** The place under the pointer, or null when it is outside every column. */
function placeAt(x: number, y: number, dragged: string): Place | null {
  for (const section of document.querySelectorAll<HTMLElement>('[data-column]')) {
    const box = section.getBoundingClientRect();
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
    const others = [...section.querySelectorAll<HTMLElement>('[data-task]')].filter((c) => c.dataset.task !== dragged);
    const index = others.filter((card) => {
      const { top, height } = card.getBoundingClientRect();
      return top + height / 2 < y;
    }).length;
    return { column: section.dataset.column as ColumnId, index };
  }
  return null;
}

export function App() {
  const [initial] = useState(() => load(storage));
  const [board, setBoard] = useState(initial.board);
  const [saved, setSaved] = useState(true);
  const [moving, setMovingState] = useState<Moving | null>(null);
  const [ghost, setGhost] = useState<Ghost | null>(null);
  // The typed text lives here so it outlasts the card. `gone` means another tab deleted the task.
  const [editing, setEditing] = useState<{ id: string; text: string; gone?: boolean } | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [deleted, setDeleted] = useState<{ task: Task; at: Place } | null>(null);
  const [message, setMessage] = useState('');

  const movingRef = useRef<Moving | null>(null);
  const ghostEl = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const stopTracking = useRef<() => void>(undefined);
  const focusNext = useRef('');
  const received = useRef<Board>(null);

  const setMoving = (next: Moving | null) => {
    movingRef.current = next;
    setMovingState(next);
  };

  useEffect(() => {
    if (board !== received.current) setSaved(save(storage, board));
  }, [board]);

  // Another tab saved: take over its board, or the next save here would undo that change.
  useEffect(() => {
    const takeOver = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || e.newValue === null) return;
      const { board: theirs, damaged } = parse(e.newValue);
      if (damaged) return;
      // A card being edited stays, even if the other tab deleted it.
      const mine = editing && find(board, editing.id);
      const gone = !!mine && !find(theirs, editing.id);
      const next = gone ? insert(theirs, mine.task, mine) : theirs;
      if (editing) setEditing({ ...editing, gone });
      // A card that changes column is drawn anew and would drop the focus.
      focusNext.current = (document.activeElement as HTMLElement).dataset.focus ?? '';
      if (deleted && find(next, deleted.task.id)) setDeleted(null); // the other tab brought it back
      received.current = next;
      setBoard(next);
    };
    window.addEventListener('storage', takeOver);
    return () => window.removeEventListener('storage', takeOver);
  });
  useEffect(() => () => stopTracking.current?.(), []);

  const placeGhost = () => {
    if (!ghostEl.current || !ghost) return;
    const { x, y } = pointer.current;
    ghostEl.current.style.translate = `${x - ghost.dx}px ${y - ghost.dy}px`;
  };

  // Cards change place in the page while they move, so focus is put back after drawing.
  useLayoutEffect(() => {
    placeGhost();
    if (!focusNext.current) return;
    document.querySelector<HTMLElement>(`[data-focus="${focusNext.current}"]`)?.focus();
    focusNext.current = '';
  });

  // The task on its way can be deleted, here or in another tab.
  useLayoutEffect(() => {
    if (moving && !find(board, moving.id)) cancelMove();
  }, [board, moving]);

  // A keyboard pick-up ends if the visitor clicks somewhere else.
  const carrying = moving?.by === 'keys';
  useEffect(() => {
    if (!carrying) return;
    const giveUp = () => cancelMove();
    window.addEventListener('pointerdown', giveUp, true);
    return () => window.removeEventListener('pointerdown', giveUp, true);
  });

  const where = (b: Board, id: string) => {
    const { column, index } = find(b, id)!;
    return `${columnTitle(column)}, position ${index + 1} of ${b[column].length}`;
  };
  const title = (id: string) => `“${find(board, id)!.task.title}”`;

  function pickUp(id: string) {
    const { column, index } = find(board, id)!;
    setMenu(null);
    setMoving({ id, to: { column, index }, by: 'keys' });
    focusNext.current = `handle:${id}`;
    setMessage(
      `Picked up ${title(id)}. ${where(board, id)}. Arrow keys move it, Space or Enter drops it, Escape cancels.`,
    );
  }

  function cancelMove() {
    const current = movingRef.current;
    if (!current) return;
    setMoving(null);
    setGhost(null);
    if (!find(board, current.id)) {
      if (deleted?.task.id === current.id) return; // deleted here, and already announced
      focusNext.current = `add:${current.to.column}`;
      setMessage('That task was deleted in another tab.');
      return;
    }
    if (current.by === 'keys') focusNext.current = `handle:${current.id}`;
    setMessage(`Move cancelled. ${title(current.id)} is back in ${where(board, current.id)}.`);
  }

  function dropMove() {
    const current = movingRef.current;
    if (!current) return;
    const next = move(board, current.id, current.to);
    setBoard(next);
    setMoving(null);
    setGhost(null);
    focusNext.current = `handle:${current.id}`;
    setMessage(`Dropped ${title(current.id)} in ${where(next, current.id)}.`);
  }

  function onHandleKey(e: KeyboardEvent) {
    const current = movingRef.current;
    if (current?.by !== 'keys') return;
    if (e.key === 'Tab' || e.key === 'Escape') return cancelMove();
    const across = { ArrowLeft: -1, ArrowRight: 1 }[e.key] ?? 0;
    const down = { ArrowUp: -1, ArrowDown: 1 }[e.key] ?? 0;
    if (!across && !down) return;
    e.preventDefault();
    const at = columns.findIndex((c) => c.id === current.to.column) + across;
    const column = columns[Math.max(0, Math.min(at, columns.length - 1))].id;
    const room = board[column].filter((t) => t.id !== current.id).length;
    const to = { column, index: Math.max(0, Math.min(current.to.index + down, room)) };
    const next = move(board, current.id, to);
    setMoving({ ...current, to });
    focusNext.current = `handle:${current.id}`;
    setMessage(`${title(current.id)}: ${where(next, current.id)}.`);
  }

  function onHandleDown(id: string, e: PointerEvent<HTMLButtonElement>) {
    if (e.button !== 0 || !e.isPrimary) return;
    stopTracking.current?.();
    const card = e.currentTarget.closest('li')!;
    const box = card.getBoundingClientRect();
    const { column, index, task } = find(board, id)!;
    const grab = { dx: e.clientX - box.left, dy: e.clientY - box.top };
    stopTracking.current = trackPointer(e, {
      start: () => {
        setMenu(null);
        setMoving({ id, to: { column, index }, by: 'pointer' });
        setGhost({ task, width: box.width, height: box.height, ...grab });
        setMessage(`Dragging ${title(id)}.`);
      },
      move: (x, y) => {
        pointer.current = { x, y };
        if (ghostEl.current) ghostEl.current.style.translate = `${x - grab.dx}px ${y - grab.dy}px`;
        const to = placeAt(x, y, id);
        const current = movingRef.current;
        if (!to || !current || (to.column === current.to.column && to.index === current.to.index)) return;
        setMoving({ ...current, to });
      },
      drop: () => handlers.current.drop(),
      cancel: () => handlers.current.cancel(),
    });
  }

  // The pointer listeners outlive a render, so they call the newest versions.
  const handlers = useRef({ drop: dropMove, cancel: cancelMove });
  useLayoutEffect(() => {
    handlers.current = { drop: dropMove, cancel: cancelMove };
  });

  function moveTo(id: string, to: Place) {
    const next = move(board, id, to);
    setBoard(next);
    setMenu(null);
    focusNext.current = `move:${id}`;
    setMessage(`Moved ${title(id)} to ${where(next, id)}.`);
  }

  function deleteTask(id: string) {
    const { task, column, index } = find(board, id)!;
    setBoard(remove(board, id));
    setDeleted({ task, at: { column, index } });
    setMenu(null);
    focusNext.current = 'undo';
    setMessage(`Deleted ${title(id)}. Undo is available.`);
  }

  function cancelEdit() {
    if (editing!.gone) setBoard(remove(board, editing!.id));
    setEditing(null);
  }

  function saveEdit() {
    const { id, text, gone } = editing!;
    const next = edit(board, id, text);
    // A new object even without a new title, so that a task deleted elsewhere is saved again.
    setBoard(gone ? { ...next } : next);
    setEditing(null);
    setMessage(`Saved “${cleanTitle(text)}”.`);
  }

  function startEdit(id: string) {
    // Only one editor is open: what was typed in the other one is kept.
    if (editing) (cleanTitle(editing.text) ? saveEdit : cancelEdit)();
    setEditing({ id, text: find(board, id)!.task.title });
    setMenu(null);
  }

  function undo() {
    const { task, at } = deleted!;
    const next = insert(board, task, at);
    setBoard(next);
    setDeleted(null);
    focusNext.current = `handle:${task.id}`;
    setMessage(`Restored “${task.title}” to ${where(next, task.id)}.`);
  }

  // With the keyboard the card itself travels; a dragged card leaves a gap where it would land.
  const shown = moving?.by === 'keys' ? move(board, moving.id, moving.to) : board;

  return (
    <div className={moving?.by === 'pointer' ? 'page dragging' : 'page'}>
      <div className="noren" aria-hidden="true">
        {Array.from({ length: 30 }, (_, i) => (
          <span key={i} />
        ))}
      </div>
      <header className="masthead">
        <a className="button back" href="../../index.html#/project/tasks">
          ← Back to restaurant
        </a>
        <div className="brand">
          <Nigiri className="logo" />
          <div>
            <h1>Task Board</h1>
            <p>Today’s prep list, one plate at a time.</p>
          </div>
        </div>
      </header>

      <main>
        {initial.problem === 'damaged' && (
          <p className="notice" role="alert">
            Some saved tasks could not be read. The readable ones are here, and a copy of the old data was kept in this
            browser.
          </p>
        )}
        {(initial.problem === 'blocked' || !saved) && (
          <p className="notice" role="alert">
            This browser is not letting the board save. You can still use it, but changes will be lost when you close the
            page.
          </p>
        )}
        <p className="visually-hidden" id="move-help">
          Press Space or Enter to pick up, use the arrow keys to move, then press Space or Enter to drop.
        </p>

        <div className="board">
          {columns.map((column) => {
            const tasks = shown[column.id];
            const others = tasks.filter((t) => t.id !== moving?.id);
            const gap = moving?.by === 'pointer' && moving.to.column === column.id ? others[moving.to.index] : null;
            const gapAtEnd = moving?.by === 'pointer' && moving.to.column === column.id && !gap;
            const slot = <li className="slot" style={{ height: ghost?.height }} aria-hidden="true">Drop here</li>;
            return (
              <section
                key={column.id}
                className={`column panel ${column.id}`}
                data-column={column.id}
                aria-labelledby={`h-${column.id}`}
              >
                <h2 id={`h-${column.id}`}>
                  {column.title}
                  <span className="count">
                    {tasks.length}
                    <span className="visually-hidden"> {tasks.length === 1 ? 'task' : 'tasks'}</span>
                  </span>
                </h2>
                <ul aria-labelledby={`h-${column.id}`}>
                  {tasks.map((task, index) => (
                    <Fragment key={task.id}>
                      {gap?.id === task.id && slot}
                      <Card
                        task={task}
                        at={{ column: column.id, index }}
                        count={tasks.length}
                        lifted={moving?.by === 'keys' && moving.id === task.id}
                        dragged={moving?.by === 'pointer' && moving.id === task.id}
                        draft={editing?.id === task.id ? editing.text : null}
                        menuOpen={menu === task.id}
                        onHandleDown={(e) => onHandleDown(task.id, e)}
                        onHandleKey={onHandleKey}
                        onHandlePress={() => (movingRef.current?.by === 'keys' ? dropMove() : pickUp(task.id))}
                        onMenu={(open) => setMenu(open ? task.id : null)}
                        onMove={(to) => moveTo(task.id, to)}
                        onEdit={() => startEdit(task.id)}
                        onDraft={(text) => setEditing({ ...editing!, text })}
                        onCancel={() => {
                          cancelEdit();
                          focusNext.current = `edit:${task.id}`;
                        }}
                        onSave={() => {
                          saveEdit();
                          focusNext.current = `edit:${task.id}`;
                        }}
                        onDelete={() => deleteTask(task.id)}
                      />
                    </Fragment>
                  ))}
                  {gapAtEnd && slot}
                </ul>
                {!tasks.length && !gapAtEnd && (
                  <div className="empty">
                    <EmptyPlate />
                    <p>{column.empty}</p>
                  </div>
                )}
                <AddTask
                  column={column.id}
                  name={column.title}
                  onAdd={(text) => {
                    setBoard(add(board, column.id, text, crypto.randomUUID()));
                    setMessage(`Added “${cleanTitle(text)}” to ${column.title}.`);
                  }}
                />
              </section>
            );
          })}
        </div>
      </main>

      <footer>
        <p>Drag a card by its dotted grip, or use “Move to…”. Your tasks stay in this browser: no account, no server.</p>
      </footer>

      {deleted && (
        <div className="toast panel">
          <p>Deleted “{deleted.task.title}”</p>
          <button type="button" className="button small primary" data-focus="undo" onClick={undo}>
            Undo
          </button>
          <button
            type="button"
            className="button small"
            onClick={() => {
              focusNext.current = `add:${deleted.at.column}`;
              setDeleted(null);
            }}
          >
            Dismiss
          </button>
        </div>
      )}

      {carrying && (
        <p className="keys panel" aria-hidden="true">
          Arrows move · Space or Enter drops · Esc cancels
        </p>
      )}

      {ghost && (
        <div
          ref={ghostEl}
          className="ghost card"
          style={{ width: ghost.width, height: ghost.height }}
          aria-hidden="true"
        >
          <div className="card-main">
            <span className="handle">
              <Grip />
            </span>
            <p className="card-title">
              {ghost.task.title}
              {ghost.task.sample && <span className="tag">Sample</span>}
            </p>
          </div>
        </div>
      )}

      <p className="visually-hidden" role="status" aria-live="assertive">
        {message}
      </p>
    </div>
  );
}
