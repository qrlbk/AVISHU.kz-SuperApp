-- Hybrid catalog: org listings, finished-goods stock ledger, owner product CRUD,
-- warehouse + manager on product_fabric_norms.

-- ---------------------------------------------------------------------------
-- organization_product_listings (manager publishes SKUs per org; warehouse reads)
-- ---------------------------------------------------------------------------
CREATE TABLE organization_product_listings (
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  is_published BOOLEAN NOT NULL DEFAULT false,
  allow_preorder BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (organization_id, product_id)
);

CREATE INDEX idx_org_product_listings_org ON organization_product_listings (organization_id);
CREATE INDEX idx_org_product_listings_product ON organization_product_listings (product_id);

ALTER TABLE organization_product_listings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "org_listings_select"
  ON organization_product_listings FOR SELECT
  TO authenticated
  USING (
    public.auth_is_owner()
    OR organization_id = public.auth_my_org()
  );

CREATE POLICY "org_listings_manager_write"
  ON organization_product_listings FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_is_owner()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() = 'manager'::user_role
    )
  );

CREATE POLICY "org_listings_manager_update"
  ON organization_product_listings FOR UPDATE
  TO authenticated
  USING (
    public.auth_is_owner()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() = 'manager'::user_role
    )
  )
  WITH CHECK (
    public.auth_is_owner()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() = 'manager'::user_role
    )
  );

CREATE POLICY "org_listings_manager_delete"
  ON organization_product_listings FOR DELETE
  TO authenticated
  USING (
    public.auth_is_owner()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() = 'manager'::user_role
    )
  );

-- ---------------------------------------------------------------------------
-- Finished goods stock (units) — ledger + aggregate view
-- ---------------------------------------------------------------------------
CREATE TABLE product_stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  delta_units INTEGER NOT NULL CHECK (delta_units <> 0),
  reason TEXT NOT NULL DEFAULT 'adjustment',
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  recorded_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_stock_movements_org ON product_stock_movements (organization_id);
CREATE INDEX idx_product_stock_movements_product ON product_stock_movements (product_id);
CREATE INDEX idx_product_stock_movements_created ON product_stock_movements (created_at DESC);

ALTER TABLE product_stock_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "product_stock_movements_select"
  ON product_stock_movements FOR SELECT
  TO authenticated
  USING (
    public.auth_is_owner()
    OR organization_id = public.auth_my_org()
  );

CREATE POLICY "product_stock_movements_insert"
  ON product_stock_movements FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_is_owner()
    OR (
      organization_id = public.auth_my_org()
      AND public.auth_my_role() IN ('manager'::user_role, 'warehouse'::user_role)
    )
  );

CREATE OR REPLACE VIEW product_stock_levels AS
SELECT
  organization_id,
  product_id,
  SUM(delta_units)::bigint AS balance_units
FROM product_stock_movements
GROUP BY organization_id, product_id;

ALTER VIEW product_stock_levels SET (security_invoker = true);
GRANT SELECT ON product_stock_levels TO authenticated;

-- ---------------------------------------------------------------------------
-- products: owner can read inactive + insert/update
-- ---------------------------------------------------------------------------
CREATE POLICY "Owner reads all products"
  ON products FOR SELECT
  TO authenticated
  USING (public.auth_is_owner());

CREATE POLICY "Owner inserts products"
  ON products FOR INSERT
  TO authenticated
  WITH CHECK (public.auth_is_owner());

CREATE POLICY "Owner updates products"
  ON products FOR UPDATE
  TO authenticated
  USING (public.auth_is_owner())
  WITH CHECK (public.auth_is_owner());

-- ---------------------------------------------------------------------------
-- product_fabric_norms: warehouse + manager + owner; UPDATE/DELETE
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "product_fabric_norms_write" ON product_fabric_norms;

CREATE POLICY "product_fabric_norms_insert"
  ON product_fabric_norms FOR INSERT
  TO authenticated
  WITH CHECK (
    public.auth_is_owner()
    OR (
      public.auth_my_role() IN ('manager'::user_role, 'warehouse'::user_role)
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
      public.auth_my_role() IN ('manager'::user_role, 'warehouse'::user_role)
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
      public.auth_my_role() IN ('manager'::user_role, 'warehouse'::user_role)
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
      public.auth_my_role() IN ('manager'::user_role, 'warehouse'::user_role)
      AND EXISTS (
        SELECT 1 FROM fabrics f
        WHERE f.id = fabric_id
          AND f.organization_id = public.auth_my_org()
      )
    )
  );

-- ---------------------------------------------------------------------------
-- Storefront RPCs (clients have no auth_my_org; definer reads listings + stock)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.storefront_products_for_organization(p_organization_id uuid)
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
  allow_preorder boolean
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
    COALESCE(s.balance_units, 0)::bigint AS balance_units,
    l.allow_preorder
  FROM products p
  INNER JOIN organization_product_listings l
    ON l.product_id = p.id
    AND l.organization_id = p_organization_id
    AND l.is_published = true
  LEFT JOIN product_stock_levels s
    ON s.product_id = p.id
    AND s.organization_id = p_organization_id
  WHERE p.is_active = true
    AND (
      (p.availability_type = 'preorder'::availability_type AND l.allow_preorder)
      OR (
        p.availability_type = 'in_stock'::availability_type
        AND COALESCE(s.balance_units, 0) > 0
      )
    );
$$;

CREATE OR REPLACE FUNCTION public.storefront_product_by_id(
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
  allow_preorder boolean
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

REVOKE ALL ON FUNCTION public.storefront_products_for_organization(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.storefront_product_by_id(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.storefront_products_for_organization(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.storefront_product_by_id(uuid, uuid) TO anon, authenticated;
