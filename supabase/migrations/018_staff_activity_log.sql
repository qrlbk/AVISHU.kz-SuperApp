-- Append-only staff activity log: DB triggers + RLS (owner: all orgs; manager: own org / actors).

CREATE TABLE public.staff_activity_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL REFERENCES public.users(id) ON DELETE RESTRICT,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE SET NULL,
  action_key text NOT NULL,
  target_type text,
  target_id uuid,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_staff_activity_log_created ON public.staff_activity_log (created_at DESC);
CREATE INDEX idx_staff_activity_log_org_created ON public.staff_activity_log (organization_id, created_at DESC);
CREATE INDEX idx_staff_activity_log_actor_created ON public.staff_activity_log (actor_id, created_at DESC);

ALTER TABLE public.staff_activity_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY staff_activity_log_select_owner
  ON public.staff_activity_log FOR SELECT
  TO authenticated
  USING (public.auth_is_owner());

CREATE POLICY staff_activity_log_select_manager
  ON public.staff_activity_log FOR SELECT
  TO authenticated
  USING (
    public.auth_my_role() = 'manager'::user_role
    AND (
      organization_id IS NOT DISTINCT FROM public.auth_my_org()
      OR EXISTS (
        SELECT 1 FROM public.users u
        WHERE u.id = staff_activity_log.actor_id
          AND u.organization_id IS NOT DISTINCT FROM public.auth_my_org()
      )
    )
  );

GRANT SELECT ON public.staff_activity_log TO authenticated;

-- ---------------------------------------------------------------------------
-- order pipeline (franchisee / production / manager) — skip client actors
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.staff_activity_after_order_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor_role user_role;
  org_id uuid;
