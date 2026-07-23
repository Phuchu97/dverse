DELETE FROM role_permissions WHERE permission_id IN (
    SELECT id FROM permissions WHERE code LIKE 'system.%' OR code LIKE 'notification.%'
);
DELETE FROM permissions WHERE code LIKE 'system.%' OR code LIKE 'notification.%';

DROP TABLE IF EXISTS notification_rules;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS notification_campaigns;
DROP TABLE IF EXISTS device_tokens;
DROP TABLE IF EXISTS service_links;
DROP TABLE IF EXISTS app_settings;
