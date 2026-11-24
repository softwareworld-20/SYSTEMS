-- Perfil de la app: avatar como data URL (igual que las carátulas de tracks/album_meta).
-- Aplicar con: psql "$DATABASE_URL" -f server/db/migrations/002_profile.sql

ALTER TABLE app_users ADD COLUMN IF NOT EXISTS avatar text;
