-- Registro de usuarios: correo único y nombre/apellido.
-- Aplicar con: psql "$DATABASE_URL" -f server/db/migrations/004_registration.sql

ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS email text,
  ADD COLUMN IF NOT EXISTS first_name text,
  ADD COLUMN IF NOT EXISTS last_name text;

-- Un correo por cuenta; NULL permite al usuario demo (SamuelS) seguir sin correo.
CREATE UNIQUE INDEX IF NOT EXISTS app_users_email_lower_key
  ON app_users (lower(email)) WHERE email IS NOT NULL;

-- username ya es UNIQUE; este índice lo hace también insensible a mayúsculas.
CREATE UNIQUE INDEX IF NOT EXISTS app_users_username_lower_key
  ON app_users (lower(username));
