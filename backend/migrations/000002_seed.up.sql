-- Permissions
INSERT INTO permissions (id, code, module, description) VALUES
  (gen_random_uuid(), 'cp_management.view', 'cp_management', 'View content providers'),
  (gen_random_uuid(), 'cp_management.create', 'cp_management', 'Create content providers'),
  (gen_random_uuid(), 'cp_management.edit', 'cp_management', 'Edit content providers'),
  (gen_random_uuid(), 'cp_management.suspend', 'cp_management', 'Suspend content providers'),
  (gen_random_uuid(), 'series.view', 'series', 'View series'),
  (gen_random_uuid(), 'series.create', 'series', 'Create series'),
  (gen_random_uuid(), 'series.edit', 'series', 'Edit series'),
  (gen_random_uuid(), 'series.delete', 'series', 'Delete series'),
  (gen_random_uuid(), 'series.publish', 'series', 'Publish series'),
  (gen_random_uuid(), 'chapter.view', 'chapter', 'View chapters'),
  (gen_random_uuid(), 'chapter.upload', 'chapter', 'Upload chapters'),
  (gen_random_uuid(), 'chapter.edit', 'chapter', 'Edit chapters'),
  (gen_random_uuid(), 'chapter.delete', 'chapter', 'Delete chapters'),
  (gen_random_uuid(), 'chapter.approve', 'chapter', 'Approve chapters'),
  (gen_random_uuid(), 'chapter.publish', 'chapter', 'Publish chapters'),
  (gen_random_uuid(), 'chapter.schedule', 'chapter', 'Schedule chapters'),
  (gen_random_uuid(), 'user.view', 'user', 'View app users'),
  (gen_random_uuid(), 'user.ban', 'user', 'Ban app users'),
  (gen_random_uuid(), 'user.export', 'user', 'Export app users'),
  (gen_random_uuid(), 'cms_user.view', 'cms_user', 'View CMS users'),
  (gen_random_uuid(), 'cms_user.create', 'cms_user', 'Create CMS users'),
  (gen_random_uuid(), 'cms_user.edit', 'cms_user', 'Edit CMS users'),
  (gen_random_uuid(), 'analytics.view', 'analytics', 'View analytics'),
  (gen_random_uuid(), 'analytics.view_own_cp', 'analytics', 'View own CP analytics');

-- Roles
INSERT INTO roles (id, name, is_custom) VALUES
  ('00000000-0000-0000-0000-000000000001', 'Super Admin', false),
  ('00000000-0000-0000-0000-000000000002', 'Admin', false),
  ('00000000-0000-0000-0000-000000000003', 'CP Manager', false),
  ('00000000-0000-0000-0000-000000000004', 'CP Editor', false),
  ('00000000-0000-0000-0000-000000000005', 'Moderator', false),
  ('00000000-0000-0000-0000-000000000006', 'Finance Viewer', false),
  ('00000000-0000-0000-0000-000000000007', 'Read-only', false);

-- Super Admin gets all permissions
INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000001', id FROM permissions;

-- Admin gets all except cms_user.create
INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000002', id FROM permissions
WHERE code != 'cms_user.create';

-- CP Manager
INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000003', id FROM permissions
WHERE code IN (
  'cp_management.view', 'series.view', 'series.create', 'series.edit', 'series.publish',
  'chapter.view', 'chapter.upload', 'chapter.edit', 'chapter.approve', 'chapter.publish', 'chapter.schedule',
  'analytics.view_own_cp'
);

-- CP Editor
INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000004', id FROM permissions
WHERE code IN (
  'series.view', 'series.create', 'series.edit',
  'chapter.view', 'chapter.upload', 'chapter.edit',
  'analytics.view_own_cp'
);

-- Read-only
INSERT INTO role_permissions (role_id, permission_id)
SELECT '00000000-0000-0000-0000-000000000007', id FROM permissions
WHERE code LIKE '%.view%';

-- Taxonomy samples
INSERT INTO genres (name) VALUES ('Action'), ('Romance'), ('Fantasy'), ('Comedy'), ('Drama');
INSERT INTO tropes (name) VALUES ('Enemies to Lovers'), ('Isekai'), ('School Life'), ('Revenge');
INSERT INTO moods (name) VALUES ('Dark'), ('Lighthearted'), ('Suspenseful'), ('Emotional');
