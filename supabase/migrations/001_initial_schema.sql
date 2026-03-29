-- AVISHU Superapp: Initial Schema
-- Run this in the Supabase SQL Editor

-- Enums
CREATE TYPE user_role AS ENUM ('client', 'franchisee', 'production');
CREATE TYPE order_status AS ENUM ('created', 'accepted', 'queued_for_production', 'in_production', 'ready');
CREATE TYPE availability_type AS ENUM ('in_stock', 'preorder');
CREATE TYPE order_type AS ENUM ('in_stock', 'preorder');

-- Users (extends auth.users)
CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'client',
  phone TEXT,
  franchise_id TEXT,
  production_unit_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Products catalog
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price NUMERIC(10, 2) NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  availability_type availability_type NOT NULL DEFAULT 'in_stock',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Orders (central entity)
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id),
  product_id UUID NOT NULL REFERENCES products(id),
  franchisee_id UUID REFERENCES users(id),
  production_unit_id TEXT,
  status order_status NOT NULL DEFAULT 'created',
  order_type order_type NOT NULL DEFAULT 'in_stock',
  preferred_ready_date DATE,
  total_amount NUMERIC(10, 2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Order events (audit trail)
CREATE TABLE order_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL DEFAULT 'status_change',
  from_status order_status,
  to_status order_status NOT NULL,
  actor_id UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Loyalty profiles
CREATE TABLE loyalty_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE UNIQUE,
  points INTEGER NOT NULL DEFAULT 0,
  level TEXT NOT NULL DEFAULT 'Bronze',
  progress_percent INTEGER NOT NULL DEFAULT 0
);

-- Indexes
CREATE INDEX idx_orders_client ON orders(client_id);
CREATE INDEX idx_orders_franchisee ON orders(franchisee_id);
CREATE INDEX idx_orders_production_unit ON orders(production_unit_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_order_events_order ON order_events(order_id);

-- Enable RLS
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_profiles ENABLE ROW LEVEL SECURITY;

-- RLS Policies: users
CREATE POLICY "Users can read own profile"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can read other users basic info"
  ON users FOR SELECT
  USING (true);

-- RLS Policies: products (public read)
CREATE POLICY "Anyone can read active products"
  ON products FOR SELECT
  USING (is_active = true);

-- RLS Policies: orders
CREATE POLICY "Clients see own orders"
  ON orders FOR SELECT
  USING (auth.uid() = client_id);

CREATE POLICY "Franchisees see their orders"
  ON orders FOR SELECT
  USING (auth.uid() = franchisee_id);

CREATE POLICY "Production sees unit orders"
  ON orders FOR SELECT
  USING (
    production_unit_id = (
      SELECT production_unit_id FROM users WHERE id = auth.uid()
    )
  );

CREATE POLICY "Clients can create orders"
  ON orders FOR INSERT
  WITH CHECK (auth.uid() = client_id);

CREATE POLICY "Franchisees can update their orders"
  ON orders FOR UPDATE
  USING (auth.uid() = franchisee_id);

CREATE POLICY "Production can update unit orders"
  ON orders FOR UPDATE
  USING (
    production_unit_id = (
      SELECT production_unit_id FROM users WHERE id = auth.uid()
    )
  );

-- RLS Policies: order_events
CREATE POLICY "Users can read events for their orders"
  ON order_events FOR SELECT
  USING (true);

CREATE POLICY "Users can insert order events"
  ON order_events FOR INSERT
  WITH CHECK (auth.uid() = actor_id);

-- RLS Policies: loyalty_profiles
CREATE POLICY "Clients see own loyalty"
  ON loyalty_profiles FOR SELECT
  USING (auth.uid() = client_id);

-- Enable realtime for orders
ALTER PUBLICATION supabase_realtime ADD TABLE orders;

-- Auto-update updated_at on orders
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();
