import { describe, expect, it } from 'vitest';
import {
  add, BACKUP_KEY, type Board, cleanTitle, edit, exampleBoard, find, insert, load, move, remove, save,
  STORAGE_KEY, TITLE_MAX,
} from './board';

const board = (): Board => ({
  todo: [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }, { id: 'c', title: 'C' }],
  doing: [{ id: 'd', title: 'D' }],
  done: [],
});
const ids = (b: Board) => [b.todo, b.doing, b.done].map((list) => list.map((t) => t.id).join(''));

function storage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  } as Storage;
  return { data, get: () => store };
}
const blocked = (): Storage => {
  throw new DOMException('blocked', 'SecurityError');
};

describe('board', () => {
  it('adds to the end of a column with a clean title', () => {
    const next = add(board(), 'doing', '  New \n  task ', 'n');
    expect(next.doing[1]).toEqual({ id: 'n', title: 'New task' });
  });

  it('refuses empty titles and limits long ones', () => {
    const start = board();
    expect(add(start, 'todo', '   ', 'n')).toBe(start);
    expect(edit(start, 'a', '  ')).toBe(start);
    expect(Array.from(cleanTitle('🍣'.repeat(500)))).toHaveLength(TITLE_MAX);
  });

  it('edits a title and drops the sample mark, but not without a change', () => {
    const start = exampleBoard();
    expect(edit(start, 'sample-2', 'Order more nori')).toBe(start);
    expect(edit(start, 'sample-2', 'Buy tea').todo[1]).toEqual({ id: 'sample-2', title: 'Buy tea' });
  });

  it('moves within a column', () => {
    expect(ids(move(board(), 'a', { column: 'todo', index: 2 }))).toEqual(['bca', 'd', '']);
    expect(ids(move(board(), 'c', { column: 'todo', index: 0 }))).toEqual(['cab', 'd', '']);
  });

  it('moves between columns and clamps the position', () => {
    expect(ids(move(board(), 'b', { column: 'doing', index: 0 }))).toEqual(['ac', 'bd', '']);
    expect(ids(move(board(), 'b', { column: 'done', index: 9 }))).toEqual(['ac', 'd', 'b']);
    expect(ids(move(board(), 'b', { column: 'doing', index: -3 }))).toEqual(['ac', 'bd', '']);
  });

  it('deletes, and puts a task back where it was', () => {
    const start = board();
    const at = find(start, 'b')!;
    const gone = remove(start, 'b');
    expect(ids(gone)).toEqual(['ac', 'd', '']);
    expect(insert(gone, at.task, at)).toEqual(start);
    expect(remove(start, 'zz')).toBe(start);
  });
});

describe('storage', () => {
  it('shows examples on the first visit only', () => {
    expect(load(storage().get)).toEqual({ board: exampleBoard(), problem: null });
    const empty = { todo: [], doing: [], done: [] };
    expect(load(storage({ [STORAGE_KEY]: JSON.stringify(empty) }).get).board).toEqual(empty);
  });

  it('reads back what it saved', () => {
    const store = storage();
    expect(save(store.get, board())).toBe(true);
    expect(load(store.get)).toEqual({ board: board(), problem: null });
  });

  it.each(['{not json', 'null', '7', '"text"', '[]'])('starts empty and keeps a copy of %s', (raw) => {
    const store = storage({ [STORAGE_KEY]: raw });
    expect(load(store.get)).toEqual({ board: { todo: [], doing: [], done: [] }, problem: 'damaged' });
    expect(store.data.get(BACKUP_KEY)).toBe(raw);
  });

  it('keeps the readable tasks of partial data', () => {
    const raw = JSON.stringify({
      todo: [null, 4, { id: 'a', title: 'A' }, { id: 'a', title: 'Twice' }, { id: 'b' }, { title: 'No id' }],
      doing: 'oops',
    });
    const result = load(storage({ [STORAGE_KEY]: raw }).get);
    expect(result).toEqual({ board: { todo: [{ id: 'a', title: 'A' }], doing: [], done: [] }, problem: 'damaged' });
  });

  it('keeps the readable tasks when there is no room for the copy', () => {
    const store = storage({ [STORAGE_KEY]: '{"todo":[{"id":"a","title":"A"},5],"doing":[],"done":[]}' });
    store.get().setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
    expect(load(store.get)).toEqual({
      board: { todo: [{ id: 'a', title: 'A' }], doing: [], done: [] },
      problem: 'damaged',
    });
  });

  it('still works when storage is blocked', () => {
    expect(load(blocked)).toEqual({ board: exampleBoard(), problem: 'blocked' });
    expect(save(blocked, board())).toBe(false);
  });
});
