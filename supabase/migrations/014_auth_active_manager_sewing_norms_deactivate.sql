-- Inactive users lose role/org helpers; managers may edit sewing norms for listed products; deactivate_staff RPC.

-- ---------------------------------------------------------------------------
-- Auth helpers: require active user (is_active default true from 004)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.auth_my_role()
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.users
  WHERE id = auth.uid() AND COALESCE(is_active, true) = true
$$;

CREATE OR REPLACE FUNCTION public.auth_my_org()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id FROM public.users
  WHERE id = auth.uid() AND COALESCE(is_active, true) = true
$$;

CREATE OR REPLACE FUNCTION public.auth_is_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users
    WHERE id = auth.uid()
      AND role = 'owner'::user_role
      AND COALESCE(is_active, true) = true
  )
$$;

CREATE OR REPLACE FUNCTION public.auth_my_production_unit()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT production_unit_id FROM public.users
  WHERE id = auth.uid() AND COALESCE(is_active, true) = true
$$;

-- ---------------------------------------------------------------------------
-- product_sewing_norms: owner or manager (product listed for manager org)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "product_norms_insert" ON public.product_sewing_norms;
DROP POLICY IF EXISTS "product_norms_update" ON public.product_sewing_norms;
DROP POLICY IF EXISTS "product_norms_delete" ON public.product_sewing_norms;

CREATE POLICY "product_norms_insert"
  ON public.product_sewing_norms FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_is_owner()
    OR (
      public.auth_my_role() = 'manager'::user_role
      AND EXISTS (
        SELECT 1 FROM public.organization_product_listings opl
        WHERE opl.product_id = product_id
          AND opl.organization_id = public.auth_my_org()
      )
    )
  );

CREATE POLICY "product_norms_update"
  ON public.product_sewing_norms FOR UPDATE
  TO authenticated
  USING (
    public.auth_is_owner()
    OR (
      public.auth_my_role() = 'manager'::user_role
      AND EXISTS (
        SELECT 1 FROM public.organization_product_listings opl
        WHERE opl.product_id = product_id
          AND opl.organization_id = public.auth_my_org()
      )
    )
  )
  WITH CHECK (
    public.auth_is_owner()
    OR (
      public.auth_my_role() = 'manager'::user_role
      AND EXISTS (
        SELECT 1 FROM public.organization_product_listings opl
        WHERE opl.product_id = product_id
          AND opl.organization_id = public.auth_my_org()
      )
    )
  );

CREATE POLICY "product_norms_delete"
  ON public.product_sewing_norms FOR DELETE
  TO authenticated
  USING (
    public.auth_is_owner()
    OR (
      public.auth_my_role() = 'manager'::user_role
      AND EXISTS (
        SELECT 1 FROM public.organization_product_listings opl
        WHERE opl.product_id = product_id
          AND opl.organization_id = public.auth_my_org()
      )
    )
  );

-- ---------------------------------------------------------------------------
-- deactivate_staff (manager/owner, same org; never owner role targets)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.deactivate_staff(p_user_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  inv RECORD;
  tgt RECORD;
BEGIN
  IF uid IS NULL THEN
    RETURN json_build_object('ok', false, 'error', 'unauthorized');
  END IF;

  SELECT id, role, organization_id INTO inv FROM public.users WHERE id = uid;
  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'error', 'inviter_not_found');
  END IF;

  IF inv.role NOT IN ('manager'::user_role, 'owner'::user_role) THEN
    RETURN json_build_object('ok', false, 'error', 'forbidden');
  END IF;

  IF COALESCE(inv.is_active, true) IS NOT TRUE THEN
    RETURN json_build_object('ok', false, 'error', 'forbidden');
  END IF;

  IF p_user_id = uid THEN
    RETURN json_build_object('ok', false, 'error', 'cannot_deactivate_self');
  END IF;

  SELECT id, role, organization_id INTO tgt FROM public.users WHERE id = p_user_id;
  IF NOT FOUND THEN
    RETURN json_build_object('ok', false, 'error', 'user_not_found');
  END IF;

  IF tgt.role = 'owner'::user_role THEN
    RETURN json_build_object('ok', false, 'error', 'cannot_deactivate_owner');
  END IF;

  IF tgt.organization_id IS DISTINCT FROM inv.organization_id OR inv.organization_id IS NULL THEN
    RETURN json_build_object('ok', false, 'error', 'organization_mismatch');
  END IF;

  UPDATE public.users
  SET is_active = false, updated_at = now()
  WHERE id = p_user_id;

  RETURN json_build_object('ok', true);
END;
$$;

REVOKE ALL ON FUNCTION public.deactivate_staff(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.deactivate_staff(uuid) TO authenticated;
