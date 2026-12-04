/**
 * Past notes worth offering for what's typed, from `notes` newest first: ones starting with it, then ones containing
 * it, each once; the most recent when nothing is typed yet.
 */
export function noteSuggestions(notes: string[], typed: string, limit = 3): string[] {
  const t = typed.trim().toLowerCase();
  const seen = new Set<string>();
  const unique = notes.filter(n => {
    const key = n.trim().toLowerCase();
    if (!key || key === t || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const starts = unique.filter(n => n.trim().toLowerCase().startsWith(t));
  const contains = unique.filter(n => !starts.includes(n) && n.toLowerCase().includes(t));
  return [...starts, ...contains].slice(0, limit);
}
