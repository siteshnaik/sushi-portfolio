import { afterEach, expect, test, vi } from 'vitest';
import { loadBest, saveBest } from './best';

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

test('remembers the best score', () => {
  expect(loadBest()).toBe(0);
  saveBest(420);
  expect(loadBest()).toBe(420);
});

test.each(['', 'null', '-5', '1e999', '{"a":1}', '12.5'])('ignores the damaged value %j', (value) => {
  saveBest(1);
  localStorage.setItem(localStorage.key(0)!, value);
  expect(loadBest()).toBe(0);
});

test('works when storage is blocked', () => {
  const blocked = () => {
    throw new DOMException('denied', 'SecurityError');
  };
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
  expect(loadBest()).toBe(0);
  expect(() => saveBest(5)).not.toThrow();
});
