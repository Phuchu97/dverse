CREATE TABLE cms_login_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cms_user_id UUID REFERENCES cms_users(id) ON DELETE SET NULL,
    email VARCHAR(255) NOT NULL,
    ip VARCHAR(45),
    user_agent VARCHAR(500),
    success BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_cms_login_logs_user ON cms_login_logs(cms_user_id);
CREATE INDEX idx_cms_login_logs_created ON cms_login_logs(created_at DESC);

CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL,
    actor_id UUID REFERENCES cms_users(id) ON DELETE SET NULL,
    payload JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

CREATE TABLE series_related (
    series_id UUID NOT NULL REFERENCES series(id) ON DELETE CASCADE,
    related_series_id UUID NOT NULL REFERENCES series(id) ON DELETE CASCADE,
    PRIMARY KEY (series_id, related_series_id),
    CHECK (series_id <> related_series_id)
);
