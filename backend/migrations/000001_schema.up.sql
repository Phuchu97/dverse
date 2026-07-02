CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- RBAC
CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    is_custom BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(100) NOT NULL UNIQUE,
    module VARCHAR(50) NOT NULL,
    description VARCHAR(255)
);

CREATE TABLE role_permissions (
    role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE cms_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id UUID NOT NULL REFERENCES roles(id),
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(500),
    phone VARCHAR(50),
    two_fa_enabled BOOLEAN NOT NULL DEFAULT true,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE content_providers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    logo_url VARCHAR(500),
    contact_email VARCHAR(255),
    contact_phone VARCHAR(50),
    bank_account_info JSONB,
    revenue_share_percent DECIMAL(5,2),
    contract_file_url VARCHAR(500),
    contract_expire_at DATE,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    specialty_tags TEXT[],
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE cms_user_cp (
    cms_user_id UUID NOT NULL REFERENCES cms_users(id) ON DELETE CASCADE,
    content_provider_id UUID NOT NULL REFERENCES content_providers(id) ON DELETE CASCADE,
    PRIMARY KEY (cms_user_id, content_provider_id)
);

-- End users
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(50) UNIQUE,
    email VARCHAR(255) UNIQUE,
    google_id VARCHAR(255) UNIQUE,
    apple_id VARCHAR(255) UNIQUE,
    nickname VARCHAR(255),
    avatar_url VARCHAR(500),
    bio TEXT,
    birthday DATE,
    gender VARCHAR(20),
    password_hash VARCHAR(255),
    source VARCHAR(20) NOT NULL DEFAULT 'otp',
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    country VARCHAR(100),
    language VARCHAR(10) NOT NULL DEFAULT 'vi',
    is_guest BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE TABLE user_bans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    banned_by UUID REFERENCES cms_users(id),
    reason VARCHAR(500),
    ban_type VARCHAR(20) NOT NULL,
    banned_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Taxonomy
CREATE TABLE genres (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE tropes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE moods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL UNIQUE
);

-- Series
CREATE TABLE series (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    content_provider_id UUID NOT NULL REFERENCES content_providers(id),
    title_vn VARCHAR(500) NOT NULL,
    title_en VARCHAR(500),
    slug VARCHAR(500) NOT NULL UNIQUE,
    author VARCHAR(255),
    artist VARCHAR(255),
    publisher VARCHAR(255),
    synopsis_vn TEXT,
    synopsis_en TEXT,
    thumbnail_url VARCHAR(500),
    banner_url VARCHAR(500),
    status VARCHAR(20) NOT NULL DEFAULT 'ongoing',
    age_rating VARCHAR(20),
    content_warning TEXT[],
    system_rating DECIMAL(3,1),
    admin_rating DECIMAL(3,1),
    first_chapter_published_at TIMESTAMPTZ,
    license_start_at DATE,
    license_end_at DATE,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    comment_enabled BOOLEAN NOT NULL DEFAULT true,
    seo_slug VARCHAR(500),
    seo_meta_description VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE TABLE series_genres (
    series_id UUID NOT NULL REFERENCES series(id) ON DELETE CASCADE,
    genre_id UUID NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
    PRIMARY KEY (series_id, genre_id)
);

CREATE TABLE series_tropes (
    series_id UUID NOT NULL REFERENCES series(id) ON DELETE CASCADE,
    trope_id UUID NOT NULL REFERENCES tropes(id) ON DELETE CASCADE,
    PRIMARY KEY (series_id, trope_id)
);

CREATE TABLE series_moods (
    series_id UUID NOT NULL REFERENCES series(id) ON DELETE CASCADE,
    mood_id UUID NOT NULL REFERENCES moods(id) ON DELETE CASCADE,
    PRIMARY KEY (series_id, mood_id)
);

-- Chapters
CREATE TABLE chapters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    series_id UUID NOT NULL REFERENCES series(id) ON DELETE CASCADE,
    title_vn VARCHAR(500),
    title_en VARCHAR(500),
    chapter_number INT NOT NULL,
    volume_number INT,
    format VARCHAR(20) NOT NULL DEFAULT 'webtoon',
    status VARCHAR(30) NOT NULL DEFAULT 'draft',
    unlock_type VARCHAR(20) NOT NULL DEFAULT 'free',
    coin_price INT NOT NULL DEFAULT 0,
    wff_days INT,
    preview_pages_count INT,
    preview_percent DECIMAL(5,2),
    special_tag VARCHAR(50),
    published_at TIMESTAMPTZ,
    scheduled_at TIMESTAMPTZ,
    is_deleted BOOLEAN NOT NULL DEFAULT false,
    created_by UUID REFERENCES cms_users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ,
    UNIQUE (series_id, chapter_number, volume_number)
);

CREATE TABLE chapter_pages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    page_number INT NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    width INT,
    height INT,
    file_size_kb INT,
    UNIQUE (chapter_id, page_number)
);

CREATE TABLE chapter_text_content (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL UNIQUE REFERENCES chapters(id) ON DELETE CASCADE,
    content TEXT,
    content_url VARCHAR(500),
    word_count INT
);

CREATE TABLE chapter_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL UNIQUE REFERENCES chapters(id) ON DELETE CASCADE,
    file_url VARCHAR(500) NOT NULL,
    file_type VARCHAR(20) NOT NULL,
    file_size_kb INT
);

CREATE TABLE chapter_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    version_no INT NOT NULL,
    snapshot JSONB NOT NULL,
    edited_by UUID REFERENCES cms_users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE chapter_approval_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    chapter_id UUID NOT NULL REFERENCES chapters(id) ON DELETE CASCADE,
    action VARCHAR(20) NOT NULL,
    actor_id UUID REFERENCES cms_users(id),
    reason VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_series_cp ON series(content_provider_id);
CREATE INDEX idx_series_status ON series(status) WHERE is_deleted = false;
CREATE INDEX idx_chapters_series ON chapters(series_id);
CREATE INDEX idx_chapters_status ON chapters(status) WHERE is_deleted = false;
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_cms_users_email ON cms_users(email);
