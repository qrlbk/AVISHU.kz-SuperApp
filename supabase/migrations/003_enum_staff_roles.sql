-- New user_role values must be committed in a separate migration before any
-- function or cast references them (PostgreSQL: unsafe use of new enum value).

ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'owner';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'manager';
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'warehouse';
