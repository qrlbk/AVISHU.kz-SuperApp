-- Size grid on products (owner), per-size garment stock ledger, storefront + orders alignment

-- ---------------------------------------------------------------------------
-- products: optional size list; NULL = single bucket "OS" in stock movements
-- ---------------------------------------------------------------------------
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS size_codes text[] NULL;

COMMENT ON COLUMN public.products.size_codes IS
  'When set, warehouse and client use these size codes; NULL means one-size (OS) only.';

-- ---------------------------------------------------------------------------
-- orders: chosen size at checkout (NULL for legacy / one-size)
-- ---------------------------------------------------------------------------
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS size_code text NULL;

-- ---------------------------------------------------------------------------
-- Finished goods movements: per-size quantity
-- ---------------------------------------------------------------------------
ALTER TABLE public.product_stock_movements
  ADD COLUMN IF NOT EXISTS size_code text NOT NULL DEFAULT 'OS';

CREATE INDEX IF NOT EXISTS idx_product_stock_movements_org_product_size
  ON public.product_stock_movements (organization_id, product_id, size_code);

-- ---------------------------------------------------------------------------
-- Levels view: one row per org + product + size
-- ---------------------------------------------------------------------------
DROP VIEW IF EXISTS public.product_stock_levels;

CREATE VIEW public.product_stock_levels AS
SELECT
  organization_id,
  product_id,
  size_code,
  SUM(delta_units)::bigint AS balance_units
FROM public.product_stock_movements
GROUP BY organization_id, product_id, size_code;

ALTER VIEW public.product_stock_levels SET (security_invoker = true);
GRANT SELECT ON public.product_stock_levels TO authenticated;

-- ---------------------------------------------------------------------------
-- Storefront listing: total units across all sizes; expose size_codes
-- (DROP first: return type adds column vs migration 006)
-- ---------------------------------------------------------------------------
DROP FUNCTION IF EXISTS public.storefront_product_by_id(uuid, uuid);
DROP FUNCTION IF EXISTS public.storefront_products_for_organization(uuid);

CREATE FUNCTION public.storefront_products_for_organization(p_organization_id uuid)
RETURNS TABLE (
  id uuid,
  title text,
  description text,
  price numeric,
  image_url text,
  availability_type availability_type,
  is_active boolean,
  created_at timestamptz,
  balance_units bigint,
  allow_preorder boolean,
  size_codes text[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    p.title,
    p.description,
    p.price,
    p.image_url,
    p.availability_type,
    p.is_active,
    p.created_at,
    COALESCE((
      SELECT SUM(m.delta_units)::bigint
      FROM product_stock_movements m
      WHERE m.organization_id = p_organization_id
        AND m.product_id = p.id
    ), 0)::bigint AS balance_units,
    l.allow_preorder,
    p.size_codes
  FROM products p
  INNER JOIN organization_product_listings l
    ON l.product_id = p.id
    AND l.organization_id = p_organization_id
    AND l.is_published = true
  WHERE p.is_active = true
    AND (
      (p.availability_type = 'preorder'::availability_type AND l.allow_preorder)
      OR (
        p.availability_type = 'in_stock'::availability_type
        AND COALESCE((
          SELECT SUM(m.delta_units)::bigint
          FROM product_stock_movements m
          WHERE m.organization_id = p_organization_id
            AND m.product_id = p.id
        ), 0) > 0
      )
    );
$$;

CREATE FUNCTION public.storefront_product_by_id(
  p_organization_id uuid,
  p_product_id uuid
)
RETURNS TABLE (
  id uuid,
  title text,
  description text,
  price numeric,
  image_url text,
  availability_type availability_type,
  is_active boolean,
  created_at timestamptz,
  balance_units bigint,
  allow_preorder boolean,
  size_codes text[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT x.*
  FROM public.storefront_products_for_organization(p_organization_id) x
  WHERE x.id = p_product_id;
$$;

-- Per-size balances for product page (definer; anon safe read for published org)
CREATE OR REPLACE FUNCTION public.storefront_product_stock_by_sizes(
  p_organization_id uuid,
  p_product_id uuid
)
RETURNS TABLE (
  size_code text,
  balance_units bigint
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  codes text[];
BEGIN
  SELECT COALESCE(p.size_codes, ARRAY['OS']::text[]) INTO codes
  FROM products p
  WHERE p.id = p_product_id;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF codes IS NULL OR cardinality(codes) = 0 THEN
    codes := ARRAY['OS']::text[];
  END IF;

  RETURN QUERY
  SELECT
    u.sz AS size_code,
    COALESCE((
      SELECT SUM(m.delta_units)::bigint
      FROM product_stock_movements m
      WHERE m.organization_id = p_organization_id
        AND m.product_id = p_product_id
        AND m.size_code = u.sz
    ), 0)::bigint AS balance_units
  FROM unnest(codes) AS u(sz);
END;
$$;

REVOKE ALL ON FUNCTION public.storefront_products_for_organization(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.storefront_product_by_id(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.storefront_product_stock_by_sizes(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.storefront_products_for_organization(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.storefront_product_by_id(uuid, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.storefront_product_stock_by_sizes(uuid, uuid) TO anon, authenticated;
