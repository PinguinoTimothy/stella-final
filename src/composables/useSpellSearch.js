// Spell search for forms. Asks the database (all spells, not only the list loaded on a screen) and adds
// the custom spells of this character. Requests are paused between keystrokes; only the latest one counts.
import { ref } from 'vue';
import { fetchSpellCatalogPage } from '../lib/supabase';
import { useAppStore } from '../stores/app';

const CANDIDATES = 50; // rows read from the database before ranking; `limit` is what is shown

export function useSpellSearch({ delay = 250, limit = 10 } = {}) {
  const app = useAppStore();
  const results = ref([]);
  const done = ref(false); // true once the results belong to the current text
  const error = ref(false); // true when the database could not be asked
  let timer = 0,
    requestId = 0;

  function clear() {
    clearTimeout(timer);
    requestId++;
    results.value = [];
    done.value = false;
    error.value = false;
  }

  function search(term) {
    const t = String(term || '').trim();
    clearTimeout(timer);
    if (t.length < 2) {
      clear();
      return;
    }
    done.value = false;
    timer = setTimeout(() => run(t), delay);
  }

  async function run(term) {
    const id = ++requestId;
    const q = term.toLowerCase();
    // Two requests: spells whose name matches come first; the broader text search (description, school...)
    // only fills in after them. Both are read in full up to CANDIDATES, so ranking sees the real best matches.
    const [byName, byText] = await Promise.allSettled([
      fetchSpellCatalogPage({ query: term, limit: CANDIDATES, searchFields: ['name'] }),
      fetchSpellCatalogPage({ query: term, limit: CANDIDATES }),
    ]);
    if (id !== requestId) return;

    if (byName.status === 'rejected' && byText.status === 'rejected') {
      // Show the failure instead of "no matches": a broken search must not look like an empty catalog.
      error.value = true;
      results.value = [];
      done.value = true;
      return;
    }
    error.value = false;

    const rowsOf = r => (r.status === 'fulfilled' ? r.value.rows : []);
    const custom = (app.S.db || []).filter(d =>
      String(d.n || '')
        .toLowerCase()
        .includes(q),
    );
    const catalog = [...rowsOf(byName), ...rowsOf(byText)].map(r => ({ ...r, n: r.name, s: r.school, d: r.descr }));

    const seen = new Set();
    const ranked = [...custom, ...catalog].filter(s => {
      const key = String(s.n || '').toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    // 0 = exact name, 1 = name starts with the text, 2 = name contains it, 3 = matched elsewhere.
    // Array.prototype.sort is stable, so ties keep their order (custom spells first, then by name).
    const rank = s => {
      const n = String(s.n).toLowerCase();
      return n === q ? 0 : n.startsWith(q) ? 1 : n.includes(q) ? 2 : 3;
    };
    ranked.sort((a, b) => rank(a) - rank(b));

    results.value = ranked.slice(0, limit);
    done.value = true;
  }

  return { results, done, error, search, clear };
}
