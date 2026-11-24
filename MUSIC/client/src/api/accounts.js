// client/src/api/accounts.js
// Cuentas disponibles para los accesos rápidos del login (endpoint público).

export async function listAccounts() {
  const response = await fetch("/api/auth/accounts");
  if (!response.ok) throw new Error("No se pudieron cargar las cuentas.");

  const data = await response.json();
  const accounts = Array.isArray(data?.accounts) ? data.accounts : [];

  return accounts
    .filter(account => account && typeof account.id === "string" && typeof account.username === "string")
    .map(account => ({
      id: account.id,
      username: account.username,
      avatar: typeof account.avatar === "string" ? account.avatar : null,
    }));
}
