-- Cancelled status, auto RTW restock + planned fabric revert on cancel, checkout routing RPC, internal fabric revert

-- ---------------------------------------------------------------------------
-- Enum: cancelled
-- ---------------------------------------------------------------------------
ALTER TYPE order_status ADD VALUE IF NOT EXISTS 'cancelled';

-- ---------------------------------------------------------------------------
-- Shared fabric revert (no auth — callers must enforce permissions)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.revert_planned_fabric_order_internal(p_order_id uuid, p_actor uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  o RECORD;
  m RECORD;
BEGIN
  SELECT * INTO o FROM orders WHERE id = p_order_id;
  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'error', 'order_not_found');
  END IF;

  IF o.fabric_planned_applied_at IS NULL THEN
    RETURN json_build_object('ok', true, 'message', 'nothing_to_revert');
  END IF;

  FOR m IN
    SELECT fabric_id, delta_meters, organization_id
    FROM fabric_stock_movements
    WHERE order_id = p_order_id
      AND reason = 'order_planned_norm'
  LOOP
    INSERT INTO fabric_stock_movements (
      organization_id, fabric_id, delta_meters, reason, order_id, recorded_by
    ) VALUES (
      m.organization_id,
      m.fabric_id,
      -m.delta_meters,
      'fabric_planned_revert',
      p_order_id,
      p_actor
    );
  END LOOP;

  DELETE FROM order_fabric_consumption WHERE order_id = p_order_id;

  UPDATE orders
  SET fabric_planned_applied_at = NULL
  WHERE id = p_order_id;

  RETURN json_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.revert_planned_fabric_order_internal(uuid, uuid) FROM PUBLIC;

-- RPC: delegate to internal after permission checks
CREATE OR REPLACE FUNCTION public.revert_planned_fabric_consumption(p_order_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  o RECORD;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM users u
    WHERE u.id = uid
      AND (u.role = 'manager'::user_role OR u.role = 'owner'::user_role)
  ) THEN
    RETURN json_build_object('ok', false, 'error', 'forbidden');
  END IF;

  SELECT * INTO o FROM orders WHERE id = p_order_id;
  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'error', 'order_not_found');
  END IF;

  IF o.organization_id IS NULL THEN
    RETURN json_build_object('ok', false, 'error', 'no_organization');
  END IF;

  IF public.auth_my_role() = 'manager'::user_role THEN
    IF o.organization_id IS DISTINCT FROM public.auth_my_org() THEN
      RETURN json_build_object('ok', false, 'error', 'organization_mismatch');
    END IF;
  END IF;

  RETURN public.revert_planned_fabric_order_internal(p_order_id, uid);
END;
$$;

-- ---------------------------------------------------------------------------
-- After cancel: restore RTW units + revert planned fabric (idempotent)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.orders_apply_cancellation_effects()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  actor uuid;
  avail availability_type;
  sz text;
  sale_sum bigint;
  _fabric_revert json;
BEGIN
  IF NEW.status IS DISTINCT FROM 'cancelled'::order_status OR OLD.status = 'cancelled'::order_status THEN
    RETURN NEW;
  END IF;

  actor := COALESCE(uid, NEW.franchisee_id, NEW.client_id);

  -- Planned fabric (if any)
  IF NEW.fabric_planned_applied_at IS NOT NULL THEN
    SELECT public.revert_planned_fabric_order_internal(NEW.id, actor) INTO _fabric_revert;
  END IF;

  -- RTW: reverse order_sale ledger rows for this order
  IF NEW.order_type = 'in_stock'::order_type AND NEW.organization_id IS NOT NULL THEN
    SELECT p.availability_type INTO avail FROM products p WHERE p.id = NEW.product_id;
    IF avail = 'in_stock'::availability_type THEN
      IF NOT EXISTS (
        SELECT 1 FROM product_stock_movements m
        WHERE m.order_id = NEW.id AND m.reason = 'order_cancel_rtw'
      ) THEN
        SELECT COALESCE(SUM(m.delta_units), 0)::bigint INTO sale_sum
        FROM product_stock_movements m
        WHERE m.order_id = NEW.id AND m.reason = 'order_sale';

        IF sale_sum < 0 THEN
          sz := COALESCE(NULLIF(trim(NEW.size_code), ''), 'OS');
          INSERT INTO product_stock_movements (
            organization_id, product_id, size_code, delta_units, reason, order_id, recorded_by
          ) VALUES (
            NEW.organization_id,
            NEW.product_id,
            sz,
            -sale_sum,
            'order_cancel_rtw',
            NEW.id,
            actor
          );
        END IF;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_apply_cancellation_effects ON orders;
CREATE TRIGGER orders_apply_cancellation_effects
  AFTER UPDATE OF status ON orders
  FOR EACH ROW
  EXECUTE FUNCTION public.orders_apply_cancellation_effects();

-- ---------------------------------------------------------------------------
-- Storefront: resolve franchisee + production unit for checkout (demo / multi-branch)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.storefront_checkout_routing(p_organization_id uuid)
RETURNS json
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT json_build_object(
    'franchisee_id',
    (
      SELECT u.id::text
      FROM users u
      WHERE u.role = 'franchisee'::user_role
        AND u.organization_id = p_organization_id
      ORDER BY u.created_at
      LIMIT 1
    ),
    'production_unit_id',
    (
      SELECT u.production_unit_id
      FROM users u
      WHERE u.role = 'production'::user_role
        AND u.organization_id = p_organization_id
        AND u.production_unit_id IS NOT NULL
      ORDER BY u.created_at
      LIMIT 1
    )
  );
$$;

REVOKE ALL ON FUNCTION public.storefront_checkout_routing(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.storefront_checkout_routing(uuid) TO anon, authenticated;
