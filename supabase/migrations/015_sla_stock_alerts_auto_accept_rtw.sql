-- Org low-stock thresholds, stock_alerts + triggers, proactive SLA breach, auto-accept RTW in_stock orders.

-- ---------------------------------------------------------------------------
-- Organization thresholds (defaults for alerts)
-- ---------------------------------------------------------------------------
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS alert_fabric_low_meters numeric NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS alert_product_low_units integer NOT NULL DEFAULT 3;

-- ---------------------------------------------------------------------------
-- Stock alerts (append-only; org staff + owner read)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stock_alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  alert_type text NOT NULL CHECK (alert_type IN ('fabric', 'product')),
  fabric_id uuid REFERENCES public.fabrics(id) ON DELETE SET NULL,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  size_code text,
  balance_after_numeric numeric NOT NULL,
  threshold_numeric numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stock_alerts_org_created
  ON public.stock_alerts (organization_id, created_at DESC);

ALTER TABLE public.stock_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "stock_alerts_select_scoped" ON public.stock_alerts;
CREATE POLICY "stock_alerts_select_scoped"
  ON public.stock_alerts FOR SELECT
  TO authenticated
  USING (
    public.auth_is_owner()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() IN (
        'manager'::user_role,
        'warehouse'::user_role,
        'franchisee'::user_role
      )
    )
  );

-- ---------------------------------------------------------------------------
-- Low fabric stock: fire when balance crosses at or below threshold downward
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_fabric_movement_maybe_alert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  bal numeric;
  prev_bal numeric;
  thr numeric;
BEGIN
  SELECT o.alert_fabric_low_meters INTO thr
  FROM public.organizations o
  WHERE o.id = NEW.organization_id;

  IF thr IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(SUM(m.delta_meters), 0) INTO bal
  FROM public.fabric_stock_movements m
  WHERE m.organization_id = NEW.organization_id
    AND m.fabric_id = NEW.fabric_id;

  prev_bal := bal - NEW.delta_meters;

  IF bal <= thr AND prev_bal > thr THEN
    INSERT INTO public.stock_alerts (
      organization_id, alert_type, fabric_id, product_id, size_code,
      balance_after_numeric, threshold_numeric
    ) VALUES (
      NEW.organization_id, 'fabric', NEW.fabric_id, NULL, NULL, bal, thr
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS fabric_movement_low_stock ON public.fabric_stock_movements;
CREATE TRIGGER fabric_movement_low_stock
  AFTER INSERT ON public.fabric_stock_movements
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fabric_movement_maybe_alert();

-- ---------------------------------------------------------------------------
-- Low product (garment) stock by size
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_product_movement_maybe_alert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  bal numeric;
  prev_bal numeric;
  thr numeric;
BEGIN
  SELECT o.alert_product_low_units::numeric INTO thr
  FROM public.organizations o
  WHERE o.id = NEW.organization_id;

  IF thr IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT COALESCE(SUM(m.delta_units), 0) INTO bal
  FROM public.product_stock_movements m
  WHERE m.organization_id = NEW.organization_id
    AND m.product_id = NEW.product_id
    AND m.size_code = NEW.size_code;

  prev_bal := bal - NEW.delta_units;

  IF bal <= thr AND prev_bal > thr THEN
    INSERT INTO public.stock_alerts (
      organization_id, alert_type, fabric_id, product_id, size_code,
      balance_after_numeric, threshold_numeric
    ) VALUES (
      NEW.organization_id, 'product', NULL, NEW.product_id, NEW.size_code, bal, thr
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS product_movement_low_stock ON public.product_stock_movements;
CREATE TRIGGER product_movement_low_stock
  AFTER INSERT ON public.product_stock_movements
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_product_movement_maybe_alert();

-- ---------------------------------------------------------------------------
-- SLA: mark breach while still in pipeline (proactive)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.mark_sla_breaches()
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  WITH updated AS (
    UPDATE public.orders o
    SET sla_breached_at = now()
    WHERE o.status IN (
        'queued_for_production'::order_status,
        'in_production'::order_status
      )
      AND o.sla_target_at IS NOT NULL
      AND o.sla_target_at < now()
      AND o.sla_breached_at IS NULL
    RETURNING o.id
  )
  SELECT count(*)::integer FROM updated;
$$;

REVOKE ALL ON FUNCTION public.mark_sla_breaches() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_sla_breaches() TO authenticated, service_role;

-- Schedule if pg_cron is available (Supabase: enable extension in Dashboard if needed)
DO $cron$
DECLARE
  jid bigint;
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    BEGIN
      FOR jid IN SELECT jobid FROM cron.job WHERE jobname = 'mark_sla_breaches'
      LOOP
        PERFORM cron.unschedule(jid);
      END LOOP;
    EXCEPTION
      WHEN undefined_table THEN NULL;
      WHEN OTHERS THEN NULL;
    END;
    BEGIN
      PERFORM cron.schedule(
        'mark_sla_breaches',
        '*/15 * * * *',
        'SELECT public.mark_sla_breaches()'
      );
    EXCEPTION
      WHEN OTHERS THEN NULL;
    END;
  END IF;
END;
$cron$;

-- ---------------------------------------------------------------------------
-- Auto-accept: RTW in_stock orders (runs after garment stock AFTER INSERT — name zzz)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_orders_auto_accept_in_stock()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  avail availability_type;
BEGIN
  IF NEW.order_type IS DISTINCT FROM 'in_stock'::order_type THEN
    RETURN NEW;
  END IF;
  IF NEW.organization_id IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT p.availability_type INTO avail FROM public.products p WHERE p.id = NEW.product_id;
  IF avail IS NULL OR avail <> 'in_stock'::availability_type THEN
    RETURN NEW;
  END IF;

  IF NEW.status = 'created'::order_status THEN
    UPDATE public.orders
    SET status = 'accepted'::order_status
    WHERE id = NEW.id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_zzz_auto_accept_in_stock ON public.orders;
CREATE TRIGGER orders_zzz_auto_accept_in_stock
  AFTER INSERT ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_orders_auto_accept_in_stock();
