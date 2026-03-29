-- Loyalty ledger, auto-profile, and points on order ready.
-- Tier thresholds (by total points): Bronze 0–99, Silver 100–299, Gold 300–599, Platinum 600+.
-- Points per order: GREATEST(1, FLOOR(total_amount / 10000)) — 1 pt per 10 000 KZT, minimum 1.

-- ---------------------------------------------------------------------------
-- Ledger
-- ---------------------------------------------------------------------------
CREATE TABLE loyalty_point_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_loyalty_point_events_client_created
  ON loyalty_point_events (client_id, created_at DESC);

CREATE UNIQUE INDEX loyalty_point_events_one_award_per_order
  ON loyalty_point_events (order_id)
  WHERE order_id IS NOT NULL AND reason = 'order_ready';

ALTER TABLE loyalty_point_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Clients read own loyalty events"
  ON loyalty_point_events FOR SELECT
  USING (auth.uid() = client_id);

-- ---------------------------------------------------------------------------
-- Level / progress (must match app tier names: Bronze, Silver, Gold, Platinum)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION loyalty_level_and_progress(p_points INTEGER)
RETURNS TABLE (level TEXT, progress_percent INTEGER)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  pct INTEGER;
BEGIN
  IF p_points >= 600 THEN
    level := 'Platinum';
    progress_percent := 100;
    RETURN NEXT;
    RETURN;
  END IF;

  IF p_points >= 300 THEN
    level := 'Gold';
    pct := LEAST(100, GREATEST(0, ((p_points - 300)::NUMERIC / (600 - 300) * 100)::INTEGER));
    progress_percent := pct;
    RETURN NEXT;
    RETURN;
  END IF;

  IF p_points >= 100 THEN
    level := 'Silver';
    pct := LEAST(100, GREATEST(0, ((p_points - 100)::NUMERIC / (300 - 100) * 100)::INTEGER));
    progress_percent := pct;
    RETURN NEXT;
    RETURN;
  END IF;

  level := 'Bronze';
  pct := LEAST(100, GREATEST(0, ((p_points)::NUMERIC / (100 - 0) * 100)::INTEGER));
  progress_percent := pct;
  RETURN NEXT;
END;
$$;

-- ---------------------------------------------------------------------------
-- Backfill loyalty profiles for existing clients
-- ---------------------------------------------------------------------------
INSERT INTO loyalty_profiles (client_id, points, level, progress_percent)
SELECT u.id, 0, 'Bronze', 0
FROM users u
WHERE u.role = 'client'
  AND NOT EXISTS (
    SELECT 1 FROM loyalty_profiles lp WHERE lp.client_id = u.id
  );

-- Recompute level/progress for existing rows (keeps points, fixes tier fields)
UPDATE loyalty_profiles lp
SET
  level = lv.level,
  progress_percent = lv.progress_percent
FROM loyalty_profiles lp2
CROSS JOIN LATERAL loyalty_level_and_progress(lp2.points) AS lv
WHERE lp.client_id = lp2.client_id;

-- ---------------------------------------------------------------------------
-- New client → loyalty row
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_users_create_loyalty_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role = 'client' THEN
    INSERT INTO loyalty_profiles (client_id, points, level, progress_percent)
    VALUES (NEW.id, 0, 'Bronze', 0)
    ON CONFLICT (client_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER users_create_loyalty_profile
  AFTER INSERT ON users
  FOR EACH ROW
  EXECUTE FUNCTION trg_users_create_loyalty_profile();

-- ---------------------------------------------------------------------------
-- RPC: ensure profile for current user (backfill / first visit)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION ensure_loyalty_profile()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  prof RECORD;
  tier_rec RECORD;
BEGIN
  IF uid IS NULL THEN
    RETURN;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM users WHERE id = uid AND role = 'client') THEN
    RETURN;
  END IF;

  INSERT INTO loyalty_profiles (client_id, points, level, progress_percent)
  VALUES (uid, 0, 'Bronze', 0)
  ON CONFLICT (client_id) DO NOTHING;

  SELECT * INTO prof FROM loyalty_profiles WHERE client_id = uid;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT * INTO tier_rec FROM loyalty_level_and_progress(prof.points);
  UPDATE loyalty_profiles
  SET level = tier_rec.level, progress_percent = tier_rec.progress_percent
  WHERE client_id = uid;
END;
$$;

REVOKE ALL ON FUNCTION ensure_loyalty_profile() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ensure_loyalty_profile() TO authenticated;

-- ---------------------------------------------------------------------------
-- Award points when order reaches ready (idempotent per order)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION trg_order_events_award_loyalty()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  o RECORD;
  delta_pts INTEGER;
  new_points INTEGER;
  tier RECORD;
BEGIN
  IF NEW.to_status IS DISTINCT FROM 'ready' THEN
    RETURN NEW;
  END IF;

  IF EXISTS (
    SELECT 1 FROM loyalty_point_events e
    WHERE e.order_id = NEW.order_id AND e.reason = 'order_ready'
  ) THEN
    RETURN NEW;
  END IF;

  SELECT * INTO o FROM orders WHERE id = NEW.order_id;
  IF NOT FOUND THEN
    RETURN NEW;
  END IF;

  delta_pts := GREATEST(1, FLOOR(o.total_amount / 10000)::INTEGER);

  INSERT INTO loyalty_profiles (client_id, points, level, progress_percent)
  VALUES (o.client_id, 0, 'Bronze', 0)
  ON CONFLICT (client_id) DO NOTHING;

  UPDATE loyalty_profiles
  SET points = loyalty_profiles.points + delta_pts
  WHERE client_id = o.client_id
  RETURNING loyalty_profiles.points INTO new_points;

  IF new_points IS NULL THEN
    RETURN NEW;
  END IF;

  SELECT * INTO tier FROM loyalty_level_and_progress(new_points);
  UPDATE loyalty_profiles
  SET
    level = tier.level,
    progress_percent = tier.progress_percent
  WHERE client_id = o.client_id;

  INSERT INTO loyalty_point_events (client_id, order_id, delta, balance_after, reason)
  VALUES (o.client_id, NEW.order_id, delta_pts, new_points, 'order_ready');

  RETURN NEW;
END;
$$;

CREATE TRIGGER order_events_award_loyalty
  AFTER INSERT ON order_events
  FOR EACH ROW
  EXECUTE FUNCTION trg_order_events_award_loyalty();
