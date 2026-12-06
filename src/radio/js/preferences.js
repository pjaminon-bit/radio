/* Shared browser preferences. Storage failures must not stop radio playback.
   Return values preserve the existing caller contract: null on read failure,
   false on write/remove failure. No personal data leaves the browser. */
function readRadioPreference(key) {
  try { return localStorage.getItem(key); }
  catch { return null; }
}
function saveRadioPreference(key, value) {
  try { localStorage.setItem(key, String(value)); return true; }
  catch { return false; }
}
function removeRadioPreference(key) {
  try { localStorage.removeItem(key); return true; }
  catch { return false; }
}
function readRadioJson(key, fallback) {
  const value = readRadioPreference(key);
  if (value === null) return fallback;
  try { return JSON.parse(value) ?? fallback; }
  catch { return fallback; }
}
function readRadioStringSet(key) {
  const values = readRadioJson(key, []);
  return new Set(Array.isArray(values) ? values.filter(value => typeof value === "string") : []);
}
