// Orders the results of a spell search. Spells whose name matches the text come first: exact name (0),
// name starts with the text (1), name contains it (2). Everything else, matched only in the description or
// another column, comes last (3). Ties keep their order, so the database order (name) is kept within a group.
export function rankSpells(spells, term) {
  const q = String(term || '')
    .trim()
    .toLowerCase();
  const rank = s => {
    const n = String(s.n || '').toLowerCase();
    return n === q ? 0 : n.startsWith(q) ? 1 : n.includes(q) ? 2 : 3;
  };
  return [...spells].sort((a, b) => rank(a) - rank(b));
}
