import { vi } from 'vitest';
import { restoreRow } from './grid-return';
import { GridReturn } from './grid-return';
it('restores only matching list and workspace state', () => {
  const memory = new GridReturn();
  const view = { page: 2, size: 20, sort: 'name', desc: true, filters: { q: 'team' } };
  memory.remember('roles', 1, view, 'id');
  expect(memory.take('roles', 1)?.view).toEqual(view);
  expect(memory.take('roles', 1)).toBeUndefined();
  memory.remember('roles', 1, view, 'id');
  expect(memory.take('roles', 2)).toBeUndefined();
});

it('does not share snapshots across direct entry and unrelated routes', () => {
  const memory = new GridReturn();
  expect(memory.take('roles', 1)).toBeUndefined();
  memory.remember('roles', 1, { page: 2, size: 50, sort: 'name', desc: false, filters: {} }, 'xyz');
  expect(memory.take('pages', 1)).toBeUndefined();
  expect(memory.take('roles', 1)).toBeUndefined();
});

it('restores an opener after history return and falls back to the heading after removal', () => {
  const heading = document.createElement('h2');
  heading.id = 'page-title';
  heading.tabIndex = -1;
  const row = document.createElement('button');
  row.dataset['row'] = 'target';
  document.body.append(heading, row);
  const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  try {
    restoreRow('target', 120);
    expect(document.activeElement).toBe(row);
    expect(scroll).toHaveBeenCalledWith(0, 120);
    row.remove();
    restoreRow('target', 120);
    expect(document.activeElement).toBe(heading);
  } finally {
    scroll.mockRestore();
    row.remove();
    heading.remove();
  }
});
