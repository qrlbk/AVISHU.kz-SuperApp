-- Optional org defaults + load-balanced fallback for storefront checkout routing.
-- RPC set_organization_checkout_defaults for manager/owner (SECURITY DEFINER).

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS default_checkout_franchisee_id uuid REFERENCES public.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS default_checkout_production_unit_id text;

CREATE OR REPLACE FUNCTION public.storefront_checkout_routing(p_organization_id uuid)
RETURNS json
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  o RECORD;
  fid text;
  pid text;
BEGIN
  SELECT
    id,
    default_checkout_franchisee_id,
    default_checkout_production_unit_id
  INTO o
  FROM public.organizations
  WHERE id = p_organization_id;

  IF NOT FOUND THEN
    RETURN json_build_object('franchisee_id', NULL, 'production_unit_id', NULL);
  END IF;

  fid := NULL;
  pid := NULL;

  IF o.default_checkout_franchisee_id IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = o.default_checkout_franchisee_id
        AND u.organization_id = p_organization_id
        AND u.role = 'franchisee'::user_role
        AND COALESCE(u.is_active, true) = true
    ) THEN
      fid := o.default_checkout_franchisee_id::text;
    END IF;
  END IF;

  IF o.default_checkout_production_unit_id IS NOT NULL
     AND length(trim(o.default_checkout_production_unit_id)) > 0 THEN
    IF EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.organization_id = p_organization_id
        AND u.role = 'production'::user_role
        AND COALESCE(u.is_active, true) = true
        AND u.production_unit_id = trim(o.default_checkout_production_unit_id)
    ) THEN
      pid := trim(o.default_checkout_production_unit_id);
    END IF;
  END IF;

  IF fid IS NULL THEN
    SELECT u.id::text INTO fid
    FROM public.users u
    WHERE u.role = 'franchisee'::user_role
      AND u.organization_id = p_organization_id
      AND COALESCE(u.is_active, true) = true
    ORDER BY (
      SELECT COUNT(*)::bigint
      FROM public.orders ord
      WHERE ord.franchisee_id = u.id
        AND ord.status NOT IN ('ready'::order_status, 'cancelled'::order_status)
    ) ASC,
    u.created_at ASC
    LIMIT 1;
  END IF;

  IF pid IS NULL THEN
    SELECT t.pu INTO pid
    FROM (
      SELECT u.production_unit_id AS pu,
        (
          SELECT COUNT(*)::bigint
          FROM public.orders ord
          WHERE ord.production_unit_id = u.production_unit_id
            AND ord.organization_id = p_organization_id
            AND ord.status NOT IN ('ready'::order_status, 'cancelled'::order_status)
        ) AS load
      FROM public.users u
      WHERE u.role = 'production'::user_role
        AND u.organization_id = p_organization_id
        AND COALESCE(u.is_active, true) = true
        AND u.production_unit_id IS NOT NULL
      GROUP BY u.production_unit_id, load
    ) t
    ORDER BY t.load ASC, t.pu ASC
    LIMIT 1;
  END IF;

  RETURN json_build_object('franchisee_id', fid, 'production_unit_id', pid);
END;
$$;

REVOKE ALL ON FUNCTION public.storefront_checkout_routing(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.storefront_checkout_routing(uuid) TO anon, authenticated;

-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_organization_checkout_defaults(
  p_franchisee_id uuid DEFAULT NULL,
  p_production_unit_id text DEFAULT NULL
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  myrole user_role;
  oid uuid;
  unit_trim text;
BEGIN
  IF uid IS NULL THEN
    RETURN json_build_object('ok', false, 'error', 'unauthorized');
  END IF;

  SELECT role, organization_id INTO myrole, oid
  FROM public.users
  WHERE id = uid AND COALESCE(is_active, true) = true;

  IF NOT FOUND OR oid IS NULL THEN
    RETURN json_build_object('ok', false, 'error', 'forbidden');
  END IF;

  IF myrole NOT IN ('manager'::user_role, 'owner'::user_role) THEN
    RETURN json_build_object('ok', false, 'error', 'forbidden');
  END IF;

  unit_trim := NULLIF(trim(COALESCE(p_production_unit_id, '')), '');

  IF p_franchisee_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = p_franchisee_id
        AND u.organization_id = oid
        AND u.role = 'franchisee'::user_role
        AND COALESCE(u.is_active, true) = true
    ) THEN
      RETURN json_build_object('ok', false, 'error', 'invalid_franchisee');
    END IF;
  END IF;

  IF unit_trim IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.organization_id = oid
        AND u.role = 'production'::user_role
        AND COALESCE(u.is_active, true) = true
        AND u.production_unit_id = unit_trim
    ) THEN
      RETURN json_build_object('ok', false, 'error', 'invalid_production_unit');
    END IF;
  END IF;

  UPDATE public.organizations
  SET
    default_checkout_franchisee_id = p_franchisee_id,
    default_checkout_production_unit_id = unit_trim
  WHERE id = oid;

  RETURN json_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.set_organization_checkout_defaults(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.set_organization_checkout_defaults(uuid, text) TO authenticated;
