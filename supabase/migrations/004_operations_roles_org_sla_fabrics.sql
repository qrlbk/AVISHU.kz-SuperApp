-- Organizations, roles owner/manager/warehouse, scoped RLS, SLA norms, assignments, fabrics.

-- ---------------------------------------------------------------------------
-- Organizations
-- ---------------------------------------------------------------------------
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  timezone TEXT NOT NULL DEFAULT 'Asia/Almaty',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

-- Enum owner/manager/warehouse: migration 003_enum_staff_roles.sql (separate transaction).

-- ---------------------------------------------------------------------------
-- users: org + staff fields
-- ---------------------------------------------------------------------------
ALTER TABLE users
  ADD COLUMN organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN invited_by UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

-- ---------------------------------------------------------------------------
-- orders: organization + SLA
-- ---------------------------------------------------------------------------
ALTER TABLE orders
  ADD COLUMN organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  ADD COLUMN sla_target_at TIMESTAMPTZ,
  ADD COLUMN sla_breached_at TIMESTAMPTZ;

CREATE INDEX idx_orders_organization ON orders (organization_id);

-- ---------------------------------------------------------------------------
-- order_events: duration + metadata
-- ---------------------------------------------------------------------------
ALTER TABLE order_events
  ADD COLUMN duration_seconds INTEGER,
  ADD COLUMN metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

-- ---------------------------------------------------------------------------
-- Product sewing norms (SLA)
-- ---------------------------------------------------------------------------
CREATE TABLE product_sewing_norms (
  product_id UUID PRIMARY KEY REFERENCES products(id) ON DELETE CASCADE,
  target_work_minutes INTEGER NOT NULL CHECK (target_work_minutes > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE product_sewing_norms ENABLE ROW LEVEL SECURITY;

-- ---------------------------------------------------------------------------
-- Assignments & capacity
-- ---------------------------------------------------------------------------
CREATE TABLE order_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  assignee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'production',
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  released_at TIMESTAMPTZ,
  UNIQUE (order_id, assignee_id, role)
);

CREATE INDEX idx_order_assignments_assignee ON order_assignments (assignee_id);
CREATE INDEX idx_order_assignments_order ON order_assignments (order_id);

CREATE TABLE staff_capacity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  daily_capacity_minutes INTEGER NOT NULL CHECK (daily_capacity_minutes > 0),
  effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
  UNIQUE (user_id, effective_from)
);

CREATE INDEX idx_staff_capacity_user ON staff_capacity (user_id);

-- ---------------------------------------------------------------------------
-- Fabrics & stock movements
-- ---------------------------------------------------------------------------
CREATE TABLE fabrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT,
  sku TEXT,
  unit TEXT NOT NULL DEFAULT 'm',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_fabrics_org ON fabrics (organization_id);

CREATE TABLE product_fabric_norms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  fabric_id UUID NOT NULL REFERENCES fabrics(id) ON DELETE CASCADE,
  planned_meters NUMERIC(12, 3) NOT NULL CHECK (planned_meters > 0),
  UNIQUE (product_id, fabric_id)
);

CREATE TABLE order_fabric_consumption (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  fabric_id UUID NOT NULL REFERENCES fabrics(id) ON DELETE CASCADE,
  planned_meters NUMERIC(12, 3) NOT NULL,
  actual_meters NUMERIC(12, 3) NOT NULL,
  variance_reason TEXT,
  recorded_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_fabric_order ON order_fabric_consumption (order_id);

CREATE TABLE fabric_stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  fabric_id UUID NOT NULL REFERENCES fabrics(id) ON DELETE CASCADE,
  delta_meters NUMERIC(12, 3) NOT NULL,
  reason TEXT NOT NULL,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  recorded_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_fabric_movements_org_fabric ON fabric_stock_movements (organization_id, fabric_id);

-- ---------------------------------------------------------------------------
-- Seed organizations + backfill (default org for existing rows)
-- ---------------------------------------------------------------------------
INSERT INTO organizations (id, name, slug) VALUES
  ('11111111-1111-1111-1111-111111111111', 'AVISHU Almaty', 'almaty'),
  ('22222222-2222-2222-2222-222222222222', 'AVISHU Astana', 'astana');

UPDATE users SET organization_id = '11111111-1111-1111-1111-111111111111'
WHERE role IN ('franchisee', 'production', 'client') AND organization_id IS NULL;

UPDATE users SET organization_id = NULL WHERE role = 'client';

UPDATE orders o
SET organization_id = u.organization_id
FROM users u
WHERE o.franchisee_id = u.id AND u.organization_id IS NOT NULL AND o.organization_id IS NULL;

UPDATE orders SET organization_id = '11111111-1111-1111-1111-111111111111' WHERE organization_id IS NULL;

-- ---------------------------------------------------------------------------
-- Auth helpers (SECURITY DEFINER — bypass RLS for self lookup)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.auth_my_role()
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$ SELECT role FROM public.users WHERE id = auth.uid() $$;

CREATE OR REPLACE FUNCTION public.auth_my_org()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$ SELECT organization_id FROM public.users WHERE id = auth.uid() $$;

CREATE OR REPLACE FUNCTION public.auth_is_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'owner'::user_role
  )
