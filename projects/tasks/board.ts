export const columns = [
  { id: 'todo', title: 'To do', empty: 'An empty plate. Add something you want to make.' },
  { id: 'doing', title: 'Doing', empty: 'Nothing on the cutting board. Bring a task over.' },
  { id: 'done', title: 'Done', empty: 'Finished tasks are served here. Itadakimasu!' },
] as const;

export type ColumnId = (typeof columns)[number]['id'];
export interface Task {
  id: string;
  title: string;
  /** An example that came with the board, labelled until it is edited. */
  sample?: boolean;
}
export type Board = Record<ColumnId, Task[]>;
export interface Place {
  column: ColumnId;
  index: number;
}

export const TITLE_MAX = 120;
export const STORAGE_KEY = 'sushi.tasks';
export const BACKUP_KEY = 'sushi.tasks.backup';

export const columnTitle = (id: ColumnId) => columns.find((c) => c.id === id)!.title;

export const cleanTitle = (raw: string) =>
  Array.from(raw.replace(/\s+/g, ' ').trim()).slice(0, TITLE_MAX).join('').trim();

const emptyBoard = (): Board => ({ todo: [], doing: [], done: [] });

export const exampleBoard = (): Board => ({
  todo: [
    { id: 'sample-1', title: 'Drag this card to Doing', sample: true },
    { id: 'sample-2', title: 'Order more nori', sample: true },
  ],
  doing: [{ id: 'sample-3', title: 'Slice the salmon for the lunch rush', sample: true }],
  done: [{ id: 'sample-4', title: 'Wash the rice until the water runs clear', sample: true }],
});

export function find(board: Board, id: string): (Place & { task: Task }) | null {
  for (const { id: column } of columns) {
    const index = board[column].findIndex((t) => t.id === id);
    if (index >= 0) return { column, index, task: board[column][index] };
  }
  return null;
}

export function insert(board: Board, task: Task, { column, index }: Place): Board {
  const list = [...board[column]];
  list.splice(Math.max(0, Math.min(index, list.length)), 0, task);
  return { ...board, [column]: list };
}

export function remove(board: Board, id: string): Board {
  const at = find(board, id);
  if (!at) return board;
  return { ...board, [at.column]: board[at.column].filter((t) => t.id !== id) };
}

/** `to.index` counts the target column without the moving task. */
export function move(board: Board, id: string, to: Place): Board {
  const at = find(board, id);
  return at ? insert(remove(board, id), at.task, to) : board;
}

export function add(board: Board, column: ColumnId, title: string, id: string): Board {
  const clean = cleanTitle(title);
  return clean ? insert(board, { id, title: clean }, { column, index: board[column].length }) : board;
}

export function edit(board: Board, id: string, title: string): Board {
  const at = find(board, id);
  const clean = cleanTitle(title);
  if (!at || !clean || clean === at.task.title) return board;
  const list = board[at.column].map((t) => (t.id === id ? { id, title: clean } : t));
  return { ...board, [at.column]: list };
}

/** Keeps every task that can still be read. `damaged` says something had to be dropped. */
export function parse(raw: string): { board: Board; damaged: boolean } {
  const board = emptyBoard();
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { board, damaged: true };
  }
  if (typeof data !== 'object' || !data) return { board, damaged: true };
  let damaged = false;
  const seen = new Set<string>();
  for (const { id: column } of columns) {
    const list = (data as Record<string, unknown>)[column];
    if (!Array.isArray(list)) {
      damaged = true;
      continue;
    }
    for (const item of list) {
      const { id, title, sample } = (item ?? {}) as Record<string, unknown>;
      const clean = typeof title === 'string' ? cleanTitle(title) : '';
      if (typeof id !== 'string' || !id || seen.has(id) || !clean) {
        damaged = true;
        continue;
      }
      seen.add(id);
      board[column].push(sample === true ? { id, title: clean, sample } : { id, title: clean });
    }
  }
  return { board, damaged };
}

export type Problem = 'damaged' | 'blocked' | null;

/** `storage` is a function because reading `localStorage` itself can throw. */
export function load(storage: () => Storage): { board: Board; problem: Problem } {
  try {
    const store = storage();
    const raw = store.getItem(STORAGE_KEY);
    if (raw === null) return { board: exampleBoard(), problem: null };
    const { board, damaged } = parse(raw);
    // The next save overwrites the original, so keep a copy of it.
    if (damaged) {
      try {
        store.setItem(BACKUP_KEY, raw);
      } catch {
        // No room for the copy. The readable tasks matter more.
      }
    }
    return { board, problem: damaged ? 'damaged' : null };
  } catch {
    return { board: exampleBoard(), problem: 'blocked' };
  }
}

/** False if the browser would not keep it (blocked or full). */
export function save(storage: () => Storage, board: Board) {
  try {
    storage().setItem(STORAGE_KEY, JSON.stringify(board));
    return true;
  } catch {
    return false;
  }
}
