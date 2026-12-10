import { describe, expect, it } from 'vitest';
import { VIEWER_ITEM_COLUMNS } from './viewer';
import { M_ITEM } from './mapping';

describe('public view columns', () => {
  it('never asks for private item fields', () => {
    expect(VIEWER_ITEM_COLUMNS).not.toContain('notes');
    expect(VIEWER_ITEM_COLUMNS).not.toContain('extra');
  });

  it('reads every other item column the view uses', () => {
    const expected = M_ITEM.map(([, column]) => column).filter(c => c !== 'notes');
    expect([...VIEWER_ITEM_COLUMNS].sort()).toEqual(expect.arrayContaining(expected));
  });
});
