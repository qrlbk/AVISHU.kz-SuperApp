-- AVISHU Superapp: seed (local + cloud)
-- Creates auth users (email/password) then public profiles and catalog.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Demo auth users (password for all: demo123456)
INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  recovery_sent_at,
  last_sign_in_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
) VALUES
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000001',
    'authenticated',
    'authenticated',
    'client@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000002',
    'authenticated',
    'authenticated',
    'partner@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000003',
    'authenticated',
    'authenticated',
    'production@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000004',
    'authenticated',
    'authenticated',
    'owner@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000005',
    'authenticated',
    'authenticated',
    'manager@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000006',
    'authenticated',
    'authenticated',
    'warehouse@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000007',
    'authenticated',
    'authenticated',
    'client2@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000008',
    'authenticated',
    'authenticated',
    'client3@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-000000000009',
    'authenticated',
    'authenticated',
    'partner.astana@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-00000000000a',
    'authenticated',
    'authenticated',
    'production.astana@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-00000000000b',
    'authenticated',
    'authenticated',
    'manager.astana@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-00000000000c',
    'authenticated',
    'authenticated',
    'warehouse.astana@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '00000000-0000-0000-0000-00000000000d',
    'authenticated',
    'authenticated',
    'client.astana@avishu.kz',
    crypt('demo123456', gen_salt('bf')),
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}',
    '{}',
    now(),
    now(),
    '',
    '',
    '',
    ''
  );

INSERT INTO auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
) VALUES
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000001',
    '{"sub":"00000000-0000-0000-0000-000000000001","email":"client@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-000000000001',
    now(),
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000002',
    '{"sub":"00000000-0000-0000-0000-000000000002","email":"partner@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-000000000002',
    now(),
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000003',
    '{"sub":"00000000-0000-0000-0000-000000000003","email":"production@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-000000000003',
    now(),
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000004',
    '{"sub":"00000000-0000-0000-0000-000000000004","email":"owner@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-000000000004',
    now(),
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000005',
    '{"sub":"00000000-0000-0000-0000-000000000005","email":"manager@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-000000000005',
    now(),
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000006',
    '{"sub":"00000000-0000-0000-0000-000000000006","email":"warehouse@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-000000000006',
    now(),
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000007',
    '{"sub":"00000000-0000-0000-0000-000000000007","email":"client2@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-000000000007',
    now(),
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000008',
    '{"sub":"00000000-0000-0000-0000-000000000008","email":"client3@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-000000000008',
    now(),
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-000000000009',
    '{"sub":"00000000-0000-0000-0000-000000000009","email":"partner.astana@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-000000000009',
    now(),
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-00000000000a',
    '{"sub":"00000000-0000-0000-0000-00000000000a","email":"production.astana@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-00000000000a',
    now(),
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-00000000000b',
    '{"sub":"00000000-0000-0000-0000-00000000000b","email":"manager.astana@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-00000000000b',
    now(),
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-00000000000c',
    '{"sub":"00000000-0000-0000-0000-00000000000c","email":"warehouse.astana@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-00000000000c',
    now(),
    now(),
    now()
  ),
  (
    gen_random_uuid(),
    '00000000-0000-0000-0000-00000000000d',
    '{"sub":"00000000-0000-0000-0000-00000000000d","email":"client.astana@avishu.kz"}'::jsonb,
    'email',
    '00000000-0000-0000-0000-00000000000d',
    now(),
    now(),
    now()
  );

