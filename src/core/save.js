const KEY = 'charger-save-v1';
const defaults = () => ({ level: 0, badges: [], done: [] });

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...defaults(), ...JSON.parse(raw) } : null;
  } catch { return null; }
}
export function writeSave(data) {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* private mode etc. */ }
}
export function getSave() { return loadSave() || defaults(); }
export function completeLevel(levelIndex, badge) {
  const s = getSave();
  if (!s.done.includes(levelIndex)) s.done.push(levelIndex);
  s.level = Math.max(s.level, levelIndex + 1);
  if (badge && !s.badges.includes(badge)) s.badges.push(badge);
  writeSave(s);
  return s;
}
export function resetSave() { try { localStorage.removeItem(KEY); } catch {} }
