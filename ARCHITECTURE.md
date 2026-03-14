# Architecture Documentation

## ERD Diagram

```
┌─────────────┐       ┌──────────────────┐       ┌──────────────┐
│   outlets   │       │  outlet_menu_    │       │  menu_items  │
│─────────────│       │     items        │       │──────────────│
│ id (PK)     │──┐    │──────────────────│    ┌──│ id (PK)      │
│ name        │  └───▶│ outlet_id (FK)   │    │  │ name         │
│ address     │       │ menu_item_id (FK)│◀───┘  │ description  │
│ code UNIQUE │       │ price_override   │       │ base_price   │
│ is_active   │       │ is_available     │       │ category     │
└──────┬──────┘       └──────────────────┘       │ is_active    │
       │                                         └──────┬───────┘
       │  ┌──────────────────┐                         │
       │  │    inventory     │                         │
       │  │──────────────────│                         │
       └─▶│ outlet_id (FK)   │                         │
          │ menu_item_id (FK)│◀────────────────────────┘
          │ quantity (≥0)    │
          └──────────────────┘

┌────────────────┐     ┌──────────────────┐     ┌──────────────┐
│     users      │     │  receipt_counters│     │    sales     │
│────────────────│     │──────────────────│     │──────────────│
│ id (PK)        │     │ outlet_id (PK,FK)│     │ id (PK)      │
│ email UNIQUE   │     │ last_number      │     │ outlet_id FK │
│ password_hash  │                              │ receipt_num  │
│ role (hq|out.) │                              │ total_amount │
│ outlet_id (FK) │                              └──────┬───────┘
└────────────────┘                                     │
                                               ┌───────┴──────┐
                                               │  sale_items  │
                                               │──────────────│
                                               │ id (PK)      │
                                               │ sale_id (FK) │
                                               │ menu_item_id │
                                               │ quantity     │
                                               │ unit_price   │
                                               │ subtotal     │
                                               └──────────────┘
```

---

## Scaling Plan: 10 Outlets, 100,000 Transactions/Month

### Current Baseline
- ~3,300 transactions/day across 10 outlets (~330/outlet/day)
- Peak: ~550 transactions/hour during lunch/dinner
- This is comfortably handled by the current architecture, which already includes Redis-backed report/read caching and indexed transactional tables

---

### Database Scaling Strategies

**Read Replicas**
- Add 1–2 PostgreSQL read replicas (streaming replication)
- Route all `SELECT` queries (reports, menu reads, inventory views) to replicas
- All `INSERT/UPDATE` (sales, inventory deduction) stay on primary
- Implement via connection string routing in the repository layer or using PgBouncer

**Connection Pooling**
- Deploy PgBouncer in transaction-pooling mode in front of PostgreSQL
- Reduces connection overhead from many concurrent outlet requests
- Target: max 100 DB connections even with 1000 concurrent app connections

**Table Partitioning**
- Partition `sales` and `sale_items` by month (`PARTITION BY RANGE (created_at)`)
- Keeps active partition small; old partitions can be archived or moved to cold storage
- Dramatically improves report query performance at scale

**Indexing Review**
- Existing: `idx_sales_outlet_id`, `idx_sales_created_at`, `idx_sale_items_sale_id`
- Add composite: `(outlet_id, created_at)` on `sales` for outlet-scoped date range queries
- Add `(sale_id, menu_item_id)` on `sale_items` for top-items aggregations

---

### Reporting Performance

**Materialized Views**
- Create a `mv_daily_revenue` materialized view aggregating revenue per outlet per day
- Refresh every 15 minutes with `REFRESH MATERIALIZED VIEW CONCURRENTLY`
- Reports endpoint queries the materialized view instead of raw `sales` table — orders of magnitude faster

**Caching Layer**
- Add Redis in front of report endpoints
- Cache revenue/top-items reports with a 5-minute TTL
- Invalidate on new sale creation (or use time-based expiry for simplicity)

**Async Report Generation**
- For large date-range reports, switch to async: accept request → enqueue job → return job ID → poll for result
- Prevents long HTTP requests from timing out

---

### Infrastructure Considerations

**Current (Single Server)**
```
[Nginx] → [App Server: Node.js] → [PostgreSQL]
                       ↘ [Redis Cache]
```

**Scaled (10 Outlets)**
```
[Nginx + Load Balancer]
    ├── [Node.js instance 1]
    ├── [Node.js instance 2]   → [PgBouncer] → [PostgreSQL Primary]
    └── [Node.js instance 3]                  ↳ [Read Replica 1]
                                               ↳ [Read Replica 2]
                              → [Redis Cache]
```

**Container Orchestration**
- Move from docker-compose to Kubernetes or Docker Swarm
- Deploy Node.js as a Deployment with 3 replicas; auto-scale on CPU > 70%
- Use Kubernetes HPA (Horizontal Pod Autoscaler)

**CDN & Static Assets**
- Serve the React frontend from a CDN (CloudFront/Cloudflare)
- Eliminates frontend load from the app server entirely

---

### Architectural Evolution

**Phase 1 (Current — up to 5 outlets, 50K tx/month)**
- Single Node.js process, single PostgreSQL, Redis cache for read-heavy endpoints
- Sufficient; no changes needed

**Phase 2 (5–15 outlets, 100K tx/month)**
- Add 1 read replica; route reads to it
- Deploy 2–3 Node.js instances behind Nginx
- Add PgBouncer

**Phase 3 (15+ outlets, 500K+ tx/month)**
- Partition `sales` table by month
- Materialize report views
- Consider CQRS: separate write model (transactional DB) from read model (reporting DB/data warehouse)
- Evaluate moving to TimescaleDB for time-series sales data

---

## Conversion to Microservices

