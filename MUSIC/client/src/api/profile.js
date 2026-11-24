// client/src/api/profile.js
import { apiFetch } from "./client.js";

/** Guarda cambios de usuario, contraseña y/o avatar (data URL). */
export const updateProfile = patch =>
  apiFetch("/api/auth/profile", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
