-- When an order is cancelled after reaching ready, reverse loyalty points (idempotent).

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
  _loyalty_client uuid;
  _loyalty_delta integer;
  new_points integer;
  tier RECORD;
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

  -- Loyalty: reverse points if order had reached ready (order_ready award exists)
  IF OLD.status = 'ready'::order_status THEN
    IF NOT EXISTS (
      SELECT 1 FROM loyalty_point_events e
      WHERE e.order_id = NEW.id AND e.reason = 'order_cancelled_loyalty_reversal'
    ) THEN
      SELECT e.client_id, e.delta INTO _loyalty_client, _loyalty_delta
      FROM loyalty_point_events e
      WHERE e.order_id = NEW.id AND e.reason = 'order_ready'
      LIMIT 1;

      IF FOUND AND _loyalty_delta IS NOT NULL AND _loyalty_delta > 0 THEN
        UPDATE loyalty_profiles lp
        SET points = GREATEST(0, lp.points - _loyalty_delta)
        WHERE lp.client_id = _loyalty_client
        RETURNING lp.points INTO new_points;

        IF new_points IS NOT NULL THEN
          SELECT * INTO tier FROM loyalty_level_and_progress(new_points);
          UPDATE loyalty_profiles
          SET
            level = tier.level,
            progress_percent = tier.progress_percent
          WHERE client_id = _loyalty_client;

          INSERT INTO loyalty_point_events (client_id, order_id, delta, balance_after, reason)
          VALUES (_loyalty_client, NEW.id, -_loyalty_delta, new_points, 'order_cancelled_loyalty_reversal');
        END IF;
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
