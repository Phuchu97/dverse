-- Metadata management: visibility, entity tables, permissions

-- Extend existing taxonomy tables
ALTER TABLE genres
  ADD COLUMN IF NOT EXISTS slug VARCHAR(120),
  ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

ALTER TABLE tropes
  ADD COLUMN IF NOT EXISTS slug VARCHAR(120),
  ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

ALTER TABLE moods
  ADD COLUMN IF NOT EXISTS slug VARCHAR(120),
  ADD COLUMN IF NOT EXISTS is_visible BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ;

UPDATE genres SET slug = lower(regexp_replace(trim(name), '[^a-zA-Z0-9]+', '-', 'g')) WHERE slug IS NULL OR slug = '';
UPDATE tropes SET slug = lower(regexp_replace(trim(name), '[^a-zA-Z0-9]+', '-', 'g')) WHERE slug IS NULL OR slug = '';
UPDATE moods SET slug = lower(regexp_replace(trim(name), '[^a-zA-Z0-9]+', '-', 'g')) WHERE slug IS NULL OR slug = '';

CREATE UNIQUE INDEX IF NOT EXISTS idx_genres_slug ON genres(slug) WHERE slug IS NOT NULL AND slug <> '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_tropes_slug ON tropes(slug) WHERE slug IS NOT NULL AND slug <> '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_moods_slug ON moods(slug) WHERE slug IS NOT NULL AND slug <> '';

-- New metadata entity tables
CREATE TABLE authors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    is_visible BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE TABLE publishers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    is_visible BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE TABLE countries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    is_visible BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE TABLE translators (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    is_visible BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE TABLE content_formats (
    code VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    is_visible BOOLEAN NOT NULL DEFAULT true,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE TABLE age_ratings (
    code VARCHAR(20) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(255),
    min_age INT,
    is_visible BOOLEAN NOT NULL DEFAULT true,
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

-- Series links to metadata entities
ALTER TABLE series
  ADD COLUMN IF NOT EXISTS author_id UUID REFERENCES authors(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS publisher_id UUID REFERENCES publishers(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS origin_country_id UUID REFERENCES countries(id) ON DELETE SET NULL;

CREATE TABLE series_translators (
    series_id UUID NOT NULL REFERENCES series(id) ON DELETE CASCADE,
    translator_id UUID NOT NULL REFERENCES translators(id) ON DELETE CASCADE,
    PRIMARY KEY (series_id, translator_id)
);

CREATE INDEX IF NOT EXISTS idx_series_author_id ON series(author_id);
CREATE INDEX IF NOT EXISTS idx_series_publisher_id ON series(publisher_id);
CREATE INDEX IF NOT EXISTS idx_series_origin_country_id ON series(origin_country_id);

-- Junction tables cascade when metadata entry is deleted
ALTER TABLE series_genres DROP CONSTRAINT IF EXISTS series_genres_genre_id_fkey;
ALTER TABLE series_genres
  ADD CONSTRAINT series_genres_genre_id_fkey
  FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE CASCADE;

ALTER TABLE series_tropes DROP CONSTRAINT IF EXISTS series_tropes_trope_id_fkey;
ALTER TABLE series_tropes
  ADD CONSTRAINT series_tropes_trope_id_fkey
  FOREIGN KEY (trope_id) REFERENCES tropes(id) ON DELETE CASCADE;

ALTER TABLE series_moods DROP CONSTRAINT IF EXISTS series_moods_mood_id_fkey;
ALTER TABLE series_moods
  ADD CONSTRAINT series_moods_mood_id_fkey
  FOREIGN KEY (mood_id) REFERENCES moods(id) ON DELETE CASCADE;

-- Seed content formats (4.6) and age ratings (4.7)
INSERT INTO content_formats (code, name, slug, sort_order) VALUES
  ('manga', 'Manga / Truyện tranh', 'manga', 1),
  ('webtoon', 'Webtoon', 'webtoon', 2),
  ('light_novel', 'Light Novel / Tiểu thuyết', 'light-novel', 3),
  ('novel', 'Tiểu thuyết chữ', 'novel', 4)
ON CONFLICT (code) DO NOTHING;

INSERT INTO age_ratings (code, name, description, min_age, sort_order) VALUES
  ('P', 'P — Phổ thông', 'Mọi lứa tuổi', 0, 1),
  ('K', 'K — Trẻ em', 'Dưới 13 tuổi', 0, 2),
  ('T13', 'T13 — 13+', 'Từ 13 tuổi', 13, 3),
  ('T16', 'T16 — 16+', 'Từ 16 tuổi', 16, 4),
  ('T18', 'T18 — 18+', 'Từ 18 tuổi', 18, 5)
ON CONFLICT (code) DO NOTHING;

-- Migrate distinct author/publisher text on series into entity tables
INSERT INTO authors (name, slug)
SELECT DISTINCT trim(author), lower(regexp_replace(trim(author), '[^a-zA-Z0-9]+', '-', 'g'))
FROM series
WHERE author IS NOT NULL AND trim(author) <> ''
ON CONFLICT (slug) DO NOTHING;

INSERT INTO publishers (name, slug)
SELECT DISTINCT trim(publisher), lower(regexp_replace(trim(publisher), '[^a-zA-Z0-9]+', '-', 'g'))
FROM series
WHERE publisher IS NOT NULL AND trim(publisher) <> ''
ON CONFLICT (slug) DO NOTHING;

UPDATE series s
SET author_id = a.id
FROM authors a
WHERE s.author IS NOT NULL AND trim(s.author) <> ''
  AND lower(regexp_replace(trim(s.author), '[^a-zA-Z0-9]+', '-', 'g')) = a.slug
  AND s.author_id IS NULL;

UPDATE series s
SET publisher_id = p.id
FROM publishers p
WHERE s.publisher IS NOT NULL AND trim(s.publisher) <> ''
  AND lower(regexp_replace(trim(s.publisher), '[^a-zA-Z0-9]+', '-', 'g')) = p.slug
  AND s.publisher_id IS NULL;

-- Metadata permissions
INSERT INTO permissions (id, code, module, description) VALUES
  (gen_random_uuid(), 'metadata.view', 'metadata', 'View metadata catalog'),
  (gen_random_uuid(), 'metadata.create', 'metadata', 'Create metadata entries'),
  (gen_random_uuid(), 'metadata.edit', 'metadata', 'Edit metadata entries'),
  (gen_random_uuid(), 'metadata.delete', 'metadata', 'Delete metadata entries')
ON CONFLICT (code) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000001', id FROM permissions
WHERE code LIKE 'metadata.%'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000002', id FROM permissions
WHERE code LIKE 'metadata.%'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000003', id FROM permissions
WHERE code IN ('metadata.view', 'metadata.create', 'metadata.edit')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000007', id FROM permissions
WHERE code = 'metadata.view'
ON CONFLICT DO NOTHING;
