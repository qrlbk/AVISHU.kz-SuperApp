-- Append order_events on orders.status change (single source of truth; app updates orders only).

CREATE OR REPLACE FUNCTION public.trg_orders_append_status_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  actor uuid;
BEGIN
  IF OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NEW;
  END IF;

  actor := COALESCE(auth.uid(), NEW.franchisee_id, NEW.client_id);
  IF actor IS NULL THEN
    RAISE EXCEPTION 'orders_status_event_missing_actor';
  END IF;

  INSERT INTO public.order_events (
    order_id,
    event_type,
    from_status,
    to_status,
    actor_id
  ) VALUES (
    NEW.id,
    'status_change',
    OLD.status,
    NEW.status,
    actor
  );

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_append_status_event ON public.orders;
CREATE TRIGGER orders_append_status_event
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_orders_append_status_event();
