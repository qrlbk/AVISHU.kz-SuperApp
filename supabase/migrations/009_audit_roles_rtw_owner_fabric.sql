-- RTW: reserve garment unit at order creation (in_stock + org + product RTW)
-- Owner: read-only on order status (remove owner from orders UPDATE)
-- Manager/owner: optional revert of planned fabric consumption (RPC)

-- ---------------------------------------------------------------------------
-- Garment stock: advisory lock + balance check (BEFORE INSERT), then deduct (AFTER INSERT)
-- Business rule: deduct 1 unit at order INSERT when order_type = in_stock,
-- product.availability_type = in_stock, organization_id set. Uses orders.size_code (OS if null).
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.orders_garment_stock_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sz text;
  avail availability_type;
  bal bigint;
BEGIN
  IF NEW.order_type IS DISTINCT FROM 'in_stock'::order_type THEN
    RETURN NEW;
  END IF;

  SELECT p.availability_type INTO avail FROM products p WHERE p.id = NEW.product_id;
  IF avail IS NULL OR avail <> 'in_stock'::availability_type THEN
    RETURN NEW;
  END IF;

  IF NEW.organization_id IS NULL THEN
    RAISE EXCEPTION 'in_stock_order_requires_organization_id';
  END IF;

  sz := COALESCE(NULLIF(trim(NEW.size_code), ''), 'OS');

  PERFORM pg_advisory_xact_lock(
    hashtext(NEW.organization_id::text),
    hashtext(NEW.product_id::text || chr(0) || sz)
  );

  SELECT COALESCE(SUM(m.delta_units), 0)::bigint INTO bal
  FROM product_stock_movements m
  WHERE m.organization_id = NEW.organization_id
    AND m.product_id = NEW.product_id
    AND m.size_code = sz;

  IF bal < 1 THEN
    RAISE EXCEPTION 'insufficient_garment_stock';
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.orders_garment_stock_after_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sz text;
  avail availability_type;
BEGIN
  IF NEW.order_type IS DISTINCT FROM 'in_stock'::order_type THEN
    RETURN NEW;
  END IF;

  SELECT p.availability_type INTO avail FROM products p WHERE p.id = NEW.product_id;
  IF avail IS NULL OR avail <> 'in_stock'::availability_type THEN
    RETURN NEW;
  END IF;

  IF NEW.organization_id IS NULL THEN
    RETURN NEW;
  END IF;

  sz := COALESCE(NULLIF(trim(NEW.size_code), ''), 'OS');

  INSERT INTO product_stock_movements (
    organization_id, product_id, size_code, delta_units, reason, order_id, recorded_by
  ) VALUES (
    NEW.organization_id,
    NEW.product_id,
    sz,
    -1,
    'order_sale',
    NEW.id,
    NEW.client_id
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_garment_stock_before_insert ON orders;
CREATE TRIGGER orders_garment_stock_before_insert
  BEFORE INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION public.orders_garment_stock_before_insert();

DROP TRIGGER IF EXISTS orders_garment_stock_after_insert ON orders;
CREATE TRIGGER orders_garment_stock_after_insert
  AFTER INSERT ON orders
  FOR EACH ROW
  EXECUTE FUNCTION public.orders_garment_stock_after_insert();

-- ---------------------------------------------------------------------------
-- Owner: cannot UPDATE orders (align RLS with app FSM — owner is read-only)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "orders_update_scoped" ON orders;

CREATE POLICY "orders_update_scoped"
  ON orders FOR UPDATE
  TO authenticated
  USING (
    franchisee_id = auth.uid()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() = 'manager'::user_role
    )
    OR (
      production_unit_id = public.auth_my_production_unit()
      AND public.auth_my_role() = 'production'::user_role
    )
  );

-- ---------------------------------------------------------------------------
-- Revert planned fabric only (order_planned_norm movements + consumption rows)
-- Does not undo production_variance; call before re-entering production if needed.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.revert_planned_fabric_consumption(p_order_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  o RECORD;
  m RECORD;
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

  IF o.fabric_planned_applied_at IS NULL THEN
    RETURN json_build_object('ok', true, 'message', 'nothing_to_revert');
  END IF;

  IF public.auth_my_role() = 'manager'::user_role THEN
    IF o.organization_id IS DISTINCT FROM public.auth_my_org() THEN
      RETURN json_build_object('ok', false, 'error', 'organization_mismatch');
    END IF;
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
      uid
    );
  END LOOP;

  DELETE FROM order_fabric_consumption WHERE order_id = p_order_id;

  UPDATE orders
  SET fabric_planned_applied_at = NULL
  WHERE id = p_order_id;

  RETURN json_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.revert_planned_fabric_consumption(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.revert_planned_fabric_consumption(uuid) TO authenticated;
