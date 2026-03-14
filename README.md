# F&B HQ Management System

A full-stack system for managing F&B outlets — HQ manages the master menu, assigns items to outlets, and monitors sales. Each outlet processes sales, manages inventory, and operates as a fully isolated unit.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js + Express + TypeScript + Prisma ORM |
| Database | PostgreSQL |
| Frontend | React + TypeScript + Vite + Tailwind CSS |
| State | React Query (TanStack Query v5) |
| Auth | JWT (jsonwebtoken) |
| Validation | Zod |
| Containerization | Docker + docker-compose |

---

## Setup Instructions

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (for local dev)

### Quick Start (Docker)

```bash
# Clone the repo
git clone <repo-url>
cd <repo>

# Start full production-like stack
docker compose up --build
```

Notes:
- Prisma migrations are applied automatically at backend startup.
- Seed data runs automatically only when `RUN_SEEDS=true`.
- For production, set `RUN_SEEDS=false` after the initial bootstrap.

### Infra-Only Test Stack

Use the separate db stack when you want only Postgres + Redis for local testing:

```bash
cd db
docker compose up --build -d
```

Do not run both stacks at the same time on the same machine unless you change ports, since both expose `5432` and `6379`.

Access:
- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- API Health: http://localhost:4000/health

### Deployment Notes

- Root compose is the production-style all-in-one stack: Postgres + Redis + Backend + Frontend.
- `db/docker-compose.yml` is kept separate for infra-only testing.
- For final submission, add your deployed frontend/backend URL here once hosted.

### Local Development

**Backend:**
```bash
cd backend
cp .env.example .env          # Fill in your DB credentials
npm install
npm run prisma:generate
npm run migrate               # Run database migrations
npm run seed                  # Seed demo data
npm run dev                   # Start with hot reload (port 4000)
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev                   # Start dev server (port 3000, proxies /api to :4000)
```

### Demo Credentials

| Role | Email | Password |
|------|-------|----------|
| HQ | hq@company.com | hq123456 |
| Outlet 1 (Downtown) | dt01@company.com | outlet123 |
| Outlet 2 (Mall) | ml02@company.com | outlet123 |

---

## API Endpoints

### Auth
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/login` | Login (returns JWT) |
| GET | `/api/auth/me` | Get current user |

### HQ — Outlets (role: hq)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/hq/outlets` | List all outlets |
| POST | `/api/hq/outlets` | Create outlet |
| GET | `/api/hq/outlets/:id` | Get outlet |
| PUT | `/api/hq/outlets/:id` | Update outlet |
| DELETE | `/api/hq/outlets/:id` | Delete outlet |

### HQ — Master Menu (role: hq)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/hq/menu` | List all menu items |
| POST | `/api/hq/menu` | Create menu item |
| GET | `/api/hq/menu/:id` | Get menu item |
| PUT | `/api/hq/menu/:id` | Update menu item |
| DELETE | `/api/hq/menu/:id` | Delete menu item |

### HQ — Outlet Menu Assignments (role: hq)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/hq/outlets/:outletId/menu` | Get outlet's assigned menu |
| POST | `/api/hq/outlets/:outletId/menu` | Assign item to outlet (with optional price override) |
| PUT | `/api/hq/outlets/:outletId/menu/:menuItemId` | Update price override / availability |
| DELETE | `/api/hq/outlets/:outletId/menu/:menuItemId` | Remove item from outlet |

### HQ — Reports (role: hq)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/hq/reports/revenue?start_date=&end_date=` | Total revenue by outlet |
| GET | `/api/hq/reports/top-items?outlet_id=` | Top 5 selling items (per outlet or all) |

### Outlet — Menu (role: outlet)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/outlet/menu` | Get my outlet's assigned menu |

### Outlet — Inventory (role: outlet)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/outlet/inventory` | Get my outlet's inventory |
| PUT | `/api/outlet/inventory/:menuItemId` | Set stock quantity |

### Outlet — Sales (role: outlet)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/outlet/sales` | List my outlet's sales (last 100) |
| POST | `/api/outlet/sales` | Create a sale (deducts inventory) |

**POST /api/outlet/sales body:**
```json
{
  "items": [
    { "menu_item_id": "<uuid>", "quantity": 2 },
    { "menu_item_id": "<uuid>", "quantity": 1 }
  ]
}
```

---

## Database Schema

```
users
  id (PK), email (UNIQUE), password_hash, role (hq|outlet),
  outlet_id (FK → outlets), created_at

outlets
  id (PK), name, address, code (UNIQUE), is_active, created_at

menu_items
  id (PK), name, description, base_price, category, is_active, created_at

outlet_menu_items
  (outlet_id, menu_item_id) PK,
  price_override (nullable — uses base_price if null),
  is_available, created_at

inventory
  (outlet_id, menu_item_id) PK, quantity (≥ 0), updated_at

receipt_counters
  outlet_id (PK), last_number
  -- Atomically incremented in transaction to guarantee sequential per-outlet receipts

sales
  id (PK), outlet_id (FK), receipt_number,
  total_amount, created_at
  UNIQUE (outlet_id, receipt_number)

sale_items
  id (PK), sale_id (FK), menu_item_id (FK),
  quantity, unit_price, subtotal
```

### Key constraints
- `inventory.quantity >= 0` — DB-level prevention of negative stock
- `receipt_counters` row is locked with `SELECT ... FOR UPDATE` (via `UPDATE ... RETURNING`) inside a transaction — guarantees sequential, gapless receipt numbers under concurrent requests
- All foreign keys with appropriate ON DELETE actions

---

## Architecture

