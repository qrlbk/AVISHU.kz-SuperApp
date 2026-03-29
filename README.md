# AVISHU Superapp

A unified digital operations platform for a fashion franchise. Roles include **client**, **franchisee**, **production**, **owner** (network-wide catalog + oversight), **manager** (per-organization orders, storefront assortment, and **fabric norms per SKU**), and **warehouse** (fabric **receipts** and garment unit stock), sharing one database with RLS, optional realtime, loyalty, SLA fields, hybrid catalog/inventory (migration `006`), **automated planned fabric consumption** when orders enter production (migration `007`), **per-size RTW stock** tied to the owner catalog (migration `008`), and **RTW stock deduction at order creation**, **owner read-only on orders**, plus **planned-fabric revert RPC** (migration `009`).

## Stack

- **React 19** + TypeScript + Vite
- **Tailwind CSS v4** — custom design tokens, no component libraries
- **Zustand** — state management
- **React Router v6** — role-based routing with guards
- **Supabase** — Auth, Postgres, Realtime subscriptions, Storage

## Quick Start

```bash
npm install
cp .env.example .env
# Fill in your Supabase URL and anon key in .env (cloud or local — see below)
npm run dev
```

## Local Supabase (Docker)

Same stack as cloud (Postgres, Auth, Realtime, Storage) running **locally** via Docker.

