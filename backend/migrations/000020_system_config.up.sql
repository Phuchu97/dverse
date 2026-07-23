-- System configuration: app settings, service links, notifications (FCM + in-app)

-- 9.4 App settings (singleton, pattern contact_settings)
CREATE TABLE app_settings (
    id UUID PRIMARY KEY DEFAULT '00000000-0000-0000-0000-000000000020',
    site_name VARCHAR(255) NOT NULL DEFAULT 'DVERSE',
    default_locale VARCHAR(10) NOT NULL DEFAULT 'vi',
    maintenance_mode BOOLEAN NOT NULL DEFAULT false,
    maintenance_message TEXT,
    feature_flags JSONB NOT NULL DEFAULT '{}',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO app_settings (id) VALUES ('00000000-0000-0000-0000-000000000020');

-- 9.3 Service links
CREATE TABLE service_links (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category VARCHAR(50) NOT NULL DEFAULT 'social',
    platform VARCHAR(50),
    label VARCHAR(255) NOT NULL,
    url VARCHAR(1000) NOT NULL,
    icon VARCHAR(100),
    sort_order INT NOT NULL DEFAULT 0,
    is_visible BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE INDEX idx_service_links_visible ON service_links(is_visible, category, sort_order);

-- 9.1 Device tokens (FCM)
CREATE TABLE device_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT NOT NULL,
    platform VARCHAR(20) NOT NULL DEFAULT 'web',
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, token)
);

CREATE INDEX idx_device_tokens_user ON device_tokens(user_id);

-- 9.1 Campaigns (admin-composed notifications)
CREATE TABLE notification_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    body TEXT NOT NULL,
    link_url VARCHAR(1000),
    audience_type VARCHAR(30) NOT NULL DEFAULT 'all',
    audience_series_id UUID REFERENCES series(id) ON DELETE SET NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    scheduled_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    sent_count INT NOT NULL DEFAULT 0,
    created_by UUID REFERENCES cms_users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ
);

CREATE INDEX idx_campaigns_status ON notification_campaigns(status, scheduled_at);

-- 9.1 In-app notifications
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(30) NOT NULL DEFAULT 'system',
    title VARCHAR(255) NOT NULL,
    body TEXT,
    link_url VARCHAR(1000),
    payload JSONB,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user ON notifications(user_id, created_at DESC);
CREATE INDEX idx_notifications_unread ON notifications(user_id) WHERE read_at IS NULL;

-- 9.1 Auto notification rules
CREATE TABLE notification_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(50) NOT NULL UNIQUE,
    enabled BOOLEAN NOT NULL DEFAULT true,
    title_template VARCHAR(255) NOT NULL,
    body_template TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO notification_rules (id, event_type, enabled, title_template, body_template) VALUES
  ('00000000-0000-0000-0020-000000000001', 'new_chapter', true,
   'Chương mới: {{series}}', '{{series}} vừa ra mắt Chương {{chapter_number}}. Đọc ngay!'),
  ('00000000-0000-0000-0020-000000000002', 'series_completed', true,
   '{{series}} đã hoàn thành', 'Bộ truyện {{series}} bạn theo dõi đã hoàn thành. Đọc trọn bộ ngay!');

-- Permissions
INSERT INTO permissions (id, code, module, description) VALUES
  ('00000000-0000-0000-0020-000000000101', 'system.view', 'system', 'View system configuration'),
  ('00000000-0000-0000-0020-000000000102', 'system.edit', 'system', 'Edit system configuration'),
  ('00000000-0000-0000-0020-000000000103', 'system.cache', 'system', 'Clear system cache'),
  ('00000000-0000-0000-0020-000000000104', 'notification.view', 'notification', 'View notification campaigns'),
  ('00000000-0000-0000-0020-000000000105', 'notification.send', 'notification', 'Create and send notifications')
ON CONFLICT (code) DO NOTHING;

-- Super Admin + Admin get all system/notification permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000001', id FROM permissions
WHERE code LIKE 'system.%' OR code LIKE 'notification.%'
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000002', id FROM permissions
WHERE code LIKE 'system.%' OR code LIKE 'notification.%'
ON CONFLICT DO NOTHING;
