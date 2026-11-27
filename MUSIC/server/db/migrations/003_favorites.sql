-- Favoritos por canción: cada usuario marca solo las suyas.
-- Aplicar con: psql "$DATABASE_URL" -f server/db/migrations/003_favorites.sql

ALTER TABLE tracks ADD COLUMN IF NOT EXISTS favorite boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS tracks_owner_favorite_idx ON tracks (owner_id, favorite) WHERE favorite;
