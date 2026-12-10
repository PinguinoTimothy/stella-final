// Everything you can DO to active effects. Components only call these actions.
import { defineStore } from 'pinia';
import { useAppStore } from './app';
import { advance, fmtR, hasActive, parseDur, RD, UN, selfOf, kindOf } from '../lib/effects';
import { uid } from '../lib/format';
import { useSpells } from './spells';

export const useEffects = defineStore('effects', () => {
  const app = useAppStore();
  const spells = useSpells();
  const byId = id => app.S.fx.find(e => e.id === id) || null;

  const running = () => app.S.fx.filter(e => e.rem > 0).length;
  const expired = () => app.S.fx.filter(e => e.rem === 0).length;

  function add(o) {
    const e = { id: uid(), tg: '', targets: [], note: '', cl: 1, ...o };
    app.S.fx.push(e);
    return e;
  }

  /** "Nueva ronda" and the +1 min / +10 min / +1 hour buttons. */
  function pass(n, label) {
    app.snapshot();
    const gone = advance(app.S.fx, n);
    app.notifyUndo(gone.length ? 'Expired: ' + gone.join(', ') : label);
  }
  const tick = () => pass(1, 'Round passed');
  const skip = rounds => pass(rounds, 'Time passed');

  function end(e) {
    app.snapshot();
    app.S.fx = app.S.fx.filter(x => x.id !== e.id);
    app.notifyUndo('Effect ended');
  }
  function clearExpired() {
    app.snapshot();
    app.S.fx = app.S.fx.filter(x => x.rem !== 0);
  }

  // Every change from a component goes through an action, so it can be undone and the store contract holds.
  function adjust(e, d) {
    if (e.rem === null) return;
    app.snapshot();
    e.rem = Math.max(0, e.rem + d);
    if (e.rem > (e.tot || 0)) e.tot = e.rem;
  }
  const toggleKind = e => {
    app.snapshot();
    e.k = e.k === 'buff' ? 'debuff' : 'buff';
  };
  function setTarget(e, value) {
    const v = String(value || '').trim();
    if (v === (e.tg || '')) return;
    app.snapshot();
    e.tg = v;
  }
  function setNote(e, value) {
    const v = String(value || '').trim();
    if (v === (e.note || '')) return;
    app.snapshot();
    e.note = v;
  }

  /**
   * Saves the "new effect" form. `f` = { n, k, targets, tg, amount, unit, extended, cl, note }.
   * Returns the effect, or null when the form is incomplete or the same spell is already running.
   */
  function save(f) {
    const n = String(f.n || '').trim();
    if (!n) return null;
    let rem = null;
    if (f.unit !== 'perm') {
      const a = +f.amount;
      if (!(a > 0)) return null;
      rem = Math.round(a * RD[f.unit] * (f.extended ? 2 : 1));
    }
    if (hasActive(app.S.fx, n, f.cl)) {
      app.notify(n + ' ya está en Hechizos activos');
      return null;
    }
    const targets = f.targets || [];
    app.snapshot();
    return add({
      n,
      k: f.k,
      tg: targets.length ? targets.join(', ') : String(f.tg || '').trim(),
      targets,
      rem,
      tot: rem,
      cl: f.cl || 1,
      note: String(f.note || '').trim(),
    });
  }

  /**
   * After casting `name` with caster class index `ci`: tracks it straight away when the duration is fixed.
   * A dice duration (1d4 rounds) opens the Active form pre-filled so the player enters the roll.
   * Returns 'tracked', 'dice' or 'none'.
   */
  function trackManual(name, ci, d) {
    app.closeToast();
    app.ui.fxPrefill = {
      n: name,
      ci,
      u: 'rd',
      a: '',
      k: d ? kindOf(d) : 'buff',
      tg: d ? selfOf(d) : '',
      hint: 'Duration: ' + ((d && d.dur) || 'unknown') + '. Enter it by hand.',
    };
    app.ui.fxAdd = true;
    app.ui.tab = 'fx';
  }
  function track(name, ci) {
    const d = spells.find(name),
      c = app.S.cl[ci],
      p = d && c ? parseDur(d.dur, c.cl || 1) : null;
    // The same spell at the same caster level is already running: tracking it again would double it.
    const cl = c ? c.cl || 1 : 1;
    if (hasActive(app.S.fx, name, cl)) {
      app.notify(name + ' ya está en Hechizos activos');
      return { state: 'duplicate' };
    }
    if (!p) {
      trackManual(name, ci, d);
      return { state: 'manual' };
    }
    if (p.dice) {
      app.closeToast();
      app.ui.fxPrefill = {
        n: name,
        ci,
        u: p.u,
        a: '',
        k: kindOf(d),
        tg: selfOf(d),
        hint: 'Roll ' + p.dice + ' and enter the result.',
      };
      app.ui.fxAdd = true;
      app.ui.tab = 'fx';
      return { state: 'dice' };
    }
    const rem = p.perm ? null : p.a * RD[p.u];
    add({ n: name, k: kindOf(d), tg: selfOf(d), rem, tot: rem, cl: c.cl || 1 });
    app.notify(name + ' tracked: ' + fmtR(rem), {
      label: 'View',
      run: () => {
        app.ui.tab = 'fx';
      },
    });
    return { state: 'tracked' };
  }

  /** Toast shown after a cast: spell name + its duration, with Track and Undo. Plain "cast" toast when it has no duration. */
  async function offerTrack(name, ci) {
    await spells.ensure([name]);
    const d = spells.find(name),
      c = app.S.cl[ci],
      p = d && c ? parseDur(d.dur, c.cl || 1) : null;
    if (!p) {
      // Unknown or instantaneous duration: still let the player track it by hand.
      app.notify('Lanzado: ' + name, {
        label: 'Track',
        run: () => trackManual(name, ci, d),
        label2: 'Undo',
        run2: app.undo,
      });
      return;
    }
    const when = p.dice ? p.dice + ' ' + UN[p.u] : p.perm ? 'until dismissed' : fmtR(p.a * RD[p.u]);
    app.notify(name + ': ' + when, {
      label: 'Track',
      run: () => track(name, ci),
      label2: 'Undo',
      run2: app.undo,
    });
  }

  return {
    byId,
    offerTrack,
    running,
    expired,
    add,
    tick,
    skip,
    end,
    clearExpired,
    adjust,
    toggleKind,
    setTarget,
    setNote,
    save,
    track,
  };
});
