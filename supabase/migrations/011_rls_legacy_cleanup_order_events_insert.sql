-- Remove permissive legacy policies from 001 that OR with scoped policies (data leak).
-- Replace order_events INSERT with scoped check mirroring order_events_select_scoped.

-- ---------------------------------------------------------------------------
-- users: drop legacy broad SELECT
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can read other users basic info" ON public.users;
DROP POLICY IF EXISTS "Users can read own profile" ON public.users;

-- ---------------------------------------------------------------------------
-- order_events: drop legacy SELECT/INSERT
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users can read events for their orders" ON public.order_events;
DROP POLICY IF EXISTS "Users can insert order events" ON public.order_events;

-- ---------------------------------------------------------------------------
-- orders: drop legacy SELECT/UPDATE (superseded by 005 / 009)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Clients see own orders" ON public.orders;
DROP POLICY IF EXISTS "Franchisees see their orders" ON public.orders;
DROP POLICY IF EXISTS "Production sees unit orders" ON public.orders;
DROP POLICY IF EXISTS "Franchisees can update their orders" ON public.orders;
DROP POLICY IF EXISTS "Production can update unit orders" ON public.orders;

-- ---------------------------------------------------------------------------
-- order_events: INSERT only if actor is self and order is visible (same rules as SELECT)
-- ---------------------------------------------------------------------------
CREATE POLICY "order_events_insert_scoped"
  ON public.order_events FOR INSERT
  TO authenticated
  WITH CHECK (
    actor_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id
        AND (
          o.client_id = auth.uid()
          OR o.franchisee_id = auth.uid()
          OR public.auth_is_owner()
          OR (
            o.organization_id IS NOT NULL
            AND o.organization_id = public.auth_my_org()
            AND public.auth_my_role() IN (
              'manager'::user_role,
              'warehouse'::user_role,
              'franchisee'::user_role
            )
          )
          OR (
            o.production_unit_id IS NOT NULL
            AND o.production_unit_id = public.auth_my_production_unit()
            AND public.auth_my_role() = 'production'::user_role
          )
        )
    )
  );
