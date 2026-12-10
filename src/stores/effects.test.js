import { beforeEach, describe, expect, it } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';
import { useAppStore } from './app';
import { useEffects } from './effects';

// A custom spell, so the test does not depend on the seed catalogue.
const BLESS = { n: 'Bless', dur: '1 min./level', rng: '', sv: 'Will negates (harmless)' };

describe('effects store', () => {
  let app, fx;

  beforeEach(() => {
    setActivePinia(createPinia());
    app = useAppStore();
    fx = useEffects();
    app.replace(
      {
        name: '',
        cl: [{ name: 'Cleric', cl: 5, sp: [] }],
        items: [],
        db: [BLESS],
        rate: {},
        fx: [],
        money: {},
        log: [],
        cond: [],
      },
      [],
    );
  });

  it('tracks a spell once and refuses to track it again at the same caster level', () => {
    expect(fx.track('Bless', 0).state).toBe('tracked');
    expect(fx.track('Bless', 0).state).toBe('duplicate');
    expect(app.S.fx).toHaveLength(1);
    expect(app.S.fx[0].rem).toBe(50); // 1 minute at CL 5 = 5 min = 50 rounds
  });

  it('refuses a manual save of a spell that is already running', () => {
    fx.track('Bless', 0);
    const saved = fx.save({ n: 'bless', k: 'buff', unit: 'rd', amount: 3, cl: 5 });
    expect(saved).toBeNull();
    expect(app.S.fx).toHaveLength(1);
  });

  it('allows the same spell from a different caster level', () => {
    fx.track('Bless', 0);
    const saved = fx.save({ n: 'Bless', k: 'buff', unit: 'rd', amount: 3, cl: 9 });
    expect(saved).not.toBeNull();
    expect(app.S.fx).toHaveLength(2);
  });

  it('changes the target and can undo it', () => {
    const e = fx.add({ n: 'Shield', k: 'buff', rem: 20, tot: 20, cl: 1, tg: 'Self' });
    fx.setTarget(e, 'Hael');
    expect(app.S.fx[0].tg).toBe('Hael');
    app.undo();
    expect(app.S.fx[0].tg).toBe('Self');
  });

  it('ignores a target that did not change', () => {
    const e = fx.add({ n: 'Shield', k: 'buff', rem: 20, tot: 20, cl: 1, tg: 'Self' });
    fx.setNote(e, '');
    fx.setTarget(e, 'Self');
    expect(app.S.fx[0].tg).toBe('Self');
  });

  it('adjusts time and can undo it', () => {
    const e = fx.add({ n: 'Shield', k: 'buff', rem: 20, tot: 20, cl: 1, tg: '' });
    fx.adjust(e, 10);
    expect(app.S.fx[0].rem).toBe(30);
    app.undo();
    expect(app.S.fx[0].rem).toBe(20);
  });
});