$$;

GRANT EXECUTE ON FUNCTION public.auth_my_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.auth_my_org() TO authenticated;
GRANT EXECUTE ON FUNCTION public.auth_is_owner() TO authenticated;

-- ---------------------------------------------------------------------------
-- Triggers: order_event duration; SLA on status entering production pipeline
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_order_events_set_duration()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  prev_ts TIMESTAMPTZ;
BEGIN
  SELECT created_at INTO prev_ts
  FROM order_events
  WHERE order_id = NEW.order_id
  ORDER BY created_at DESC
  LIMIT 1;

  IF prev_ts IS NOT NULL THEN
    NEW.duration_seconds := GREATEST(0, FLOOR(EXTRACT(EPOCH FROM (NEW.created_at - prev_ts)))::INTEGER);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER order_events_duration
  BEFORE INSERT ON order_events
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_order_events_set_duration();

CREATE OR REPLACE FUNCTION public.trg_orders_sla_target()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  mins INTEGER;
  entered_pipeline BOOLEAN;
BEGIN
  entered_pipeline := FALSE;
  IF TG_OP = 'UPDATE' THEN
    entered_pipeline := OLD.status NOT IN ('queued_for_production', 'in_production')
      AND NEW.status IN ('queued_for_production', 'in_production');
  ELSIF TG_OP = 'INSERT' THEN
    entered_pipeline := NEW.status IN ('queued_for_production', 'in_production');
  END IF;

  IF entered_pipeline AND NEW.sla_target_at IS NULL THEN
    SELECT n.target_work_minutes INTO mins
    FROM product_sewing_norms n
    WHERE n.product_id = NEW.product_id;
    IF mins IS NOT NULL THEN
      NEW.sla_target_at := now() + make_interval(mins => mins);
    END IF;
  END IF;

  IF TG_OP = 'UPDATE'
     AND NEW.status = 'ready'
     AND NEW.sla_target_at IS NOT NULL
     AND NEW.sla_breached_at IS NULL
     AND now() > NEW.sla_target_at
  THEN
    NEW.sla_breached_at := now();
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER orders_sla_target
  BEFORE INSERT OR UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_orders_sla_target();

-- ---------------------------------------------------------------------------
-- RLS: organizations (read for authenticated)
-- ---------------------------------------------------------------------------
CREATE POLICY "org_read_authenticated"
  ON organizations FOR SELECT
  TO authenticated
  USING (true);

-- ---------------------------------------------------------------------------
-- RLS: users — replace open read
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can read other users basic info" ON users;

CREATE POLICY "users_select_scoped"
  ON users FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.auth_is_owner()
    OR (
      organization_id IS NOT NULL
      AND organization_id = public.auth_my_org()
      AND public.auth_my_role() IN (
        'manager'::user_role,
        'franchisee'::user_role,
        'warehouse'::user_role,
        'production'::user_role
      )
    )
    OR EXISTS (
      SELECT 1 FROM orders o
      WHERE (o.client_id = users.id OR o.franchisee_id = users.id)
        AND (
          o.client_id = auth.uid()
          OR o.franchisee_id = auth.uid()
          OR (
            o.production_unit_id IS NOT NULL
            AND o.production_unit_id = (SELECT u.production_unit_id FROM users u WHERE u.id = auth.uid())
          )
        )
    )
    OR EXISTS (
      SELECT 1 FROM orders o
      WHERE o.client_id = users.id
        AND o.organization_id = public.auth_my_org()
        AND public.auth_my_role() IN ('manager'::user_role, 'warehouse'::user_role)
    )
  );