-- Profiles (must match auth user ids above; organizations from migration 004)
INSERT INTO users (id, email, full_name, role, phone, franchise_id, production_unit_id, organization_id) VALUES
  ('00000000-0000-0000-0000-000000000001', 'client@avishu.kz', 'Алия Нурланова', 'client', '+7 707 123 4567', NULL, NULL, '11111111-1111-1111-1111-111111111111'),
  ('00000000-0000-0000-0000-000000000002', 'partner@avishu.kz', 'Данияр Серик', 'franchisee', '+7 701 987 6543', 'franchise-almaty-01', NULL, '11111111-1111-1111-1111-111111111111'),
  ('00000000-0000-0000-0000-000000000003', 'production@avishu.kz', 'Мастер Цеха', 'production', '+7 702 555 1234', NULL, 'unit-001', '11111111-1111-1111-1111-111111111111'),
  ('00000000-0000-0000-0000-000000000004', 'owner@avishu.kz', 'Сеть AVISHU', 'owner', NULL, NULL, NULL, NULL),
  ('00000000-0000-0000-0000-000000000005', 'manager@avishu.kz', 'Айгерим Менеджер', 'manager', '+7 707 000 0001', NULL, NULL, '11111111-1111-1111-1111-111111111111'),
  ('00000000-0000-0000-0000-000000000006', 'warehouse@avishu.kz', 'Склад Атырау', 'warehouse', '+7 707 000 0002', NULL, NULL, '11111111-1111-1111-1111-111111111111'),
  ('00000000-0000-0000-0000-000000000007', 'client2@avishu.kz', 'Мария Ким', 'client', '+7 708 111 2233', NULL, NULL, '11111111-1111-1111-1111-111111111111'),
  ('00000000-0000-0000-0000-000000000008', 'client3@avishu.kz', 'Ерлан Беков', 'client', '+7 705 444 5566', NULL, NULL, '11111111-1111-1111-1111-111111111111'),
  ('00000000-0000-0000-0000-000000000009', 'partner.astana@avishu.kz', 'Нурсултан Астана', 'franchisee', '+7 717 100 2001', 'franchise-astana-01', NULL, '22222222-2222-2222-2222-222222222222'),
  ('00000000-0000-0000-0000-00000000000a', 'production.astana@avishu.kz', 'Цех Астана', 'production', '+7 717 100 2002', NULL, 'unit-astana-001', '22222222-2222-2222-2222-222222222222'),
  ('00000000-0000-0000-0000-00000000000b', 'manager.astana@avishu.kz', 'Гульнар Менеджер', 'manager', '+7 717 100 2003', NULL, NULL, '22222222-2222-2222-2222-222222222222'),
  ('00000000-0000-0000-0000-00000000000c', 'warehouse.astana@avishu.kz', 'Склад Астана', 'warehouse', '+7 717 100 2004', NULL, NULL, '22222222-2222-2222-2222-222222222222'),
  ('00000000-0000-0000-0000-00000000000d', 'client.astana@avishu.kz', 'Айжан Есимова', 'client', '+7 717 200 3001', NULL, NULL, '22222222-2222-2222-2222-222222222222');