### Folder Structure
```
backend/
  src/
    config/         # env + Prisma client
    middleware/     # auth, error handler, logger
    modules/
      auth/         # repository → service → controller → routes
      outlets/
      menu/
      inventory/
      sales/
      reports/
    types/          # shared TypeScript interfaces
  prisma/           # Prisma schema + migrations
  seeds/            # demo data

frontend/
  src/
    api/            # axios client + typed API helpers
    components/
      common/       # Button, Input, Card, Modal, Badge, Spinner
      hq/           # HQLayout
      outlet/       # OutletLayout
    contexts/       # AuthContext (JWT + localStorage)
    pages/
      auth/         # LoginPage
      hq/           # Dashboard, Outlets, Menu, OutletMenu, Reports
      outlet/       # Dashboard, Inventory, POS, Sales
    routes/         # AppRouter with role-based guards
    types/          # TypeScript interfaces
```

### Layered Architecture
```
Request → Route → Controller (validate) → Service (business logic) → Repository (Prisma data access) → PostgreSQL
```

### Concurrency: Receipt Number Generation
Receipt numbers are generated safely under concurrent requests using atomic counter increments inside a Prisma transaction:

```sql
UPDATE receipt_counters
SET last_number = last_number + 1
WHERE outlet_id = $1
RETURNING last_number;
```

The increment runs in a serializable transaction and acquires a row-level lock on the counter record, serializing concurrent receipt requests at the DB level.

### Negative Stock Prevention
Stock deduction uses a conditional `UPDATE`:
```sql
UPDATE inventory
SET quantity = quantity - $qty
WHERE outlet_id = $outletId AND menu_item_id = $menuItemId AND quantity >= $qty
RETURNING quantity;
```
Zero rows returned = insufficient stock → transaction rolled back.

---

## Architecture Documentation

See [ARCHITECTURE.md](./ARCHITECTURE.md) for:
- ERD Diagram
- Scaling Plan (10 outlets, 100K transactions/month)
- Microservices decomposition strategy
- Offline POS mode strategy

### Scaling Summary

- Current implementation already includes Redis-backed multi-layer caching for read-heavy paths.
- Database safety is enforced via foreign keys, unique constraints, indexes, and CHECK constraints.
- The next scaling steps are read replicas, PgBouncer, partitioned sales tables, and materialized reporting views.

---

## Security Defaults

Backend API now applies baseline production security middleware:
- `helmet` for secure HTTP headers
- Strict CORS with allow-list support (`CORS_ORIGINS`)
- Global rate limiter for all API routes
- Stricter rate limiter for `/api/auth/*`
- JSON/urlencoded body size limits (`MAX_JSON_BODY_KB`)
- `x-powered-by` header disabled

### Security Environment Variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `TRUST_PROXY` | `false` | Set to `true` or hop count (for reverse proxy/load balancer deployments) |
| `MAX_JSON_BODY_KB` | `100` | Max request payload size for JSON/urlencoded bodies |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:5173` | Comma-separated browser origins allowed by CORS |
| `CORS_CREDENTIALS` | `true` | Whether CORS allows credentials |
| `CORS_ALLOW_NO_ORIGIN` | `true` | Allow requests with no `Origin` header (CLI/internal traffic) |
| `RATE_LIMIT_WINDOW_MS` | `900000` | Time window for global rate limiting |
| `RATE_LIMIT_MAX` | `300` | Max requests per IP in global window |
| `AUTH_RATE_LIMIT_WINDOW_MS` | `900000` | Time window for auth rate limiting |
| `AUTH_RATE_LIMIT_MAX` | `25` | Max auth requests per IP in auth window |

---

## Caching Strategy (Production)

Backend now uses a multi-layer cache architecture for scalability:

1. `L1` in-process memory cache (per backend instance)
2. `L2` Redis distributed cache (shared across instances)

### Why two layers?
- L1 gives ultra-fast local reads and reduces network hops.
- L2 keeps cache consistent across horizontally scaled backend replicas.
- Cache stampede protection deduplicates concurrent misses per key.
- TTL jitter reduces synchronized expirations and thundering herd spikes.
- Graceful degradation keeps API working even if Redis is unavailable.

### Cached domains
- Reports: revenue + top-items
- Menu: master menu + outlet menu
- Outlets: list + by-id
- Outlet inventory list
- Outlet sales list

### Invalidation strategy
- Menu mutations invalidate menu/outlet-menu/report cache namespaces.
- Outlet mutations invalidate outlet/report cache namespaces.
- Sales creation invalidates sales, inventory, outlet-menu, and report caches.
- Inventory updates invalidate inventory and outlet-menu caches.

### Cache Environment Variables

| Variable | Default | Purpose |
|----------|---------|---------|
| `REDIS_ENABLED` | `false` | Enable distributed Redis cache layer |
| `REDIS_URL` | `redis://localhost:6379` | Redis connection URL |
| `REDIS_KEY_PREFIX` | `fnbhq:` | Namespace prefix for all Redis keys |
| `REDIS_CONNECT_TIMEOUT_MS` | `2000` | Redis connection timeout |
| `REDIS_FAILURE_BACKOFF_MS` | `10000` | Cooldown after Redis failures before retry |
| `CACHE_DEFAULT_TTL_SEC` | `120` | Default Redis cache TTL |
| `CACHE_L1_TTL_SEC` | `30` | L1 in-memory TTL |
| `CACHE_L1_MAX_ITEMS` | `2000` | Max in-memory cache entries per backend instance |
| `CACHE_TTL_JITTER_RATIO` | `0.15` | Random TTL reduction ratio to spread expirations |
| `CACHE_INVALIDATION_SCAN_COUNT` | `250` | Redis SCAN batch size for prefix invalidation |
