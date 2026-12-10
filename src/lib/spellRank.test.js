import { describe, expect, it } from 'vitest';
import { rankSpells } from './spellRank';

const names = list => list.map(s => s.n);
const spell = (n, extra = {}) => ({ n, ...extra });

describe('rankSpells', () => {
  it('puts an exact name first, then names that start with the text, then names that contain it', () => {
    const list = [spell('Greater Shield'), spell('Shield of Faith'), spell('Shield'), spell('Shield Other')];
    expect(names(rankSpells(list, 'shield'))).toEqual(['Shield', 'Shield of Faith', 'Shield Other', 'Greater Shield']);
  });

  it('puts spells matched only in their description after the name matches', () => {
    const list = [spell('Acid Arrow', { descr: 'deals damage' }), spell('Burning Hands'), spell('Damage Ward')];
    expect(names(rankSpells(list, 'damage'))).toEqual(['Damage Ward', 'Acid Arrow', 'Burning Hands']);
  });

  it('keeps the original order within the same group', () => {
    const list = [spell('Bless Water'), spell('Bless Weapon'), spell('Blessing')];
    expect(names(rankSpells(list, 'bless'))).toEqual(['Bless Water', 'Bless Weapon', 'Blessing']);
  });

  it('ignores case and surrounding spaces in the search text', () => {
    expect(names(rankSpells([spell('Haste'), spell('Hasten Mind')], '  HASTE '))).toEqual(['Haste', 'Hasten Mind']);
  });

  it('does not modify the list it receives', () => {
    const list = [spell('B'), spell('A')];
    rankSpells(list, 'a');
    expect(names(list)).toEqual(['B', 'A']);
  });
});