-- ---------------------------------------------------------------------------
-- RLS: orders — replace
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Clients see own orders" ON orders;
DROP POLICY IF EXISTS "Franchisees see their orders" ON orders;
DROP POLICY IF EXISTS "Production sees unit orders" ON orders;

CREATE POLICY "orders_select_scoped"
  ON orders FOR SELECT
  TO authenticated
  USING (
    client_id = auth.uid()
    OR franchisee_id = auth.uid()
    OR public.auth_is_owner()
    OR (
      organization_id IS NOT NULL
      AND organization_id = public.auth_my_org()
      AND public.auth_my_role() IN (
        'manager'::user_role,
        'warehouse'::user_role,
        'franchisee'::user_role
      )
    )
    OR (
      production_unit_id IS NOT NULL
      AND production_unit_id = (SELECT u.production_unit_id FROM users u WHERE u.id = auth.uid())
      AND public.auth_my_role() = 'production'::user_role
    )
  );

DROP POLICY IF EXISTS "Franchisees can update their orders" ON orders;
DROP POLICY IF EXISTS "Production can update unit orders" ON orders;

CREATE POLICY "orders_update_scoped"
  ON orders FOR UPDATE
  TO authenticated
  USING (
    public.auth_is_owner()
    OR franchisee_id = auth.uid()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() = 'manager'::user_role
    )
    OR (
      production_unit_id = (SELECT u.production_unit_id FROM users u WHERE u.id = auth.uid())
      AND public.auth_my_role() = 'production'::user_role
    )
  );

-- ---------------------------------------------------------------------------
-- RLS: order_events
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can read events for their orders" ON order_events;

CREATE POLICY "order_events_select_scoped"
  ON order_events FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_events.order_id
        AND (
          o.client_id = auth.uid()
          OR o.franchisee_id = auth.uid()
          OR public.auth_is_owner()
          OR (
            o.organization_id = public.auth_my_org()
            AND public.auth_my_role() IN (
              'manager'::user_role,
              'warehouse'::user_role,
              'franchisee'::user_role
            )
          )
          OR (
            o.production_unit_id = (SELECT u.production_unit_id FROM users u WHERE u.id = auth.uid())
            AND public.auth_my_role() = 'production'::user_role
          )
        )
    )
  );

-- ---------------------------------------------------------------------------
-- RLS: product_sewing_norms (read all authenticated; write owner/manager via service — no insert from client for MVP)
-- ---------------------------------------------------------------------------
CREATE POLICY "product_norms_read"
  ON product_sewing_norms FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "product_norms_insert"
  ON product_sewing_norms FOR INSERT
  TO authenticated
  WITH CHECK (public.auth_is_owner());

CREATE POLICY "product_norms_update"
  ON product_sewing_norms FOR UPDATE
  TO authenticated
  USING (public.auth_is_owner())
  WITH CHECK (public.auth_is_owner());

CREATE POLICY "product_norms_delete"
  ON product_sewing_norms FOR DELETE
  TO authenticated
  USING (public.auth_is_owner());

-- ---------------------------------------------------------------------------
-- RLS: order_assignments, staff_capacity
-- ---------------------------------------------------------------------------
ALTER TABLE order_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_capacity ENABLE ROW LEVEL SECURITY;

CREATE POLICY "assignments_select"
  ON order_assignments FOR SELECT
  TO authenticated
  USING (
    public.auth_is_owner()
    OR assignee_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_assignments.order_id
        AND (
          o.organization_id = public.auth_my_org()
          AND public.auth_my_role() IN ('manager'::user_role, 'franchisee'::user_role)
        )
    )
  );

CREATE POLICY "assignments_insert"
  ON order_assignments FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_is_owner()
    OR (
      EXISTS (
        SELECT 1 FROM orders o
        WHERE o.id = order_id
          AND o.organization_id = public.auth_my_org()
          AND public.auth_my_role() IN ('manager'::user_role, 'franchisee'::user_role)
      )
    )
  );

