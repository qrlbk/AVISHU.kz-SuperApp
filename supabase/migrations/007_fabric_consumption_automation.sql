-- Planned fabric deduction on order -> in_production; production variance RPC;
-- warehouse: only positive fabric movements; norms: manager + owner only.

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS fabric_planned_applied_at TIMESTAMPTZ;

CREATE UNIQUE INDEX IF NOT EXISTS order_fabric_consumption_order_fabric_uidx
  ON order_fabric_consumption (order_id, fabric_id);

-- ---------------------------------------------------------------------------
-- Apply norms once per order (idempotent via orders.fabric_planned_applied_at)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.apply_planned_fabric_consumption_for_order(
  p_order_id uuid,
  p_actor_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  o RECORD;
  n RECORD;
BEGIN
  SELECT * INTO o FROM orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF o.fabric_planned_applied_at IS NOT NULL THEN
    RETURN;
  END IF;

  IF o.organization_id IS NULL THEN
    UPDATE orders SET fabric_planned_applied_at = now() WHERE id = p_order_id;
    RETURN;
  END IF;

  FOR n IN
    SELECT pfn.fabric_id, pfn.planned_meters
    FROM product_fabric_norms pfn
    WHERE pfn.product_id = o.product_id
  LOOP
    INSERT INTO order_fabric_consumption (
      order_id, fabric_id, planned_meters, actual_meters, variance_reason, recorded_by
    ) VALUES (
      p_order_id, n.fabric_id, n.planned_meters, n.planned_meters, NULL, p_actor_id
    );

    INSERT INTO fabric_stock_movements (
      organization_id, fabric_id, delta_meters, reason, order_id, recorded_by
    ) VALUES (
      o.organization_id, n.fabric_id, -n.planned_meters, 'order_planned_norm', p_order_id, p_actor_id
    );
  END LOOP;

  UPDATE orders SET fabric_planned_applied_at = now() WHERE id = p_order_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_order_events_apply_planned_fabric()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.to_status = 'in_production'::order_status THEN
    PERFORM public.apply_planned_fabric_consumption_for_order(NEW.order_id, NEW.actor_id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS order_events_apply_planned_fabric ON order_events;
CREATE TRIGGER order_events_apply_planned_fabric
  AFTER INSERT ON order_events
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_order_events_apply_planned_fabric();

-- ---------------------------------------------------------------------------
-- Production: report extra meters vs norm (stock decreases automatically)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.production_report_fabric_variance(
  p_order_id uuid,
  p_fabric_id uuid,
  p_extra_meters numeric,
  p_reason text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  o RECORD;
  updated_count integer;
BEGIN
  IF p_extra_meters IS NULL OR p_extra_meters <= 0 THEN
    RETURN json_build_object('ok', false, 'error', 'extra_meters_must_be_positive');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = uid AND role = 'production'::user_role) THEN
    RETURN json_build_object('ok', false, 'error', 'forbidden');
  END IF;

  SELECT * INTO o FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'error', 'order_not_found');
  END IF;

  IF o.status NOT IN ('in_production'::order_status, 'ready'::order_status) THEN
    RETURN json_build_object('ok', false, 'error', 'invalid_order_status');
  END IF;

  IF o.organization_id IS DISTINCT FROM (SELECT u.organization_id FROM public.users u WHERE u.id = uid) THEN
    RETURN json_build_object('ok', false, 'error', 'organization_mismatch');
  END IF;

  UPDATE public.order_fabric_consumption c
  SET
    actual_meters = c.actual_meters + p_extra_meters,
    variance_reason = CASE
      WHEN c.variance_reason IS NULL OR c.variance_reason = '' THEN COALESCE(p_reason, '')
      ELSE c.variance_reason || '; ' || COALESCE(p_reason, '')
    END
  WHERE c.order_id = p_order_id AND c.fabric_id = p_fabric_id;

  GET DIAGNOSTICS updated_count = ROW_COUNT;
  IF updated_count = 0 THEN
    RETURN json_build_object('ok', false, 'error', 'consumption_not_found');
  END IF;

  INSERT INTO public.fabric_stock_movements (
    organization_id, fabric_id, delta_meters, reason, order_id, recorded_by
  ) VALUES (
    o.organization_id, p_fabric_id, -p_extra_meters, 'production_variance', p_order_id, uid
  );

  RETURN json_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.apply_planned_fabric_consumption_for_order(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.production_report_fabric_variance(uuid, uuid, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.apply_planned_fabric_consumption_for_order(uuid, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.production_report_fabric_variance(uuid, uuid, numeric, text) TO authenticated;

-- ---------------------------------------------------------------------------
-- fabric_stock_movements: warehouse only receipts (delta > 0); manager any; owner any
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "fabric_movements_insert" ON fabric_stock_movements;

CREATE POLICY "fabric_movements_insert_owner"
  ON fabric_stock_movements FOR INSERT
  TO authenticated
  WITH CHECK (public.auth_is_owner());

CREATE POLICY "fabric_movements_insert_warehouse_receipt"
  ON fabric_stock_movements FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_my_role() = 'warehouse'::user_role
    AND organization_id = public.auth_my_org()
    AND delta_meters > 0
  );

CREATE POLICY "fabric_movements_insert_manager"
  ON fabric_stock_movements FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_my_role() = 'manager'::user_role
    AND organization_id = public.auth_my_org()
    AND delta_meters <> 0
  );

-- ---------------------------------------------------------------------------
-- product_fabric_norms: remove warehouse from writes (manager + owner only)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "product_fabric_norms_insert" ON product_fabric_norms;
DROP POLICY IF EXISTS "product_fabric_norms_update" ON product_fabric_norms;
DROP POLICY IF EXISTS "product_fabric_norms_delete" ON product_fabric_norms;

CREATE POLICY "product_fabric_norms_insert"
  ON product_fabric_norms FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_is_owner()
    OR (
      public.auth_my_role() = 'manager'::user_role
      AND EXISTS (
        SELECT 1 FROM fabrics f
        WHERE f.id = fabric_id
          AND f.organization_id = public.auth_my_org()
      )
    )
  );

CREATE POLICY "product_fabric_norms_update"
  ON product_fabric_norms FOR UPDATE
  TO authenticated
  USING (
    public.auth_is_owner()
    OR (
      public.auth_my_role() = 'manager'::user_role
      AND EXISTS (
        SELECT 1 FROM fabrics f
        WHERE f.id = fabric_id
          AND f.organization_id = public.auth_my_org()
      )
    )
  )
  WITH CHECK (
    public.auth_is_owner()
    OR (
      public.auth_my_role() = 'manager'::user_role
      AND EXISTS (
        SELECT 1 FROM fabrics f
        WHERE f.id = fabric_id
          AND f.organization_id = public.auth_my_org()
      )
    )
  );

CREATE POLICY "product_fabric_norms_delete"
  ON product_fabric_norms FOR DELETE
  TO authenticated
  USING (
    public.auth_is_owner()
    OR (
      public.auth_my_role() = 'manager'::user_role
      AND EXISTS (
        SELECT 1 FROM fabrics f
        WHERE f.id = fabric_id
          AND f.organization_id = public.auth_my_org()
      )
    )
  );
