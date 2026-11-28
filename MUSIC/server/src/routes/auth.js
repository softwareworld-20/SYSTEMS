// server/src/routes/auth.js
import { Router } from "express";
import { query } from "../db.js";
import { createToken, tokenTtlSeconds } from "../auth.js";
import requireAuth from "../requireAuth.js";

const router = Router();

const MAX_AVATAR_CHARS = 700_000;
const AVATAR_RE = /^data:image\/(?:png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=\s]+$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const publicUser = row => ({
  id: row.id,
  username: row.username,
  avatar: row.avatar ?? null,
});

const validAvatar = value =>
  value === null || (typeof value === "string" && value.length <= MAX_AVATAR_CHARS && AVATAR_RE.test(value));

// Público: solo identificación para los accesos rápidos del login. Nunca devuelve
// hash de contraseña ni datos de la sesión de otros usuarios.
router.get("/accounts", async (_req, res) => {
  const { rows } = await query(
    `SELECT id, username, avatar FROM app_users ORDER BY username LIMIT 5`,
  );
  res.json({ accounts: rows.map(publicUser) });
});

// Público: alta de cuenta con correo único. El cliente hace dos pasos visuales
// (datos + username) pero aquí se inserta todo de una vez: no quedan cuentas a medias.
router.post("/register", async (req, res) => {
  const { firstName, lastName, email, password, confirmPassword, username } = req.body ?? {};

  if (
    typeof firstName !== "string" ||
    typeof lastName !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    typeof confirmPassword !== "string" ||
    typeof username !== "string"
  ) {
    return res.status(400).json({ error: "Completa todos los campos." });
  }

  const cleanFirstName = firstName.trim();
  const cleanLastName = lastName.trim();
  const cleanEmail = email.trim().toLowerCase();
  const cleanUsername = username.trim();

  if (!cleanFirstName || cleanFirstName.length > 80 || !cleanLastName || cleanLastName.length > 80) {
    return res.status(400).json({ error: "Nombre y apellido deben tener entre 1 y 80 caracteres." });
  }
  if (cleanEmail.length > 254 || !EMAIL_RE.test(cleanEmail)) {
    return res.status(400).json({ error: "Introduce un correo electrónico válido." });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ error: "Las contraseñas no coinciden." });
  }
  if (password.length < 6 || password.length > 200) {
    return res.status(400).json({ error: "La contraseña debe tener entre 6 y 200 caracteres." });
  }
  if (
    cleanUsername.length < 3 ||
    cleanUsername.length > 80 ||
    /\s/.test(cleanUsername) ||
    cleanUsername.includes("@")
  ) {
    return res.status(400).json({
      error: "El usuario debe tener entre 3 y 80 caracteres, sin espacios ni @.",
    });
  }

  const { rows: hashRows } = await query("SELECT crypt($1, gen_salt('bf', 10)) AS hash", [password]);

  try {
    const { rows } = await query(
      `INSERT INTO app_users (username, password_hash, email, first_name, last_name)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, username, avatar, email, first_name, last_name`,
      [cleanUsername, hashRows[0].hash, cleanEmail, cleanFirstName, cleanLastName],
    );
    const user = publicUser(rows[0]);
    res.status(201).json({
      token: createToken(user),
      user,
      username: user.username,
      expiresIn: tokenTtlSeconds,
    });
  } catch (error) {
    if (error?.code === "23505") {
      const message = String(error.constraint ?? "").includes("email")
        ? "Ese correo ya está en uso."
        : "Ese nombre de usuario ya está en uso.";
      return res.status(409).json({ error: message });
    }
    throw error;
  }
});

router.post("/login", async (req, res) => {
  const { username, password } = req.body ?? {};

  const login = typeof username === "string" ? username.trim() : "";
  if (!login || typeof password !== "string" || !password) {
    return res.status(400).json({ error: "Usuario o correo y contraseña son obligatorios." });
  }
  if (login.length > 254 || password.length > 200) {
    return res.status(400).json({ error: "Credenciales demasiado largas." });
  }

  // Se puede entrar con el usuario elegido o con el correo del registro.
  // crypt($2, password_hash) = password_hash compara contra el hash bcrypt de pgcrypto.
  const { rows } = await query(
    `SELECT id, username, avatar, crypt($2, password_hash) = password_hash AS ok
       FROM app_users
      WHERE lower(username) = lower($1) OR lower(email) = lower($1)`,
    [login, password],
  );

  const row = rows[0];
  if (!row?.ok) {
    return res.status(401).json({ error: "Credenciales incorrectas." });
  }

  const user = publicUser(row);
  res.json({
    token: createToken(user),
    user,
    username: user.username,
    expiresIn: tokenTtlSeconds,
  });
});