### Why Split?
The current monolith is appropriate for this scale. Splitting into microservices becomes valuable when:
- Teams grow and want independent deployability
- Services have dramatically different scaling needs
- Different components need different tech stacks

### Proposed Service Decomposition

```
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│  Auth Service   │  │  Menu Service   │  │ Outlet Service  │
│─────────────────│  │─────────────────│  │─────────────────│
│ /auth/login     │  │ Master menu     │  │ Outlet CRUD     │
│ JWT issuance    │  │ Outlet assign.  │  │ User-outlet map │
│ Token validate  │  │ Price overrides │  │                 │
└─────────────────┘  └─────────────────┘  └─────────────────┘

┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│ Inventory Svc   │  │   Sales Svc     │  │ Reporting Svc   │
│─────────────────│  │─────────────────│  │─────────────────│
│ Stock tracking  │  │ Sale creation   │  │ Revenue reports │
│ Stock deduction │  │ Receipt gen.    │  │ Top items       │
│ per outlet      │  │ Tx management   │  │ Read replica /  │
└─────────────────┘  └─────────────────┘  │ data warehouse  │
                                          └─────────────────┘
```

### Rationale per Component

**Auth Service** — Security-critical, independently deployable, used by every service. Scales independently if auth load grows (e.g., with mobile apps).

**Menu Service** — Read-heavy, infrequently written. Can be cached aggressively. HQ-managed; no outlet dependency for writes.

**Sales Service** — Most write-intensive, needs strict transactional guarantees. Owns `sales`, `sale_items`, `receipt_counters`, `inventory` deduction. **Reason to keep inventory deduction here**: deducting stock must be atomic with sale creation — if split, would require distributed transactions (saga/2PC).

**Inventory Service** — Could be separate if non-sales stock adjustments (restocking) become complex (e.g., purchase orders, supplier integrations). For now, tight coupling with Sales is simpler.

**Reporting Service** — Read-only, can run against a replica or separate data warehouse. No transactional requirements. Can use a different store (ClickHouse, BigQuery) for analytics.

### Communication Patterns
- **Sync (REST/gRPC)**: Auth (token validation), Menu (get outlet menu at sale time)
- **Async (Message Queue — RabbitMQ/Kafka)**: Sales → Reporting (event: `sale.created`) — decouples reporting from real-time sales path

### Challenges
- **Distributed transactions**: Sale + inventory deduction must remain atomic. Solution: keep them in the same service, or implement a Saga pattern with compensating transactions.
- **Data consistency**: Each service owns its own DB. Use event sourcing/outbox pattern for eventual consistency to the reporting service.
- **Service discovery**: Use Kubernetes DNS or a service mesh (Istio).

---

## Offline POS Mode Strategy

### The Problem
Outlets need to continue selling even when internet connectivity to HQ is lost. The POS must continue processing sales, and the Kitchen Display System (KDS) must continue receiving orders.

### Architecture: Local-First with Sync-on-Reconnect

```
[Outlet POS] ──── local LAN ────▶ [Local Outlet Server]
[KDS]        ──── local LAN ────▶        │
                                          │ (sync when online)
                                          ▼
                                     [HQ Server]
```

**Each outlet runs a lightweight local server** (the same Node.js app, or a lighter version) on a device at the outlet (Raspberry Pi, NUC, or a server PC).

### Local-First Data Model

1. **SQLite or local PostgreSQL** at each outlet stores:
   - Assigned menu items + prices (synced from HQ)
   - Inventory snapshot
   - Sales created offline (with `synced: false` flag)
   - Receipt counter (local, sequential)

2. **POS and KDS** communicate over local LAN only, no internet required.

### Offline Operation

**What works offline:**
- Create sales (written to local DB)
- Deduct inventory (from local snapshot)
- Generate receipt numbers (from local counter, prefixed with outlet code)
- KDS receives orders via local WebSocket connection to local server

**What requires internet:**
- Syncing sales back to HQ
- Receiving menu updates from HQ
- HQ viewing reports

### Sync-on-Reconnect Protocol

When internet reconnects:

1. **Heartbeat** — local server pings HQ every 30 seconds
2. **Pull**: Download any menu/price changes from HQ since last sync timestamp
3. **Push**: Upload all unsynced sales in chronological order with local timestamps
4. **Conflict resolution**:
   - Sales: No conflicts (append-only, local receipt numbers never collide with HQ-assigned ones because they include outlet code prefix)
   - Inventory: HQ recalculates actual inventory = `last_known_qty - offline_sales_qty`. HQ snapshot wins for the next sync cycle.
5. Mark synced sales as `synced: true`

### Receipt Number Strategy (Offline)
- Online: `RCP-000042` (sequential from HQ counter)
- Offline: `DT01-OFF-000001` (outlet code + `-OFF-` + local counter)
- This makes offline receipts visually distinguishable and avoids collisions

### POS ↔ KDS Communication During Offline
- Both devices connect to the local outlet server via **WebSocket**
- When a POS creates a sale, local server emits a `new_order` WebSocket event to KDS
- KDS displays the order in real-time
- No internet required — all communication is LAN-local

### Data Integrity Guarantees
- Local server uses the same transactional guarantees (atomic sale + inventory deduction)
- All offline sales stored with `created_at` (local timestamp) and `synced_at` (set on successful sync)
- HQ receives a complete audit trail with distinction between online and offline sales

### Implementation Steps
1. Extract outlet-specific logic into a standalone bundle (or use the same service with `OFFLINE_MODE=true`)
2. Add `synced` boolean column to local `sales` table
3. Add sync scheduler (cron every 30s when connected, or on reconnect event)
4. Add WebSocket server to local outlet server for KDS communication
5. Deploy local server on outlet hardware with auto-restart (systemd/PM2)
