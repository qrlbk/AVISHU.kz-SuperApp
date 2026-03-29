-- RLS on `users` + any policy that subqueries `users` as the invoker causes
-- "infinite recursion detected in policy for relation users" (42P17).
-- Use SECURITY DEFINER helper instead of inline SELECT FROM users.

CREATE OR REPLACE FUNCTION public.auth_my_production_unit()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$ SELECT production_unit_id FROM public.users WHERE id = auth.uid() $$;

GRANT EXECUTE ON FUNCTION public.auth_my_production_unit() TO authenticated;

DROP POLICY IF EXISTS "users_select_scoped" ON users;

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
            AND o.production_unit_id = public.auth_my_production_unit()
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

DROP POLICY IF EXISTS "orders_select_scoped" ON orders;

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
      AND production_unit_id = public.auth_my_production_unit()
      AND public.auth_my_role() = 'production'::user_role
    )
  );

DROP POLICY IF EXISTS "orders_update_scoped" ON orders;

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
      production_unit_id = public.auth_my_production_unit()
      AND public.auth_my_role() = 'production'::user_role
    )
  );

DROP POLICY IF EXISTS "order_events_select_scoped" ON order_events;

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
            o.production_unit_id = public.auth_my_production_unit()
            AND public.auth_my_role() = 'production'::user_role
          )
        )
    )
  );
