DELETE FROM role_permissions
WHERE permission_id IN (SELECT id FROM permissions WHERE code LIKE 'layout.%');

DELETE FROM permissions WHERE code LIKE 'layout.%';

DROP TABLE IF EXISTS contact_messages;
DROP TABLE IF EXISTS contact_settings;
DROP TABLE IF EXISTS faq_items;
DROP TABLE IF EXISTS info_pages;
DROP TABLE IF EXISTS banners;