**Prerequisites:** [Docker Desktop](https://docs.docker.com/desktop/) (daemon running) and [Supabase CLI](https://supabase.com/docs/guides/cli/getting-started) (`brew install supabase/tap/supabase` or use `npx supabase`).

```bash
supabase start
```

Then run `supabase status` and copy into `.env`:

- **Project URL** → `VITE_SUPABASE_URL` (typically `http://127.0.0.1:54321`)
- **Publishable** key → `VITE_SUPABASE_ANON_KEY` (recent CLI versions label it “Publishable” instead of “anon”; same role for the JS client)

Use the **Studio URL** from `supabase status` for Auth users, SQL editor, etc.

Apply schema and seed: `supabase db reset` runs migrations `001`–`009` and `supabase/seed.sql` (demo users: `client@` / `client2@` / `client3@` / `partner@` / `production@` / `owner@` / `manager@` / `warehouse@` @ `avishu.kz` + password `demo123456`; seed also adds synthetic orders, **organization product listings**, **product stock movements**, events, assignments, fabrics/stock). Planned fabric lines for orders are created by the **automation in `007`** when an order event moves status to `in_production` (not by manual seed inserts into `order_fabric_consumption` for those flows). If you change keys, run `supabase status` again and update `.env`.

**«Invalid login credentials» для `owner@` / `manager@` / `warehouse@`:** обычно в проекте нет этих строк в **Authentication → Users** (старый сид или сбой миграции). Локально выполните `supabase db reset`. В облаке — заново прогоните миграции **в порядке** `001` … `009_audit_roles_rtw_owner_fabric.sql`, затем `seed.sql`, либо выполните `supabase/scripts/add_demo_staff_auth.sql` в SQL Editor (роль postgres). Пароль демо: `demo123456`.

**Edge Function `invite-staff`:** deploy with `supabase functions deploy invite-staff` and set secrets so managers/owners can create staff via the app (`SUPABASE_SERVICE_ROLE_KEY` is injected automatically in hosted projects).

Stop containers: `supabase stop`.

## Supabase Setup (cloud)

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Run migrations in order through `009_audit_roles_rtw_owner_fabric.sql` (see `supabase/migrations/`)
3. Run `supabase/seed.sql` in the SQL Editor. If inserting into `auth.users` is blocked, create the demo users manually in Authentication → Users, then align UUIDs in the `public` seed sections.
4. Copy the project URL and **anon** / **publishable** key from Settings → API into `.env`

## Architecture

```
src/
  app/        — Router, providers, Zustand stores
  shared/     — UI components, types, utils, Supabase client
  entities/   — User, Order, Product (types + API + FSM)
  pages/      — Auth, Client, Franchisee, Production, Owner, Manager, Warehouse
```

### Roles

| Role | Routes | Purpose |
|------|--------|---------|
| **Client** | `/client/*` | Browse storefront (published SKUs for default org + stock rules via RPC), place orders, track status |
| **Franchisee** | `/franchisee/*` | Dashboard, accept orders, send to production |
| **Production** | `/production/*` | Task queue, start/complete orders |
| **Owner** | `/owner/*` | Network overview, all orders, **global product catalog** (`/owner/catalog`) — CRUD `products` |
| **Manager** | `/manager/*` | Org orders (same FSM as franchisee), **assortment** (`/manager/assortment`), **fabric norms** (`/manager/materials` — `product_fabric_norms` per SKU), staff, workload, invite staff (Edge Function) |
| **Warehouse** | `/warehouse/*` | Fabrics CRUD, **fabric receipts only** (positive `delta_meters` via RLS), movement history, **finished-goods unit stock** (movements + history) |

### Hybrid catalog & inventory (migration `006`)

- **Global SKUs:** `products` — maintained by **owner** (RLS `INSERT`/`UPDATE` for `owner` role; all users still read active rows; owner reads inactive too).
- **Per-organization storefront:** `organization_product_listings` (`is_published`, `allow_preorder`) — **manager** of that org.
- **Garment quantities:** `product_stock_movements` + view `product_stock_levels` — **warehouse** and **manager** record unit deltas; client catalog uses RPC `storefront_products_for_organization` / `storefront_product_by_id` so unpublished or zero-stock RTW items are hidden without giving clients direct RLS on listing tables.
- **RTW at checkout (migration `009`):** for `orders.order_type = in_stock` where the product is RTW (`products.availability_type = in_stock`), the database checks stock **before insert** (per `organization_id`, `product_id`, and `size_code`, defaulting blank to `OS`) with a transaction advisory lock, then inserts a **−1** `product_stock_movements` row (`reason = order_sale`) **after insert**. Preorders and non-RTW products are unchanged. There is no separate “reserve” row: the ledger deduction happens at order creation.
- **Norms:** `product_fabric_norms` — **manager** and **owner** (fabric in org) may insert/update/delete; **warehouse** has read-only norms (writes removed in migration `007`).

### Fabric automation (migration `007`)

- **Planned consumption:** when an `order_events` row is inserted with `to_status = in_production`, `apply_planned_fabric_consumption_for_order` creates `order_fabric_consumption` rows from `product_fabric_norms` and negative `fabric_stock_movements` (`reason = order_planned_norm`). Idempotent via `orders.fabric_planned_applied_at`.
- **Extra use:** production users call RPC `production_report_fabric_variance` from the app to record additional meters (`production_variance` movement + updated `actual_meters`).
- **Revert planned fabric:** RPC `revert_planned_fabric_consumption(p_order_id)` (migration `009`) reverses `order_planned_norm` fabric movements for that order, clears `order_fabric_consumption`, and nulls `orders.fabric_planned_applied_at`. Callable by **manager** (same org as the order) or **owner**; does not undo `production_variance`. Client wrapper: `revertPlannedFabricConsumption` in `src/entities/operations/api/fabricVariance.ts`.
- **RLS:** **warehouse** may only insert fabric movements with `delta_meters > 0`; negative movements come from triggers/RPC (`SECURITY DEFINER`). **Manager** may still insert non-zero movements for adjustments.

### Order FSM

```
created → accepted → queued_for_production → in_production → ready
    (franchisee | manager)  (franchisee | manager)   (production)     (production)
```

Migrations `003_enum_staff_roles` + `004_operations_roles_org_sla_fabrics` add enum values `owner`/`manager`/`warehouse`, then `organizations`, `organization_id` on users/orders, SLA columns, `order_events.duration_seconds`, `product_sewing_norms`, assignments, capacity, fabrics, stock movements, and scoped RLS helpers (`auth_my_role`, `auth_my_org`, `auth_is_owner`). Migration `005_users_rls_no_recursion` adds `auth_my_production_unit()` and fixes `users`/`orders`/`order_events` policies so profile fetch does not recurse (error `42P17`). Migration `006_hybrid_catalog_inventory.sql` adds hybrid catalog tables, garment stock ledger, owner product policies, storefront RPCs, and expanded `product_fabric_norms` policies. Migration `007_fabric_consumption_automation.sql` adds the planned-consumption trigger, variance RPC, stricter fabric movement and norm policies, and uniqueness on `(order_id, fabric_id)` for `order_fabric_consumption`. Migration `008_product_sizes_stock.sql` adds `products.size_codes`, `orders.size_code`, `product_stock_movements.size_code`, per-size stock levels, and storefront RPC `storefront_product_stock_by_sizes` so owner-defined sizes, warehouse receipts, and client availability stay aligned. Migration `009_audit_roles_rtw_owner_fabric.sql` adds RTW garment checks/deduction on order insert, removes **owner** from `orders` UPDATE policy (owner matches the app FSM: no order status edits), and adds `revert_planned_fabric_consumption`.

**Owner vs order FSM:** the app’s `canTransition` in `src/entities/order/model/fsm.ts` does not include **owner**; RLS on `orders` UPDATE is aligned so **owner** cannot change order rows via the API (catalog and network **read** remain as before).

### Loyalty program

- **Tables:** `loyalty_profiles` (balance, tier, progress) and `loyalty_point_events` (ledger). See migration `002_loyalty_ledger_and_triggers.sql`.
- **Earning:** when an order’s status moves to `ready`, the client earns `GREATEST(1, FLOOR(total_amount / 10000))` points (KZT; at least 1 point per completed order). Idempotent per order.
- **Tiers (total points):** Bronze 0–99, Silver 100–299, Gold 300–599, Platinum 600+. Level and progress are stored on the profile and recomputed in the database when points change.

### Realtime

The orders store (`src/app/store/orders.ts`) subscribes to `postgres_changes` on `public.orders` with a **per-role filter** (or none for network-wide):

| Role | Subscription filter | Notes |
|------|---------------------|--------|
| **client** | `client_id = auth user` | Own orders only |
| **franchisee** | `franchisee_id = auth user` | Partner pipeline |
| **production** | `production_unit_id = user’s unit` | Queue for the unit |
| **manager** | `organization_id = user’s org` | Org orders |
| **warehouse** | `organization_id = user’s org` | Same channel as manager when org is set |
| **owner** | *no filter* (channel `orders-network-all`) | All orders the user can **SELECT** under RLS; used on owner dashboard and orders pages |

Roles without a defined subscription path do not attach a listener. No page refresh is required where a subscription is active.

## Demo Flow

1. Login as **client** → browse catalog → place order
2. Login as **franchisee** (separate tab) → new order appears instantly → accept → send to production
3. Login as **production** (third tab) → task appears in queue → start → complete
4. Client's order status updates to "Готов" in real-time

## Deploy

```bash
npm run build
# Output in dist/ — deploy to Vercel, Netlify, or any static host
```