BEGIN
  SELECT role INTO actor_role FROM public.users WHERE id = NEW.actor_id;
  IF actor_role IS NULL OR actor_role = 'client'::user_role THEN
    RETURN NEW;
  END IF;

  SELECT organization_id INTO org_id FROM public.orders WHERE id = NEW.order_id;

  INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
  VALUES (
    NEW.actor_id,
    org_id,
    'order.status_change',
    'order',
    NEW.order_id,
    jsonb_build_object(
      'event_type', NEW.event_type,
      'from_status', NEW.from_status,
      'to_status', NEW.to_status
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_activity_order_events ON public.order_events;
CREATE TRIGGER staff_activity_order_events
  AFTER INSERT ON public.order_events
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_order_event();

-- ---------------------------------------------------------------------------
-- Catalog (owner / any non-client with RLS access)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.staff_activity_after_product_write()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  r user_role;
  org_id uuid;
BEGIN
  IF uid IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  SELECT role, organization_id INTO r, org_id FROM public.users WHERE id = uid;
  IF r IS NULL OR r = 'client'::user_role THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
    VALUES (
      uid,
      org_id,
      'product.create',
      'product',
      NEW.id,
      jsonb_build_object('title', NEW.title, 'is_active', NEW.is_active)
    );
    RETURN NEW;
  END IF;

  INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
  VALUES (
    uid,
    org_id,
    'product.update',
    'product',
    NEW.id,
    jsonb_build_object('title', NEW.title, 'is_active', NEW.is_active)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_activity_products_insert ON public.products;
CREATE TRIGGER staff_activity_products_insert
  AFTER INSERT ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_product_write();

DROP TRIGGER IF EXISTS staff_activity_products_update ON public.products;
CREATE TRIGGER staff_activity_products_update
  AFTER UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_product_write();

-- ---------------------------------------------------------------------------
-- Fabric & garment stock movements (recorded_by = actor)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.staff_activity_after_fabric_stock_movement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r user_role;
BEGIN
  IF NEW.reason IN ('initial_stock', 'initial_seed') THEN
    RETURN NEW;
  END IF;

  SELECT role INTO r FROM public.users WHERE id = NEW.recorded_by;
  IF r IS NULL OR r = 'client'::user_role THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
  VALUES (
    NEW.recorded_by,
    NEW.organization_id,
    'fabric_stock.movement',
    'fabric_stock_movement',
    NEW.id,
    jsonb_build_object(
      'fabric_id', NEW.fabric_id,
      'delta_meters', NEW.delta_meters,
      'reason', NEW.reason,
      'order_id', NEW.order_id
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_activity_fabric_stock ON public.fabric_stock_movements;
CREATE TRIGGER staff_activity_fabric_stock
  AFTER INSERT ON public.fabric_stock_movements
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_fabric_stock_movement();

CREATE OR REPLACE FUNCTION public.staff_activity_after_product_stock_movement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r user_role;
BEGIN
  IF NEW.reason = 'initial_seed' THEN
    RETURN NEW;
  END IF;

  SELECT role INTO r FROM public.users WHERE id = NEW.recorded_by;
  IF r IS NULL OR r = 'client'::user_role THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
  VALUES (
    NEW.recorded_by,
    NEW.organization_id,
    'product_stock.movement',
    'product_stock_movement',
    NEW.id,
    jsonb_build_object(
      'product_id', NEW.product_id,
      'size_code', NEW.size_code,
      'delta_units', NEW.delta_units,
      'reason', NEW.reason,
      'order_id', NEW.order_id
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_activity_product_stock ON public.product_stock_movements;
CREATE TRIGGER staff_activity_product_stock
  AFTER INSERT ON public.product_stock_movements
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_product_stock_movement();

-- ---------------------------------------------------------------------------
-- Assortment / listings
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.staff_activity_after_org_listing()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  r user_role;
BEGIN
  IF uid IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  SELECT role INTO r FROM public.users WHERE id = uid;
  IF r IS NULL OR r = 'client'::user_role THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
    VALUES (
      uid,
      NEW.organization_id,
      'org_listing.create',
      'organization_product_listing',
      NULL,
      jsonb_build_object(
        'organization_id', NEW.organization_id,
        'product_id', NEW.product_id,
        'is_published', NEW.is_published,
        'allow_preorder', NEW.allow_preorder
      )
    );
    RETURN NEW;
  END IF;

  INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
  VALUES (
    uid,
    NEW.organization_id,
    'org_listing.update',
    'organization_product_listing',
    NULL,
    jsonb_build_object(
      'organization_id', NEW.organization_id,
      'product_id', NEW.product_id,
      'is_published', NEW.is_published,
      'allow_preorder', NEW.allow_preorder
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_activity_org_listing_insert ON public.organization_product_listings;
CREATE TRIGGER staff_activity_org_listing_insert
  AFTER INSERT ON public.organization_product_listings
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_org_listing();

DROP TRIGGER IF EXISTS staff_activity_org_listing_update ON public.organization_product_listings;
CREATE TRIGGER staff_activity_org_listing_update
  AFTER UPDATE ON public.organization_product_listings
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_org_listing();

-- ---------------------------------------------------------------------------
-- Sewing & fabric norms
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.staff_activity_after_sewing_norm()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  r user_role;
  org_id uuid;
  pid uuid;
BEGIN
  IF uid IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  SELECT role, organization_id INTO r, org_id FROM public.users WHERE id = uid;
  IF r IS NULL OR r = 'client'::user_role THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF TG_OP = 'DELETE' THEN
    pid := OLD.product_id;
    INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
    VALUES (uid, org_id, 'sewing_norm.delete', 'product_sewing_norm', OLD.id, jsonb_build_object('product_id', pid));
    RETURN OLD;
  END IF;

  pid := NEW.product_id;
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
    VALUES (
      uid,
      org_id,
      'sewing_norm.create',
      'product_sewing_norm',
      NEW.id,
      jsonb_build_object('product_id', pid, 'target_work_minutes', NEW.target_work_minutes)
    );
    RETURN NEW;
  END IF;

  INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
  VALUES (
    uid,
    org_id,
    'sewing_norm.update',
    'product_sewing_norm',
    NEW.id,
    jsonb_build_object('product_id', pid, 'target_work_minutes', NEW.target_work_minutes)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_activity_sewing_norm_insert ON public.product_sewing_norms;
CREATE TRIGGER staff_activity_sewing_norm_insert
  AFTER INSERT ON public.product_sewing_norms
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_sewing_norm();

DROP TRIGGER IF EXISTS staff_activity_sewing_norm_update ON public.product_sewing_norms;
CREATE TRIGGER staff_activity_sewing_norm_update
  AFTER UPDATE ON public.product_sewing_norms
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_sewing_norm();

DROP TRIGGER IF EXISTS staff_activity_sewing_norm_delete ON public.product_sewing_norms;
CREATE TRIGGER staff_activity_sewing_norm_delete
  AFTER DELETE ON public.product_sewing_norms
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_sewing_norm();

CREATE OR REPLACE FUNCTION public.staff_activity_after_fabric_norm()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  r user_role;
  org_id uuid;
BEGIN
  IF uid IS NULL THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  SELECT role, organization_id INTO r, org_id FROM public.users WHERE id = uid;
  IF r IS NULL OR r = 'client'::user_role THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  IF TG_OP = 'DELETE' THEN
    INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
    VALUES (
      uid,
      org_id,
      'fabric_norm.delete',
      'product_fabric_norm',
      OLD.id,
      jsonb_build_object('product_id', OLD.product_id, 'fabric_id', OLD.fabric_id)
    );
    RETURN OLD;
  END IF;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
    VALUES (
      uid,
      org_id,
      'fabric_norm.create',
      'product_fabric_norm',
      NEW.id,
      jsonb_build_object('product_id', NEW.product_id, 'fabric_id', NEW.fabric_id, 'planned_meters', NEW.planned_meters)
    );
    RETURN NEW;
  END IF;

  INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
  VALUES (
    uid,
    org_id,
    'fabric_norm.update',
    'product_fabric_norm',
    NEW.id,
    jsonb_build_object('product_id', NEW.product_id, 'fabric_id', NEW.fabric_id, 'planned_meters', NEW.planned_meters)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_activity_fabric_norm_insert ON public.product_fabric_norms;
CREATE TRIGGER staff_activity_fabric_norm_insert
  AFTER INSERT ON public.product_fabric_norms
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_fabric_norm();

DROP TRIGGER IF EXISTS staff_activity_fabric_norm_update ON public.product_fabric_norms;
CREATE TRIGGER staff_activity_fabric_norm_update
  AFTER UPDATE ON public.product_fabric_norms
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_fabric_norm();

DROP TRIGGER IF EXISTS staff_activity_fabric_norm_delete ON public.product_fabric_norms;
CREATE TRIGGER staff_activity_fabric_norm_delete
  AFTER DELETE ON public.product_fabric_norms
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_fabric_norm();

-- ---------------------------------------------------------------------------
-- Staff deactivated (manager/owner RPC)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.staff_activity_after_user_deactivate()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  r user_role;
BEGIN
  IF uid IS NULL THEN
    RETURN NEW;
  END IF;
  IF COALESCE(OLD.is_active, true) IS NOT TRUE OR NEW.is_active IS TRUE THEN
    RETURN NEW;
  END IF;

  SELECT role INTO r FROM public.users WHERE id = uid;
  IF r IS NULL OR r NOT IN ('manager'::user_role, 'owner'::user_role) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
  VALUES (
    uid,
    NEW.organization_id,
    'staff.deactivated',
    'user',
    NEW.id,
    jsonb_build_object('target_email', NEW.email, 'target_role', NEW.role)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_activity_user_deactivate ON public.users;
CREATE TRIGGER staff_activity_user_deactivate
  AFTER UPDATE OF is_active ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_user_deactivate();

-- ---------------------------------------------------------------------------
-- Checkout defaults on organization
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.staff_activity_after_org_checkout()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  r user_role;
BEGIN
  IF uid IS NULL THEN
    RETURN NEW;
  END IF;

  IF OLD.default_checkout_franchisee_id IS NOT DISTINCT FROM NEW.default_checkout_franchisee_id
     AND OLD.default_checkout_production_unit_id IS NOT DISTINCT FROM NEW.default_checkout_production_unit_id THEN
    RETURN NEW;
  END IF;

  SELECT role INTO r FROM public.users WHERE id = uid;
  IF r IS NULL OR r NOT IN ('manager'::user_role, 'owner'::user_role) THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
  VALUES (
    uid,
    NEW.id,
    'org.checkout_defaults',
    'organization',
    NEW.id,
    jsonb_build_object(
      'default_checkout_franchisee_id', NEW.default_checkout_franchisee_id,
      'default_checkout_production_unit_id', NEW.default_checkout_production_unit_id
    )
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_activity_org_checkout ON public.organizations;
CREATE TRIGGER staff_activity_org_checkout
  AFTER UPDATE OF default_checkout_franchisee_id, default_checkout_production_unit_id ON public.organizations
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_org_checkout();

-- ---------------------------------------------------------------------------
-- Production assignment to order
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.staff_activity_after_order_assignment()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  r user_role;
  org_id uuid;
BEGIN
  IF uid IS NULL OR TG_OP <> 'INSERT' THEN
    RETURN NEW;
  END IF;

  SELECT role INTO r FROM public.users WHERE id = uid;
  IF r IS NULL OR r = 'client'::user_role THEN
    RETURN NEW;
  END IF;

  SELECT organization_id INTO org_id FROM public.orders WHERE id = NEW.order_id;

  INSERT INTO public.staff_activity_log (actor_id, organization_id, action_key, target_type, target_id, payload)
  VALUES (
    uid,
    org_id,
    'order.assignment',
    'order_assignment',
    NEW.id,
    jsonb_build_object('order_id', NEW.order_id, 'assignee_id', NEW.assignee_id, 'role', NEW.role)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS staff_activity_order_assignment ON public.order_assignments;
CREATE TRIGGER staff_activity_order_assignment
  AFTER INSERT ON public.order_assignments
  FOR EACH ROW
  EXECUTE FUNCTION public.staff_activity_after_order_assignment();