router.get("/session", requireAuth, async (req, res) => {
  // Leemos el usuario de la DB para reflejar cambios de nombre/avatar aunque el
  // token se haya firmado antes. Devolvemos también un token fresco.
  const { rows } = await query(
    "SELECT id, username, avatar FROM app_users WHERE id = $1",
    [req.user.id],
  );
  const user = rows[0] ? publicUser(rows[0]) : publicUser(req.user);

  res.json({ user, token: createToken(user), expiresIn: tokenTtlSeconds });
});

router.patch("/profile", requireAuth, async (req, res) => {
  const { username, password, currentPassword, avatar } = req.body ?? {};
  const changes = {
    username: username !== undefined,
    password: password !== undefined,
    avatar: avatar !== undefined,
  };

  if (!Object.values(changes).some(Boolean)) {
    return res.status(400).json({ error: "No hay cambios para guardar." });
  }

  let cleanUsername;
  if (changes.username) {
    if (typeof username !== "string") {
      return res.status(400).json({ error: "El usuario no es válido." });
    }
    cleanUsername = username.trim();
    if (cleanUsername.length < 3 || cleanUsername.length > 80 || /\s/.test(cleanUsername)) {
      return res.status(400).json({
        error: "El usuario debe tener entre 3 y 80 caracteres y sin espacios.",
      });
    }
  }

  if (changes.password) {
    if (typeof password !== "string" || password.length < 6 || password.length > 200) {
      return res.status(400).json({
        error: "La nueva contraseña debe tener entre 6 y 200 caracteres.",
      });
    }
    if (typeof currentPassword !== "string" || !currentPassword) {
      return res.status(400).json({ error: "Introduce la contraseña actual." });
    }
  }

  if (changes.avatar && !validAvatar(avatar)) {
    return res.status(400).json({
      error: "La imagen no es válida o supera el tamaño permitido.",
    });
  }

  if (changes.password) {
    const { rows } = await query(
      "SELECT crypt($2, password_hash) = password_hash AS ok FROM app_users WHERE id = $1",
      [req.user.id, currentPassword],
    );
    if (!rows[0]?.ok) {
      // 400 y no 401: apiFetch interpreta un 401 como sesión caducada y cerraría la sesión.
      return res.status(400).json({ error: "La contraseña actual no es correcta." });
    }
  }

  if (changes.username) {
    const { rows } = await query(
      "SELECT 1 FROM app_users WHERE lower(username) = lower($1) AND id <> $2",
      [cleanUsername, req.user.id],
    );
    if (rows.length) {
      return res.status(409).json({ error: "Ese nombre de usuario ya está en uso." });
    }
  }

  const sets = [];
  const values = [];

  if (changes.username) {
    values.push(cleanUsername);
    sets.push(`username = $${values.length}`);
  }

  if (changes.password) {
    const { rows } = await query("SELECT crypt($1, gen_salt('bf', 10)) AS hash", [password]);
    values.push(rows[0].hash);
    sets.push(`password_hash = $${values.length}`);
  }

  if (changes.avatar) {
    values.push(avatar);
    sets.push(`avatar = $${values.length}`);
  }

  values.push(req.user.id);

  try {
    const { rows } = await query(
      `UPDATE app_users SET ${sets.join(", ")} WHERE id = $${values.length}
       RETURNING id, username, avatar`,
      values,
    );
    const user = publicUser(rows[0]);
    res.json({ user, token: createToken(user), expiresIn: tokenTtlSeconds });
  } catch (error) {
    if (error?.code === "23505") {
      return res.status(409).json({ error: "Ese nombre de usuario ya está en uso." });
    }
    throw error;
  }
});

export default router;
