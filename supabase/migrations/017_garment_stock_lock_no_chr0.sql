-- PostgreSQL rejects chr(0) in text (SQLSTATE 54000). Use ASCII RS as delimiter for advisory lock key.

CREATE OR REPLACE FUNCTION public.orders_garment_stock_before_insert()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  sz text;
  avail availability_type;
  bal bigint;
BEGIN
  IF NEW.order_type IS DISTINCT FROM 'in_stock'::order_type THEN
    RETURN NEW;
  END IF;

  SELECT p.availability_type INTO avail FROM products p WHERE p.id = NEW.product_id;
  IF avail IS NULL OR avail <> 'in_stock'::availability_type THEN
    RETURN NEW;
  END IF;

  IF NEW.organization_id IS NULL THEN
    RAISE EXCEPTION 'in_stock_order_requires_organization_id';
  END IF;

  sz := COALESCE(NULLIF(trim(NEW.size_code), ''), 'OS');

  PERFORM pg_advisory_xact_lock(
    hashtext(NEW.organization_id::text),
    hashtext(NEW.product_id::text || E'\x1E' || sz)
  );

  SELECT COALESCE(SUM(m.delta_units), 0)::bigint INTO bal
  FROM product_stock_movements m
  WHERE m.organization_id = NEW.organization_id
    AND m.product_id = NEW.product_id
    AND m.size_code = sz;

  IF bal < 1 THEN
    RAISE EXCEPTION 'insufficient_garment_stock';
  END IF;

  RETURN NEW;
END;
$$;