INSERT INTO products (id, title, description, price, image_url, availability_type, is_active) VALUES
  (gen_random_uuid(), 'SILK EVENING DRESS', 'Hand-crafted silk evening dress with delicate embroidery. Perfect for special occasions.', 185000, 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&q=80', 'in_stock', true),
  (gen_random_uuid(), 'TAILORED BLAZER', 'Premium wool blend blazer with structured shoulders and satin lining.', 125000, 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=800&q=80', 'in_stock', true),
  (gen_random_uuid(), 'CASHMERE COAT', 'Luxurious cashmere overcoat in charcoal. Made-to-measure available.', 320000, 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?w=800&q=80', 'preorder', true),
  (gen_random_uuid(), 'LINEN SUMMER SET', 'Relaxed-fit linen co-ord set. Breathable and effortlessly elegant.', 89000, 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800&q=80', 'in_stock', true),
  (gen_random_uuid(), 'WOOL TROUSERS', 'High-waisted wool trousers with pressed crease. Timeless silhouette.', 78000, 'https://images.unsplash.com/photo-1506629082955-511b1aa562c8?w=800&q=80', 'in_stock', true),
  (gen_random_uuid(), 'BRIDAL GOWN', 'Bespoke bridal gown with hand-sewn pearl detailing. 6-week lead time.', 450000, 'https://images.unsplash.com/photo-1594552072238-b8a33785b261?w=800&q=80', 'preorder', true),
  (gen_random_uuid(), 'LEATHER JACKET', 'Italian leather moto jacket with custom hardware. Unisex design.', 210000, 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&q=80', 'in_stock', true),
  (gen_random_uuid(), 'KNIT TURTLENECK', 'Merino wool turtleneck in cream. Lightweight and versatile.', 52000, 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=800&q=80', 'in_stock', true);

-- Loyalty (upsert: client row may already exist from trg_users_create_loyalty_profile)
INSERT INTO loyalty_profiles (client_id, points, level, progress_percent) VALUES
  ('00000000-0000-0000-0000-000000000001', 150, 'Silver', 25)
ON CONFLICT (client_id) DO UPDATE SET
  points = EXCLUDED.points,
  level = EXCLUDED.level,
  progress_percent = EXCLUDED.progress_percent;

-- Demo history (requires migration 002 loyalty_point_events)
INSERT INTO loyalty_point_events (client_id, order_id, delta, balance_after, reason) VALUES
  ('00000000-0000-0000-0000-000000000001', NULL, 150, 150, 'order_ready');

-- Sewing SLA: default norm per product (migration 004)
INSERT INTO product_sewing_norms (product_id, target_work_minutes)
SELECT id, 480 FROM products;

-- Demo fabric + stock + one norm line (requires migration 004)
INSERT INTO fabrics (id, organization_id, name, color, sku) VALUES
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'Silk charmeuse', 'Ivory', 'FAB-SILK-01');

INSERT INTO fabric_stock_movements (organization_id, fabric_id, delta_meters, reason, order_id, recorded_by) VALUES
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 120, 'initial_stock', NULL, '00000000-0000-0000-0000-000000000006');

INSERT INTO product_fabric_norms (product_id, fabric_id, planned_meters)
SELECT p.id, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, 4.5
FROM products p
WHERE p.title = 'SILK EVENING DRESS'
LIMIT 1;

INSERT INTO staff_capacity (user_id, organization_id, daily_capacity_minutes, effective_from) VALUES
  ('00000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 420, CURRENT_DATE),
  ('00000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 360, CURRENT_DATE - 5),
  ('00000000-0000-0000-0000-00000000000a', '22222222-2222-2222-2222-222222222222', 390, CURRENT_DATE),
  ('00000000-0000-0000-0000-00000000000a', '22222222-2222-2222-2222-222222222222', 420, CURRENT_DATE - 3);

-- ---------------------------------------------------------------------------
-- Synthetic dataset: extra catalog, orders, events, assignments, stock, consumption
-- ---------------------------------------------------------------------------
INSERT INTO products (id, title, description, price, image_url, availability_type, is_active) VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'VISCOSE MIDI SKIRT', 'Bias-cut midi skirt with side slit.', 64000, 'https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=800&q=80', 'in_stock', true),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'COTTON SHIRT DRESS', 'Shirt dress with belt, breathable cotton poplin.', 112000, 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=800&q=80', 'in_stock', true);

INSERT INTO product_sewing_norms (product_id, target_work_minutes) VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 360),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', 300)
ON CONFLICT (product_id) DO UPDATE SET target_work_minutes = EXCLUDED.target_work_minutes;

INSERT INTO fabrics (id, organization_id, name, color, sku) VALUES
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', '11111111-1111-1111-1111-111111111111', 'Wool melton', 'Charcoal', 'FAB-WOOL-02');

INSERT INTO fabric_stock_movements (organization_id, fabric_id, delta_meters, reason, order_id, recorded_by) VALUES
  ('11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 85.5, 'initial_stock', NULL, '00000000-0000-0000-0000-000000000006'),
  ('11111111-1111-1111-1111-111111111111', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', -12.0, 'adjustment', NULL, '00000000-0000-0000-0000-000000000006'),
  ('11111111-1111-1111-1111-111111111111', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 20.0, 'receipt', NULL, '00000000-0000-0000-0000-000000000006');

INSERT INTO product_fabric_norms (product_id, fabric_id, planned_meters) VALUES
  ((SELECT id FROM products WHERE title = 'TAILORED BLAZER' LIMIT 1), 'dddddddd-dddd-4ddd-8ddd-dddddddddddd', 2.1);

-- AVISHU Astana: fabric + norm for skirt (planned consumption ties to org 2222 stock)
INSERT INTO fabrics (id, organization_id, name, color, sku) VALUES
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'Cotton poplin', 'Sage', 'FAB-AST-COT-01');

INSERT INTO fabric_stock_movements (organization_id, fabric_id, delta_meters, reason, order_id, recorded_by) VALUES
  ('22222222-2222-2222-2222-222222222222', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 55, 'initial_stock', NULL, '00000000-0000-0000-0000-00000000000c');

INSERT INTO product_fabric_norms (product_id, fabric_id, planned_meters) VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 2.5);

-- Garment stock before RTW orders (migration 009 checks balance on order INSERT)
INSERT INTO product_stock_movements (
  organization_id, product_id, size_code, delta_units, reason, order_id, recorded_by
)
SELECT
  '11111111-1111-1111-1111-111111111111'::uuid,
  p.id,
  sz,
  CASE
    WHEN p.availability_type = 'in_stock'::availability_type THEN 3
    ELSE 2
  END,
  'initial_seed',
  NULL::uuid,
  '00000000-0000-0000-0000-000000000006'::uuid
FROM products p
CROSS JOIN unnest(ARRAY['XS', 'S', 'M', 'L', 'XL']::text[]) AS t(sz)
WHERE p.is_active = true
UNION ALL
SELECT
  '22222222-2222-2222-2222-222222222222'::uuid,
  p.id,
  sz,
  CASE
    WHEN p.availability_type = 'in_stock'::availability_type THEN 3
    ELSE 2
  END,
  'initial_seed',
  NULL::uuid,
  '00000000-0000-0000-0000-00000000000c'::uuid
FROM products p
CROSS JOIN unnest(ARRAY['XS', 'S', 'M', 'L', 'XL']::text[]) AS t(sz)
WHERE p.is_active = true;

-- Fixed order ids (deterministic demos)
INSERT INTO orders (
  id, client_id, product_id, franchisee_id, production_unit_id, status, order_type,
  organization_id, size_code, total_amount, preferred_ready_date, created_at, updated_at
) VALUES
  (
    'f1020001-0000-4000-8000-000000000001',
    '00000000-0000-0000-0000-000000000001',
    (SELECT id FROM products WHERE title = 'LINEN SUMMER SET' LIMIT 1),
    NULL, NULL, 'created', 'in_stock',
    '11111111-1111-1111-1111-111111111111', 'M', 89000, CURRENT_DATE + 10,
    now() - interval '3 days', now() - interval '3 days'
  ),
  (
    'f1020002-0000-4000-8000-000000000002',
    '00000000-0000-0000-0000-000000000001',
    (SELECT id FROM products WHERE title = 'WOOL TROUSERS' LIMIT 1),
    '00000000-0000-0000-0000-000000000002', NULL, 'accepted', 'in_stock',
    '11111111-1111-1111-1111-111111111111', 'S', 78000, CURRENT_DATE + 7,
    now() - interval '5 days', now() - interval '4 days'
  ),
  (
    'f1020003-0000-4000-8000-000000000003',
    '00000000-0000-0000-0000-000000000001',
    (SELECT id FROM products WHERE title = 'LEATHER JACKET' LIMIT 1),
    '00000000-0000-0000-0000-000000000002', 'unit-001', 'queued_for_production', 'in_stock',
    '11111111-1111-1111-1111-111111111111', 'M', 210000, CURRENT_DATE + 14,
    now() - interval '8 days', now() - interval '6 days'
  ),
  (
    'f1020004-0000-4000-8000-000000000004',
    '00000000-0000-0000-0000-000000000001',
    (SELECT id FROM products WHERE title = 'KNIT TURTLENECK' LIMIT 1),
    '00000000-0000-0000-0000-000000000002', 'unit-001', 'in_production', 'in_stock',
    '11111111-1111-1111-1111-111111111111', 'L', 52000, CURRENT_DATE + 3,
    now() - interval '4 days', now() - interval '2 days'
  ),
  (
    'f1020005-0000-4000-8000-000000000005',
    '00000000-0000-0000-0000-000000000001',
    (SELECT id FROM products WHERE title = 'SILK EVENING DRESS' LIMIT 1),
    '00000000-0000-0000-0000-000000000002', 'unit-001', 'ready', 'in_stock',
    '11111111-1111-1111-1111-111111111111', 'M', 185000, CURRENT_DATE - 2,
    now() - interval '26 days', now() - interval '1 day'
  ),
  (
    'f1020006-0000-4000-8000-000000000006',
    '00000000-0000-0000-0000-000000000007',
    (SELECT id FROM products WHERE title = 'CASHMERE COAT' LIMIT 1),
    NULL, NULL, 'created', 'preorder',
    '11111111-1111-1111-1111-111111111111', NULL, 320000, CURRENT_DATE + 30,
    now() - interval '2 days', now() - interval '2 days'
  ),
  (
    'f1020007-0000-4000-8000-000000000007',
    '00000000-0000-0000-0000-000000000007',
    (SELECT id FROM products WHERE title = 'VISCOSE MIDI SKIRT' LIMIT 1),
    '00000000-0000-0000-0000-000000000002', NULL, 'accepted', 'in_stock',
    '11111111-1111-1111-1111-111111111111', 'XS', 64000, CURRENT_DATE + 5,
    now() - interval '6 days', now() - interval '5 days'
  ),
  (
    'f1020008-0000-4000-8000-000000000008',
    '00000000-0000-0000-0000-000000000008',
    (SELECT id FROM products WHERE title = 'TAILORED BLAZER' LIMIT 1),
    '00000000-0000-0000-0000-000000000002', 'unit-001', 'ready', 'in_stock',
    '11111111-1111-1111-1111-111111111111', 'M', 125000, CURRENT_DATE - 1,
    now() - interval '18 days', now() - interval '1 day'
  ),
  (
    'f1020009-0000-4000-8000-000000000009',
    '00000000-0000-0000-0000-000000000001',
    (SELECT id FROM products WHERE title = 'BRIDAL GOWN' LIMIT 1),
    '00000000-0000-0000-0000-000000000002', NULL, 'accepted', 'preorder',
    '11111111-1111-1111-1111-111111111111', NULL, 450000, CURRENT_DATE + 45,
    now() - interval '10 days', now() - interval '9 days'
  ),
  (
    'f102000a-0000-4000-8000-00000000000a',
    '00000000-0000-0000-0000-000000000008',
    (SELECT id FROM products WHERE title = 'COTTON SHIRT DRESS' LIMIT 1),
    '00000000-0000-0000-0000-000000000002', 'unit-001', 'in_production', 'in_stock',
    '11111111-1111-1111-1111-111111111111', 'L', 112000, CURRENT_DATE + 6,
    now() - interval '7 days', now() - interval '3 days'
  ),
  (
    'f102000b-0000-4000-8000-00000000000b',
    '00000000-0000-0000-0000-000000000007',
    (SELECT id FROM products WHERE title = 'LINEN SUMMER SET' LIMIT 1),
    '00000000-0000-0000-0000-000000000002', 'unit-001', 'ready', 'in_stock',
    '11111111-1111-1111-1111-111111111111', 'XL', 89000, CURRENT_DATE - 3,
    now() - interval '14 days', now() - interval '2 days'
  ),
  (
    'f102000c-0000-4000-8000-00000000000c',
    '00000000-0000-0000-0000-000000000001',
    (SELECT id FROM products WHERE title = 'SILK EVENING DRESS' LIMIT 1),
    NULL, NULL, 'created', 'in_stock',
    '11111111-1111-1111-1111-111111111111', 'S', 185000, CURRENT_DATE + 21,
    now() - interval '1 day', now() - interval '1 day'
  ),
  (
    'f1020201-0000-4000-8000-000000000001',
    '00000000-0000-0000-0000-00000000000d',
    (SELECT id FROM products WHERE title = 'KNIT TURTLENECK' LIMIT 1),
    '00000000-0000-0000-0000-000000000009', NULL, 'created', 'in_stock',
    '22222222-2222-2222-2222-222222222222', 'M', 52000, CURRENT_DATE + 8,
    now() - interval '2 days', now() - interval '2 days'
  ),
  (
    'f1020202-0000-4000-8000-000000000002',
    '00000000-0000-0000-0000-00000000000d',
    (SELECT id FROM products WHERE title = 'WOOL TROUSERS' LIMIT 1),
    '00000000-0000-0000-0000-000000000009', NULL, 'accepted', 'in_stock',
    '22222222-2222-2222-2222-222222222222', 'L', 78000, CURRENT_DATE + 6,
    now() - interval '5 days', now() - interval '4 days'
  ),
  (
    'f1020203-0000-4000-8000-000000000003',
    '00000000-0000-0000-0000-00000000000d',
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    '00000000-0000-0000-0000-000000000009', 'unit-astana-001', 'in_production', 'in_stock',
    '22222222-2222-2222-2222-222222222222', 'S', 64000, CURRENT_DATE + 4,
    now() - interval '6 days', now() - interval '2 days'
  ),
  (
    'f1020204-0000-4000-8000-000000000004',
    '00000000-0000-0000-0000-00000000000d',
    (SELECT id FROM products WHERE title = 'LINEN SUMMER SET' LIMIT 1),
    '00000000-0000-0000-0000-000000000009', 'unit-astana-001', 'ready', 'in_stock',
    '22222222-2222-2222-2222-222222222222', 'M', 89000, CURRENT_DATE - 1,
    now() - interval '12 days', now() - interval '1 day'
  ),
  (
    'f1020205-0000-4000-8000-000000000005',
    '00000000-0000-0000-0000-00000000000d',
    (SELECT id FROM products WHERE title = 'CASHMERE COAT' LIMIT 1),
    '00000000-0000-0000-0000-000000000009', NULL, 'cancelled', 'preorder',
    '22222222-2222-2222-2222-222222222222', NULL, 320000, CURRENT_DATE + 40,
    now() - interval '4 days', now() - interval '1 day'
  );

-- Event history (triggers: duration on insert; loyalty when to_status = ready)
INSERT INTO order_events (order_id, event_type, from_status, to_status, actor_id, created_at) VALUES
  ('f1020001-0000-4000-8000-000000000001', 'status_change', NULL, 'created', '00000000-0000-0000-0000-000000000001', now() - interval '3 days'),
  ('f1020002-0000-4000-8000-000000000002', 'status_change', NULL, 'created', '00000000-0000-0000-0000-000000000001', now() - interval '5 days'),
  ('f1020002-0000-4000-8000-000000000002', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000002', now() - interval '4 days'),
  ('f1020003-0000-4000-8000-000000000003', 'status_change', NULL, 'created', '00000000-0000-0000-0000-000000000001', now() - interval '8 days'),
  ('f1020003-0000-4000-8000-000000000003', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000002', now() - interval '7 days'),
  ('f1020003-0000-4000-8000-000000000003', 'status_change', 'accepted', 'queued_for_production', '00000000-0000-0000-0000-000000000002', now() - interval '6 days'),
  ('f1020004-0000-4000-8000-000000000004', 'status_change', NULL, 'created', '00000000-0000-0000-0000-000000000001', now() - interval '4 days'),
  ('f1020004-0000-4000-8000-000000000004', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000002', now() - interval '3 days'),
  ('f1020004-0000-4000-8000-000000000004', 'status_change', 'accepted', 'queued_for_production', '00000000-0000-0000-0000-000000000002', now() - interval '3 days' + interval '30 minutes'),
  ('f1020004-0000-4000-8000-000000000004', 'status_change', 'queued_for_production', 'in_production', '00000000-0000-0000-0000-000000000003', now() - interval '2 days'),
  ('f1020005-0000-4000-8000-000000000005', 'status_change', NULL, 'created', '00000000-0000-0000-0000-000000000001', now() - interval '26 days'),
  ('f1020005-0000-4000-8000-000000000005', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000002', now() - interval '25 days'),
  ('f1020005-0000-4000-8000-000000000005', 'status_change', 'accepted', 'queued_for_production', '00000000-0000-0000-0000-000000000002', now() - interval '24 days'),
  ('f1020005-0000-4000-8000-000000000005', 'status_change', 'queued_for_production', 'in_production', '00000000-0000-0000-0000-000000000003', now() - interval '20 days'),
  ('f1020005-0000-4000-8000-000000000005', 'status_change', 'in_production', 'ready', '00000000-0000-0000-0000-000000000003', now() - interval '1 day'),
  ('f1020006-0000-4000-8000-000000000006', 'status_change', NULL, 'created', '00000000-0000-0000-0000-000000000007', now() - interval '2 days'),
  ('f1020007-0000-4000-8000-000000000007', 'status_change', NULL, 'created', '00000000-0000-0000-0000-000000000007', now() - interval '6 days'),
  ('f1020007-0000-4000-8000-000000000007', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000002', now() - interval '5 days'),
  ('f1020008-0000-4000-8000-000000000008', 'status_change', NULL, 'created', '00000000-0000-0000-0000-000000000008', now() - interval '18 days'),
  ('f1020008-0000-4000-8000-000000000008', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000002', now() - interval '17 days'),
  ('f1020008-0000-4000-8000-000000000008', 'status_change', 'accepted', 'queued_for_production', '00000000-0000-0000-0000-000000000002', now() - interval '16 days'),
  ('f1020008-0000-4000-8000-000000000008', 'status_change', 'queued_for_production', 'in_production', '00000000-0000-0000-0000-000000000003', now() - interval '12 days'),
  ('f1020008-0000-4000-8000-000000000008', 'status_change', 'in_production', 'ready', '00000000-0000-0000-0000-000000000003', now() - interval '1 day'),
  ('f1020009-0000-4000-8000-000000000009', 'status_change', NULL, 'created', '00000000-0000-0000-0000-000000000001', now() - interval '10 days'),
  ('f1020009-0000-4000-8000-000000000009', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000002', now() - interval '9 days'),
  ('f102000a-0000-4000-8000-00000000000a', 'status_change', NULL, 'created', '00000000-0000-0000-0000-000000000008', now() - interval '7 days'),
  ('f102000a-0000-4000-8000-00000000000a', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000002', now() - interval '6 days'),
  ('f102000a-0000-4000-8000-00000000000a', 'status_change', 'accepted', 'queued_for_production', '00000000-0000-0000-0000-000000000002', now() - interval '5 days'),
  ('f102000a-0000-4000-8000-00000000000a', 'status_change', 'queued_for_production', 'in_production', '00000000-0000-0000-0000-000000000003', now() - interval '3 days'),
  ('f102000b-0000-4000-8000-00000000000b', 'status_change', NULL, 'created', '00000000-0000-0000-0000-000000000007', now() - interval '14 days'),
  ('f102000b-0000-4000-8000-00000000000b', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000002', now() - interval '13 days'),
  ('f102000b-0000-4000-8000-00000000000b', 'status_change', 'accepted', 'queued_for_production', '00000000-0000-0000-0000-000000000002', now() - interval '12 days'),
  ('f102000b-0000-4000-8000-00000000000b', 'status_change', 'queued_for_production', 'in_production', '00000000-0000-0000-0000-000000000003', now() - interval '8 days'),
  ('f102000b-0000-4000-8000-00000000000b', 'status_change', 'in_production', 'ready', '00000000-0000-0000-0000-000000000003', now() - interval '2 days'),
  ('f102000c-0000-4000-8000-00000000000c', 'status_change', NULL, 'created', '00000000-0000-0000-0000-000000000001', now() - interval '1 day'),
  ('f1020201-0000-4000-8000-000000000001', 'status_change', NULL, 'created', '00000000-0000-0000-0000-00000000000d', now() - interval '2 days'),
  ('f1020202-0000-4000-8000-000000000002', 'status_change', NULL, 'created', '00000000-0000-0000-0000-00000000000d', now() - interval '5 days'),
  ('f1020202-0000-4000-8000-000000000002', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000009', now() - interval '4 days'),
  ('f1020203-0000-4000-8000-000000000003', 'status_change', NULL, 'created', '00000000-0000-0000-0000-00000000000d', now() - interval '6 days'),
  ('f1020203-0000-4000-8000-000000000003', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000009', now() - interval '5 days'),
  ('f1020203-0000-4000-8000-000000000003', 'status_change', 'accepted', 'queued_for_production', '00000000-0000-0000-0000-000000000009', now() - interval '4 days'),
  ('f1020203-0000-4000-8000-000000000003', 'status_change', 'queued_for_production', 'in_production', '00000000-0000-0000-0000-00000000000a', now() - interval '2 days'),
  ('f1020204-0000-4000-8000-000000000004', 'status_change', NULL, 'created', '00000000-0000-0000-0000-00000000000d', now() - interval '12 days'),
  ('f1020204-0000-4000-8000-000000000004', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000009', now() - interval '11 days'),
  ('f1020204-0000-4000-8000-000000000004', 'status_change', 'accepted', 'queued_for_production', '00000000-0000-0000-0000-000000000009', now() - interval '10 days'),
  ('f1020204-0000-4000-8000-000000000004', 'status_change', 'queued_for_production', 'in_production', '00000000-0000-0000-0000-00000000000a', now() - interval '5 days'),
  ('f1020204-0000-4000-8000-000000000004', 'status_change', 'in_production', 'ready', '00000000-0000-0000-0000-00000000000a', now() - interval '1 day'),
  ('f1020205-0000-4000-8000-000000000005', 'status_change', NULL, 'created', '00000000-0000-0000-0000-00000000000d', now() - interval '4 days'),
  ('f1020205-0000-4000-8000-000000000005', 'status_change', 'created', 'accepted', '00000000-0000-0000-0000-000000000009', now() - interval '3 days'),
  ('f1020205-0000-4000-8000-000000000005', 'status_change', 'accepted', 'cancelled', '00000000-0000-0000-0000-00000000000b', now() - interval '1 day');

INSERT INTO order_assignments (order_id, assignee_id, role, assigned_at) VALUES
  ('f1020004-0000-4000-8000-000000000004', '00000000-0000-0000-0000-000000000003', 'production', now() - interval '2 days'),
  ('f1020003-0000-4000-8000-000000000003', '00000000-0000-0000-0000-000000000003', 'production', now() - interval '6 days'),
  ('f102000a-0000-4000-8000-00000000000a', '00000000-0000-0000-0000-000000000003', 'production', now() - interval '3 days'),
  ('f1020203-0000-4000-8000-000000000003', '00000000-0000-0000-0000-00000000000a', 'production', now() - interval '2 days'),
  ('f1020204-0000-4000-8000-000000000004', '00000000-0000-0000-0000-00000000000a', 'production', now() - interval '5 days');

-- order_fabric_consumption for f1020005 is created automatically by migration 007 trigger when
-- the in_production order_event is inserted below.

-- Reconcile loyalty tier for clients after automated awards from ready orders
UPDATE loyalty_profiles lp
SET
  level = lv.level,
  progress_percent = lv.progress_percent
FROM loyalty_profiles lp2
CROSS JOIN LATERAL loyalty_level_and_progress(lp2.points) AS lv
WHERE lp.client_id = lp2.client_id
  AND lp.client_id IN (
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000007',
    '00000000-0000-0000-0000-000000000008',
    '00000000-0000-0000-0000-00000000000d'
  );

-- Hybrid catalog (migration 006): demo org publishes all active SKUs; initial garment units for storefront RPC
INSERT INTO organization_product_listings (organization_id, product_id, is_published, allow_preorder)
SELECT '11111111-1111-1111-1111-111111111111', id, true, true
FROM products
WHERE is_active = true
ON CONFLICT (organization_id, product_id) DO UPDATE SET
  is_published = EXCLUDED.is_published,
  allow_preorder = EXCLUDED.allow_preorder,
  updated_at = now();

INSERT INTO organization_product_listings (organization_id, product_id, is_published, allow_preorder)
SELECT '22222222-2222-2222-2222-222222222222', id, true, true
FROM products
WHERE is_active = true
ON CONFLICT (organization_id, product_id) DO UPDATE SET
  is_published = EXCLUDED.is_published,
  allow_preorder = EXCLUDED.allow_preorder,
  updated_at = now();

-- Garment stock per size (migration 008); aligns with owner size grid
UPDATE products
SET size_codes = ARRAY['XS', 'S', 'M', 'L', 'XL']::text[]
WHERE is_active = true;

DELETE FROM product_stock_movements
WHERE reason = 'initial_seed';

INSERT INTO product_stock_movements (
  organization_id, product_id, size_code, delta_units, reason, order_id, recorded_by
)
SELECT
  '11111111-1111-1111-1111-111111111111'::uuid,
  p.id,
  sz,
  CASE
    WHEN p.availability_type = 'in_stock'::availability_type THEN 3
    ELSE 2
  END,
  'initial_seed',
  NULL::uuid,
  '00000000-0000-0000-0000-000000000006'::uuid
FROM products p
CROSS JOIN unnest(ARRAY['XS', 'S', 'M', 'L', 'XL']::text[]) AS t(sz)
WHERE p.is_active = true
UNION ALL
SELECT
  '22222222-2222-2222-2222-222222222222'::uuid,
  p.id,
  sz,
  CASE
    WHEN p.availability_type = 'in_stock'::availability_type THEN 3
    ELSE 2
  END,
  'initial_seed',
  NULL::uuid,
  '00000000-0000-0000-0000-00000000000c'::uuid
FROM products p
CROSS JOIN unnest(ARRAY['XS', 'S', 'M', 'L', 'XL']::text[]) AS t(sz)
WHERE p.is_active = true;

-- Demo stock alerts (migration 015); synthetic rows for owner/staff UI
INSERT INTO stock_alerts (
  organization_id, alert_type, fabric_id, product_id, size_code,
  balance_after_numeric, threshold_numeric
) VALUES
  (
    '11111111-1111-1111-1111-111111111111',
    'fabric',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    NULL,
    NULL,
    4.2,
    5
  ),
  (
    '11111111-1111-1111-1111-111111111111',
    'product',
    NULL,
    'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    'M',
    2,
    3
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'fabric',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    NULL,
    NULL,
    4.8,
    5
  );

UPDATE organizations
SET
  default_checkout_franchisee_id = '00000000-0000-0000-0000-000000000002',
  default_checkout_production_unit_id = 'unit-001'
WHERE id = '11111111-1111-1111-1111-111111111111';

UPDATE organizations
SET
  default_checkout_franchisee_id = '00000000-0000-0000-0000-000000000009',
  default_checkout_production_unit_id = 'unit-astana-001'
WHERE id = '22222222-2222-2222-2222-222222222222';
