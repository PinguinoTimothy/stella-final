import { describe, expect, it } from 'vitest';
import { merge3, parseSnap, rowsToTables } from './merge';

const table = rows => ({ items: rows, settings: {}, effects: {} });
const item = (over = {}) => ({ id: 'a', name: 'Rope', qty: 1, notes: '', position: 0, ...over });

describe('merge3', () => {
  it('keeps a change made only on this device', () => {
    const base = table({ a: item() });
    const local = table({ a: item({ qty: 3 }) });
    const remote = table({ a: item() });
    const { rows, conflicts } = merge3(base, local, remote);
    expect(rows.items.a.qty).toBe(3);
    expect(conflicts).toEqual([]);
  });

  it('applies a change made only on the server', () => {
    const base = table({ a: item() });
    const local = table({ a: item() });
    const remote = table({ a: item({ notes: 'from DM' }) });
    expect(merge3(base, local, remote).rows.items.a.notes).toBe('from DM');
  });

  it('merges different fields edited on each side without conflict', () => {
    const base = table({ a: item() });
    const local = table({ a: item({ qty: 5 }) });
    const remote = table({ a: item({ notes: 'x' }) });
    const { rows, conflicts } = merge3(base, local, remote);
    expect(rows.items.a).toMatchObject({ qty: 5, notes: 'x' });
    expect(conflicts).toEqual([]);
  });

  it('keeps the local value and reports the remote one when the same field changed on both sides', () => {
    const base = table({ a: item() });
    const local = table({ a: item({ qty: 5 }) });
    const remote = table({ a: item({ qty: 9 }) });
    const { rows, conflicts } = merge3(base, local, remote);
    expect(rows.items.a.qty).toBe(5);
    expect(conflicts).toEqual([{ table: 'items', key: 'a', field: 'qty', local: 5, remote: 9 }]);
  });

  it('prefers an edit over a deletion on the other side', () => {
    const base = table({ a: item() });
    expect(merge3(base, table({}), table({ a: item({ qty: 2 }) })).rows.items.a.qty).toBe(2);
    expect(merge3(base, table({ a: item({ qty: 2 }) }), table({})).rows.items.a.qty).toBe(2);
  });

  it('applies a deletion made on one side when the other side did not edit the row', () => {
    const base = table({ a: item() });
    expect(merge3(base, table({}), table({ a: item() })).rows.items.a).toBeUndefined();
    expect(merge3(base, table({ a: item() }), table({})).rows.items.a).toBeUndefined();
  });

  it('keeps rows added on either side', () => {
    const base = table({});
    const { rows } = merge3(base, table({ a: item() }), table({ b: item({ id: 'b' }) }));
    expect(Object.keys(rows.items).sort()).toEqual(['a', 'b']);
  });

  it('unites the history log without losing entries from either side', () => {
    const e1 = { t: 1, k: 'x', m: 'one' },
      e2 = { t: 2, k: 'x', m: 'two' },
      e3 = { t: 3, k: 'x', m: 'three' };
    const base = { settings: { history: { key: 'history', value: [e1] } } };
    const local = { settings: { history: { key: 'history', value: [e1, e2] } } };
    const remote = { settings: { history: { key: 'history', value: [e1, e3] } } };
    const { rows, conflicts } = merge3(base, local, remote);
    expect(rows.settings.history.value.map(e => e.m)).toEqual(['one', 'two', 'three']);
    expect(conflicts).toEqual([]);
  });
});

describe('snapshots', () => {
  it('parses the JSON snapshot back into rows', () => {
    const snap = { items: { a: JSON.stringify(item()) } };
    expect(parseSnap(snap)).toEqual({ items: { a: item() } });
    expect(parseSnap(null)).toEqual({});
  });

  it('turns row maps into arrays for buildState', () => {
    const T = rowsToTables({ items: { a: item() } });
    expect(T.items).toEqual([item()]);
  });
});