CREATE POLICY "assignments_update"
  ON order_assignments FOR UPDATE
  TO authenticated
  USING (
    public.auth_is_owner()
    OR (
      EXISTS (
        SELECT 1 FROM orders o
        WHERE o.id = order_assignments.order_id
          AND o.organization_id = public.auth_my_org()
          AND public.auth_my_role() IN ('manager'::user_role, 'franchisee'::user_role)
      )
    )
  );

CREATE POLICY "staff_capacity_select"
  ON staff_capacity FOR SELECT
  TO authenticated
  USING (
    public.auth_is_owner()
    OR user_id = auth.uid()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() IN ('manager'::user_role, 'franchisee'::user_role)
    )
  );

CREATE POLICY "staff_capacity_write"
  ON staff_capacity FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_is_owner()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() IN ('manager'::user_role, 'franchisee'::user_role)
    )
  );

CREATE POLICY "staff_capacity_update"
  ON staff_capacity FOR UPDATE
  TO authenticated
  USING (
    public.auth_is_owner()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() IN ('manager'::user_role, 'franchisee'::user_role)
    )
  );

-- ---------------------------------------------------------------------------
-- RLS: fabrics, movements, consumption, norms
-- ---------------------------------------------------------------------------
ALTER TABLE fabrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE fabric_stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_fabric_consumption ENABLE ROW LEVEL SECURITY;
ALTER TABLE product_fabric_norms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "fabrics_org_read"
  ON fabrics FOR SELECT
  TO authenticated
  USING (
    public.auth_is_owner()
    OR organization_id = public.auth_my_org()
  );

CREATE POLICY "fabrics_org_write"
  ON fabrics FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_is_owner()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() IN ('manager'::user_role, 'warehouse'::user_role)
    )
  );

CREATE POLICY "fabrics_org_update"
  ON fabrics FOR UPDATE
  TO authenticated
  USING (
    public.auth_is_owner()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() IN ('manager'::user_role, 'warehouse'::user_role)
    )
  )
  WITH CHECK (
    public.auth_is_owner()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() IN ('manager'::user_role, 'warehouse'::user_role)
    )
  );

CREATE POLICY "fabric_movements_select"
  ON fabric_stock_movements FOR SELECT
  TO authenticated
  USING (
    public.auth_is_owner()
    OR organization_id = public.auth_my_org()
  );

CREATE POLICY "fabric_movements_insert"
  ON fabric_stock_movements FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_is_owner()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() IN ('manager'::user_role, 'warehouse'::user_role)
    )
  );

CREATE POLICY "fabric_consumption_select"
  ON order_fabric_consumption FOR SELECT
  TO authenticated
  USING (
    public.auth_is_owner()
    OR EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_fabric_consumption.order_id
        AND o.organization_id = public.auth_my_org()
        AND public.auth_my_role() IN ('manager'::user_role, 'warehouse'::user_role, 'franchisee'::user_role)
    )
  );

CREATE POLICY "fabric_consumption_insert"
  ON order_fabric_consumption FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_is_owner()
    OR (
      EXISTS (
        SELECT 1 FROM orders o
        WHERE o.id = order_id
          AND o.organization_id = public.auth_my_org()
          AND public.auth_my_role() IN ('manager'::user_role, 'warehouse'::user_role)
      )
    )
  );

CREATE POLICY "product_fabric_norms_read"
  ON product_fabric_norms FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "product_fabric_norms_write"
  ON product_fabric_norms FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_is_owner()
    OR (
      EXISTS (
        SELECT 1 FROM fabrics f
        WHERE f.id = fabric_id
          AND f.organization_id = public.auth_my_org()
          AND public.auth_my_role() = 'manager'::user_role
      )
    )
  );

-- ---------------------------------------------------------------------------
-- users updated_at
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_users_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_users_updated_at();

-- Stock levels (aggregate; RLS on fabric_stock_movements applies when using security_invoker)
CREATE OR REPLACE VIEW fabric_stock_levels AS
SELECT
  organization_id,
  fabric_id,
  SUM(delta_meters)::NUMERIC(14, 3) AS balance_meters
FROM fabric_stock_movements
GROUP BY organization_id, fabric_id;

ALTER VIEW fabric_stock_levels SET (security_invoker = true);

GRANT SELECT ON fabric_stock_levels TO authenticated;
