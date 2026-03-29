-- Idempotent: add demo auth + identities + public.users for owner / manager / warehouse.
-- Run in Supabase SQL Editor as postgres (or after migrations 003+004 + org seed).
-- Password for all three: demo123456

CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
DECLARE
  iid uuid;
BEGIN
  SELECT instance_id INTO iid FROM auth.users ORDER BY created_at LIMIT 1;
  IF iid IS NULL THEN
    iid := '00000000-0000-0000-0000-000000000000'::uuid;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = '00000000-0000-0000-0000-000000000004') THEN
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, recovery_sent_at, last_sign_in_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
      iid,
      '00000000-0000-0000-0000-000000000004',
      'authenticated',
      'authenticated',
      'owner@avishu.kz',
      crypt('demo123456', gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{}'::jsonb,
      now(), now(),
      '', '', '', ''
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = '00000000-0000-0000-0000-000000000005') THEN
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, recovery_sent_at, last_sign_in_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
      iid,
      '00000000-0000-0000-0000-000000000005',
      'authenticated',
      'authenticated',
      'manager@avishu.kz',
      crypt('demo123456', gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{}'::jsonb,
      now(), now(),
      '', '', '', ''
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = '00000000-0000-0000-0000-000000000006') THEN
    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, recovery_sent_at, last_sign_in_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
      iid,
      '00000000-0000-0000-0000-000000000006',
      'authenticated',
      'authenticated',
      'warehouse@avishu.kz',
      crypt('demo123456', gen_salt('bf')),
      now(), now(), now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{}'::jsonb,
      now(), now(),
      '', '', '', ''
    );
  END IF;
END $$;

INSERT INTO auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
SELECT gen_random_uuid(),
       u.id,
       format('{"sub":"%s","email":"%s"}', u.id, u.email)::jsonb,
       'email',
       u.id::text,
       now(),
       now(),
       now()
FROM auth.users u
WHERE u.id IN (
  '00000000-0000-0000-0000-000000000004',
  '00000000-0000-0000-0000-000000000005',
  '00000000-0000-0000-0000-000000000006'
)
AND NOT EXISTS (
  SELECT 1 FROM auth.identities i WHERE i.user_id = u.id AND i.provider = 'email'
);

INSERT INTO public.users (id, email, full_name, role, phone, franchise_id, production_unit_id, organization_id) VALUES
  ('00000000-0000-0000-0000-000000000004', 'owner@avishu.kz', 'Сеть AVISHU', 'owner', NULL, NULL, NULL, NULL),
  ('00000000-0000-0000-0000-000000000005', 'manager@avishu.kz', 'Айгерим Менеджер', 'manager', '+7 707 000 0001', NULL, NULL, '11111111-1111-1111-1111-111111111111'),
  ('00000000-0000-0000-0000-000000000006', 'warehouse@avishu.kz', 'Склад Атырау', 'warehouse', '+7 707 000 0002', NULL, NULL, '11111111-1111-1111-1111-111111111111')
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role,
  phone = EXCLUDED.phone,
  organization_id = EXCLUDED.organization_id;
