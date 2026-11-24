// client/src/quickAccounts.js
// Cache ligera de la última cuenta usada. Solo para mostrar accesos rápidos sin
// esperar a la API; la fuente de verdad sigue siendo GET /api/auth/accounts.
// No guardamos el avatar (data URL) para no llenar localStorage con imágenes.
const STORAGE_KEY = "listen-u:quick-accounts";
const MAX_ACCOUNTS = 5;

const clean = value => {
  if (!value || typeof value.id !== "string" || typeof value.username !== "string") return null;
  const username = value.username.trim();
  if (!username) return null;
  return { id: value.id, username };
};

export function readQuickAccounts() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(clean).filter(Boolean).slice(0, MAX_ACCOUNTS);
  } catch {
    return [];
  }
}

export function rememberQuickAccount(account) {
  const entry = clean(account);
  if (!entry) return;

  const rest = readQuickAccounts().filter(
    item => item.id !== entry.id && item.username.toLowerCase() !== entry.username.toLowerCase(),
  );

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([entry, ...rest].slice(0, MAX_ACCOUNTS)));
  } catch {
    // Si localStorage está bloqueado, los accesos rápidos siguen viniendo de la API.
  }
}
