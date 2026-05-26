# WorkTime App — Developer Instructions for Claude Code

> This document contains the full project specification, architecture decisions, database schema,
> and development instructions derived from a detailed planning session.
> Use this as the single source of truth when building the application.

---

## 📌 Project Overview

A **web-based work time tracking application** designed for restaurants and similar businesses.
The system has two distinct frontends:

1. **Kiosk** — A touchscreen-friendly UI (iPad/tablet) placed in the restaurant where employees
   clock in and out using a unique alias (nickname). No physical keyboard needed beyond the alias entry.

2. **Admin Panel** — A desktop-optimized dashboard for managers to view, analyze, and manage
   all time tracking data. Structured as a **Super App** (shell + mini-apps architecture).

---

## 🧱 Core Concepts & Decisions

### Authentication
- **Kiosk login**: Employee enters their unique `alias` (e.g., "Oskol") — this acts as their only
  credential for the kiosk. No password field. The alias is hashed server-side for storage.
- **Admin panel login**: Separate `username` + `password` credentials. Only shift_manager and above
  have admin panel access.
- Alias storage: `SHA-256(LOWERCASE(alias) + SERVER_SECRET)` — fast indexed lookup, protected if DB leaks.

### Roles & Permissions (hierarchical — each inherits lower role's permissions)
```
super_admin     → Full access to everything, manages all locations
manager         → Modify hours, add/remove employees, approve tickets, view reports
shift_manager   → Leave notes/tickets for manager, toggle system active/inactive, use kiosk
employee        → Only clock in/out via kiosk
```

### Employee State Machine (kiosk flow)
```
No active session    → shows: [Start Work]
clock_in recorded    → shows: [Start Break] [End Work]
break_start recorded → shows: [Resume Work] [End Work]
break_end recorded   → shows: [Start Break] [End Work]   ← multiple breaks allowed
clock_out recorded   → session complete, shows: [Start Work] (next shift)
```

At every step, a **[Cancel]** button is available to go back.

### Correction Ticket Workflow
```
Shift Manager creates ticket:
  → selects employee + session
  → writes description
  → proposes corrected times (create / update / delete events)

Manager reviews pending tickets:
  → approves  → times are applied, employee notified via email
  → rejects   → with reason, shift manager notified
```

### Offline Strategy
- **Fully online** — no local server, no offline sync.
- If internet goes down: shift manager notes times on paper, later submits via correction ticket.
- This is an intentional simplicity decision for Phase 1.

### Notifications
- **Email only** (Phase 1): weekly/monthly reports per employee, notification on hour changes.
- **WhatsApp** (future): architecture must support it — ENUM reserved, notification_configs table
  has `channel` field already including `'whatsapp'`. Do NOT implement in Phase 1.

### Multi-location
- Architecture must support multiple restaurant branches from day one.
- Phase 1: tested on a single restaurant.
- Each location has its own `location_id`. Super admin manages all locations.

### Internationalization
- **Kiosk**: German 🇩🇪, English 🇬🇧, Persian 🇮🇷 (RTL!), Spanish 🇪🇸, Portuguese 🇧🇷 — and extensible.
- **Admin panel**: German 🇩🇪 and English 🇬🇧 only.
- Persian requires full RTL layout support — implement from day one using `next-i18next` with
  `dir="rtl"` on the HTML element. Do NOT add RTL as an afterthought.

### Super App / Mini-App Architecture (Admin Panel)
The admin panel is a **shell** that hosts independent mini-apps. Each mini-app:
- Has its own manifest file declaring: `id`, `name (i18n)`, `icon`, `route`, `requiredRoles`, `enabled`
- Has its own route: `/admin/apps/[mini-app-id]`
- Has its own component tree and API module
- Shares: auth context, user context, API client, UI component library

Shell responsibilities:
- Authentication & session management
- App launcher (grid of tiles/icons)
- Top navigation bar
- Role-based visibility of mini-apps
- Notification badge support (future)

### External API Import (Future — Architecture Only)
- Do NOT implement in Phase 1.
- Reserve an `ImportModule` in the NestJS backend (empty stub).
- Reserve an `import` mini-app in the admin panel (placeholder tile, disabled).
- The import flow: external system → JSON via REST → map to `employees` table.

---

## 🛠️ Tech Stack

| Layer | Technology | Notes |
|---|---|---|
| Backend | **NestJS** + TypeScript | Modular architecture, one module per feature |
| Database | **PostgreSQL** | Main database |
| ORM | **Prisma** | Type-safe, handles migrations |
| Cache & Queue | **Redis** + **BullMQ** | Cache frequent queries; queue email jobs |
| Frontend | **Next.js** + TypeScript | App Router; serves both kiosk and admin |
| Styling | **Tailwind CSS** + **shadcn/ui** | Clean, minimal, RTL-compatible |
| i18n | **next-i18next** | With RTL (Persian) support |
| Email | **Nodemailer** | SMTP-based |
| Excel Export | **ExcelJS** | Export filtered data from admin panel |
| Auth | **JWT** + **bcrypt** | Access + Refresh token pattern |
| Deployment | **Docker Compose** on **Hetzner Cloud (Germany)** | GDPR-compliant hosting |
| Monorepo | **Turborepo** or **npm workspaces** | Shared packages across apps |

---

## 📁 Project Structure

```
worktime-app/
│
├── apps/
│   ├── api/                          # NestJS backend
│   │   └── src/
│   │       ├── main.ts
│   │       ├── app.module.ts
│   │       └── modules/
│   │           ├── auth/             # JWT, login, guards
│   │           ├── employees/        # CRUD, alias lookup
│   │           ├── locations/        # Branch management
│   │           ├── time-records/     # Sessions + events, state machine
│   │           ├── tickets/          # Correction tickets workflow
│   │           ├── reports/          # Aggregated data queries, Excel export
│   │           ├── notifications/    # Email jobs via BullMQ (WhatsApp stub)
│   │           ├── audit/            # Audit log writes and reads
│   │           ├── settings/         # system_settings table
│   │           └── import/           # STUB ONLY — empty module for future API import
│   │
│   ├── kiosk/                        # Next.js — touchscreen clock-in/out UI
│   │   ├── app/
│   │   │   ├── [locale]/
│   │   │   │   ├── page.tsx          # Alias entry screen
│   │   │   │   └── session/
│   │   │   │       └── page.tsx      # Action buttons based on state
│   │   └── public/locales/
│   │       ├── de/, en/, fa/, es/, pt/
│   │
│   └── admin/                        # Next.js — admin panel (super app shell)
│       ├── app/
│       │   ├── login/
│       │   └── apps/                 # Each mini-app lives here
│       │       ├── dashboard/
│       │       ├── time-records/
│       │       ├── ticketing/
│       │       ├── reports/
│       │       ├── employees/
│       │       ├── settings/
│       │       ├── audit-log/
│       │       ├── notifications/
│       │       ├── locations/
│       │       └── import/           # DISABLED placeholder tile
│       ├── shell/
│       │   ├── AppLauncher.tsx       # The home screen with mini-app tiles
│       │   ├── TopNav.tsx
│       │   ├── MiniAppRegistry.ts    # Registers all mini-app manifests
│       │   └── useVisibleApps.ts     # Filters by user role
│       └── public/locales/
│           ├── de/, en/
│
└── packages/
    ├── shared-types/                 # TypeScript interfaces shared across apps
    │   ├── employee.ts
    │   ├── time-event.ts
    │   ├── ticket.ts
    │   └── mini-app.ts              # MiniAppManifest interface
    ├── ui-components/               # Shared React components (Button, Card, etc.)
    └── api-client/                  # Typed fetch wrapper for the API
```

---

## 🗄️ Database Schema (PostgreSQL — Full DDL)

```sql
-- ============================================================
-- EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";  -- for gen_random_uuid()


-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE user_role AS ENUM (
  'super_admin',
  'manager',
  'shift_manager',
  'employee'
);

CREATE TYPE session_status AS ENUM (
  'active',           -- Currently working or on break
  'completed',        -- Normal clock-out
  'corrected',        -- Manager applied a correction
  'pending_review'    -- Flagged, awaiting manager
);

CREATE TYPE event_type AS ENUM (
  'clock_in',
  'break_start',
  'break_end',
  'clock_out'
);

CREATE TYPE correction_action AS ENUM (
  'create',   -- Add a missing event
  'update',   -- Change an existing event's time
  'delete'    -- Remove a wrong event
);

CREATE TYPE ticket_status AS ENUM (
  'pending',
  'approved',
  'rejected',
  'cancelled'
);

CREATE TYPE notification_channel AS ENUM (
  'email',
  'whatsapp'   -- Reserved for future, NOT implemented in Phase 1
);

CREATE TYPE notification_frequency AS ENUM (
  'weekly',
  'monthly',
  'on_change'  -- Triggered when manager edits hours
);

CREATE TYPE notification_type AS ENUM (
  'weekly_report',
  'monthly_report',
  'hours_changed',
  'ticket_approved',
  'ticket_rejected'
);

CREATE TYPE send_status AS ENUM ('pending', 'sent', 'failed');


-- ============================================================
-- TABLE: locations
-- ============================================================
CREATE TABLE locations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        VARCHAR(100) NOT NULL,
  address     TEXT,
  timezone    VARCHAR(50) NOT NULL DEFAULT 'Europe/Berlin',
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================
-- TABLE: employees
-- ============================================================
CREATE TABLE employees (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- null only for super_admin who manages all locations
  location_id         UUID REFERENCES locations(id),

  full_name           VARCHAR(100) NOT NULL,
  email               VARCHAR(150),
  phone               VARCHAR(30),
  role                user_role NOT NULL DEFAULT 'employee',
  is_active           BOOLEAN NOT NULL DEFAULT true,

  -- Kiosk login: SHA-256(LOWERCASE(alias) + SERVER_SECRET)
  -- Indexed for fast lookup. Protected if DB is leaked.
  alias_hash          VARCHAR(64) UNIQUE,

  -- Admin panel login — only for shift_manager and above
  admin_username      VARCHAR(50) UNIQUE,
  admin_password_hash VARCHAR(255),

  -- User's language preference for kiosk UI
  language_preference VARCHAR(5) NOT NULL DEFAULT 'de',

  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_by          UUID REFERENCES employees(id)
);

CREATE INDEX idx_employees_alias    ON employees(alias_hash);
CREATE INDEX idx_employees_location ON employees(location_id);
CREATE INDEX idx_employees_role     ON employees(role);


-- ============================================================
-- TABLE: work_sessions
-- One record per work period (clock_in → clock_out).
-- Calculated minute fields are updated when session completes.
-- ============================================================
CREATE TABLE work_sessions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id         UUID NOT NULL REFERENCES employees(id),
  location_id         UUID NOT NULL REFERENCES locations(id),

  -- DATE for easy daily filtering; actual times live in time_events
  date                DATE NOT NULL,

  status              session_status NOT NULL DEFAULT 'active',

  -- Populated when session completes or is corrected
  total_work_minutes  INTEGER,
  total_break_minutes INTEGER,

  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  -- Prevent duplicate active sessions per employee per day
  CONSTRAINT uq_employee_date UNIQUE (employee_id, date)
);

CREATE INDEX idx_sessions_employee_date ON work_sessions(employee_id, date);
CREATE INDEX idx_sessions_location_date ON work_sessions(location_id, date);
CREATE INDEX idx_sessions_status        ON work_sessions(status);


-- ============================================================
-- TABLE: time_events
-- The core of the system. Every kiosk action creates a row here.
-- State machine is derived from the last event of an active session.
-- ============================================================
CREATE TABLE time_events (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID NOT NULL REFERENCES work_sessions(id),

  -- Denormalized for faster reporting queries
  employee_id  UUID NOT NULL REFERENCES employees(id),

  event_type   event_type NOT NULL,

  -- Always stored as UTC. Convert to location timezone on display.
  event_time   TIMESTAMPTZ NOT NULL,

  -- false = employee action on kiosk; true = manually entered by manager
  is_manual    BOOLEAN NOT NULL DEFAULT false,

  -- The person who triggered this event (employee or manager)
  recorded_by  UUID NOT NULL REFERENCES employees(id),

  note         TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_events_session    ON time_events(session_id);
CREATE INDEX idx_events_employee   ON time_events(employee_id);
CREATE INDEX idx_events_time       ON time_events(event_time);


-- ============================================================
-- TABLE: correction_tickets
-- Created by shift_manager, reviewed by manager.
-- ============================================================
CREATE TABLE correction_tickets (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id   UUID NOT NULL REFERENCES work_sessions(id),
  created_by   UUID NOT NULL REFERENCES employees(id),
  status       ticket_status NOT NULL DEFAULT 'pending',
  description  TEXT NOT NULL,
  reviewed_by  UUID REFERENCES employees(id),
  reviewed_at  TIMESTAMPTZ,
  review_note  TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_tickets_status     ON correction_tickets(status);
CREATE INDEX idx_tickets_session    ON correction_tickets(session_id);
CREATE INDEX idx_tickets_created_by ON correction_tickets(created_by);


-- ============================================================
-- TABLE: ticket_corrections
-- Individual proposed time changes within a ticket.
-- ============================================================
CREATE TABLE ticket_corrections (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id         UUID NOT NULL REFERENCES correction_tickets(id),
  action            correction_action NOT NULL,
  event_type        event_type NOT NULL,

  -- Reference to the existing event (for update/delete actions)
  original_event_id UUID REFERENCES time_events(id),
  original_time     TIMESTAMPTZ,

  -- The proposed correct time (null only for delete actions)
  suggested_time    TIMESTAMPTZ
);


-- ============================================================
-- TABLE: notification_configs
-- Per-employee notification preferences.
-- ============================================================
CREATE TABLE notification_configs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id   UUID NOT NULL REFERENCES employees(id),
  channel       notification_channel NOT NULL DEFAULT 'email',
  is_enabled    BOOLEAN NOT NULL DEFAULT true,
  frequency     notification_frequency NOT NULL DEFAULT 'weekly',

  -- For weekly: 0=Sunday, 1=Monday ... 6=Saturday
  day_of_week   SMALLINT CHECK (day_of_week BETWEEN 0 AND 6),

  -- For monthly: 1–28 (safe for all months)
  day_of_month  SMALLINT CHECK (day_of_month BETWEEN 1 AND 28),

  last_sent_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(employee_id, channel, frequency)
);


-- ============================================================
-- TABLE: notification_logs
-- Record of every notification sent or attempted.
-- ============================================================
CREATE TABLE notification_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id  UUID NOT NULL REFERENCES employees(id),
  type         notification_type NOT NULL,
  channel      notification_channel NOT NULL,
  status       send_status NOT NULL DEFAULT 'pending',
  payload      JSONB,     -- Full message content (for debug/resend)
  error        TEXT,      -- Error message if failed
  sent_at      TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- ============================================================
-- TABLE: audit_logs
-- Immutable log of every data change in the system.
-- Never update or delete rows from this table.
-- ============================================================
CREATE TABLE audit_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id     UUID REFERENCES employees(id),   -- null for system actions
  entity_type  VARCHAR(50) NOT NULL,             -- 'employee', 'time_event', 'ticket'...
  entity_id    UUID NOT NULL,
  action       VARCHAR(30) NOT NULL,             -- 'create', 'update', 'delete', 'approve'...
  old_value    JSONB,
  new_value    JSONB,
  ip_address   VARCHAR(45),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_entity     ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_actor      ON audit_logs(actor_id);
CREATE INDEX idx_audit_created_at ON audit_logs(created_at DESC);


-- ============================================================
-- TABLE: system_settings
-- Key-value store for per-location (or global) configuration.
-- ============================================================
CREATE TABLE system_settings (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id  UUID REFERENCES locations(id),   -- null = global setting
  key          VARCHAR(50) NOT NULL,
  value        JSONB NOT NULL,
  updated_by   UUID REFERENCES employees(id),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  UNIQUE(location_id, key)
);

-- Example rows:
-- INSERT INTO system_settings (key, value) VALUES ('kiosk_active', 'true');
-- INSERT INTO system_settings (key, value) VALUES ('max_break_minutes', '60');
```

---

## 🔌 Mini-App Registry

Each mini-app must export a manifest conforming to this interface:

```typescript
// packages/shared-types/mini-app.ts

export interface MiniAppManifest {
  id: string;
  name: Record<string, string>;          // i18n: { de: '...', en: '...' }
  icon: string;                          // lucide-react icon name
  route: string;                         // e.g. '/admin/apps/ticketing'
  requiredRoles: UserRole[];             // roles that can access this app
  enabled: boolean;                      // can be toggled via settings
  badgeSource?: string;                  // future: for notification badges
}
```

### Current Mini-Apps

| ID | Name (EN) | Roles | Phase |
|---|---|---|---|
| `dashboard` | Dashboard | all managers | 1 |
| `time-records` | Time Records | all managers | 1 |
| `ticketing` | Correction Tickets | shift_manager+ | 1 |
| `reports` | Reports & Analytics | manager+ | 1 |
| `employees` | Employee Management | manager+ | 1 |
| `settings` | System Settings | shift_manager+ | 1 |
| `audit-log` | Audit Log | manager+ | 2 |
| `notifications` | Notification Config | manager+ | 2 |
| `locations` | Location Management | super_admin | 2 |
| `import` | External Import | super_admin | 3 (STUB) |

---

## 🗓️ Development Phases

### Phase 1 — MVP
- [ ] Project scaffolding (monorepo, Docker, Prisma setup)
- [ ] Database schema migration
- [ ] Auth module (JWT, login, guards, role decorator)
- [ ] Employees module (CRUD)
- [ ] Time records module (state machine, session management)
- [ ] Kiosk frontend (alias entry, action buttons, i18n with RTL)
- [ ] Admin shell (login, app launcher, routing)
- [ ] Mini-app: Dashboard (basic stats)
- [ ] Mini-app: Time Records (list, filter by date/employee)
- [ ] Mini-app: Ticketing (create + review tickets)
- [ ] Mini-app: Reports (aggregations + Excel export)
- [ ] Mini-app: Employee Management (add/edit/deactivate)
- [ ] Mini-app: Settings (toggle kiosk active/inactive)
- [ ] Email notifications (weekly/monthly report, hours changed)

### Phase 2
- [ ] Audit Log mini-app
- [ ] Notification Config mini-app (manage email schedule per employee)
- [ ] Location Management mini-app (multi-branch support)
- [ ] Notification on ticket status change

### Phase 3
- [ ] External API import (stub → real implementation)
- [ ] WhatsApp integration (Twilio or Meta Business API)
- [ ] UI/Branding refresh

---

## ⚙️ Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/worktime

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-jwt-secret
JWT_EXPIRES_IN=15m
JWT_REFRESH_SECRET=your-refresh-secret
JWT_REFRESH_EXPIRES_IN=7d

# Alias hashing
ALIAS_SERVER_SECRET=your-alias-secret

# Email (SMTP)
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=noreply@example.com
SMTP_PASS=your-smtp-password
SMTP_FROM="WorkTime App <noreply@example.com>"

# App
APP_URL=https://your-domain.com
NODE_ENV=development
```

---

## 🐳 Docker Compose (Development)

```yaml
version: '3.9'

services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: worktime
      POSTGRES_USER: worktime
      POSTGRES_PASSWORD: worktime
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

---

## 🚦 Key API Endpoints (Backend — NestJS)

```
AUTH
  POST   /auth/login                    Admin panel login (username + password)
  POST   /auth/refresh                  Refresh JWT token
  POST   /auth/kiosk/identify           Kiosk alias lookup → returns employee state

EMPLOYEES
  GET    /employees                     List employees (manager+)
  POST   /employees                     Create employee (manager+)
  PATCH  /employees/:id                 Update employee (manager+)
  DELETE /employees/:id                 Soft-delete / deactivate (manager+)

TIME RECORDS
  POST   /time-records/event            Record a kiosk event (clock_in / break / clock_out)
  GET    /time-records                  List sessions with filters (date range, employee, location)
  GET    /time-records/:sessionId       Session detail with all events

TICKETS
  GET    /tickets                       List tickets (filtered by status, location)
  POST   /tickets                       Create correction ticket (shift_manager+)
  PATCH  /tickets/:id/approve           Approve and apply ticket (manager+)
  PATCH  /tickets/:id/reject            Reject ticket with note (manager+)
  PATCH  /tickets/:id/cancel            Cancel own ticket (shift_manager, own tickets only)

REPORTS
  GET    /reports/summary               Aggregated hours (daily/weekly/monthly)
  GET    /reports/export                Export filtered data as Excel (.xlsx)

SETTINGS
  GET    /settings                      Get all settings for a location
  PATCH  /settings/:key                 Update a setting (shift_manager+)

NOTIFICATIONS
  GET    /notifications/configs         List notification configs for a location
  PATCH  /notifications/configs/:id     Update notification config (manager+)
```

---

## 📐 Important Implementation Notes

### Timezone Handling
- **Always store timestamps as UTC** in the database (`TIMESTAMPTZ`).
- Convert to the location's timezone (`Europe/Berlin` by default) only at the API response layer
  or in the frontend display layer.
- Use the `date-fns-tz` library for timezone conversion.
- Be aware of DST (Germany switches twice a year).

### State Machine Logic
The current employee state must be computed from the database, not stored as a field:

```typescript
// Derive current state from the last event of the active session
async function getEmployeeState(employeeId: string): Promise<EmployeeState> {
  const activeSession = await prisma.workSession.findFirst({
    where: { employeeId, status: 'active' },
    include: {
      timeEvents: { orderBy: { eventTime: 'desc' }, take: 1 }
    }
  });

  if (!activeSession) return 'not_started';

  const lastEvent = activeSession.timeEvents[0];
  if (!lastEvent) return 'not_started';

  const stateMap: Record<string, EmployeeState> = {
    clock_in:    'working',
    break_start: 'on_break',
    break_end:   'working',
    clock_out:   'not_started',   // should not reach here if session is 'active'
  };

  return stateMap[lastEvent.eventType];
}
```

### Alias Hashing
```typescript
import { createHmac } from 'crypto';

function hashAlias(rawAlias: string, secret: string): string {
  return createHmac('sha256', secret)
    .update(rawAlias.toLowerCase().trim())
    .digest('hex');
}
```

### Audit Logging
Every service that mutates data must write to `audit_logs`. Create a shared `AuditService`
that all modules inject. It should be a thin wrapper that never throws — log failures
must not break the main operation.

```typescript
// Example usage in any service method
await this.auditService.log({
  actorId: currentUser.id,
  entityType: 'time_event',
  entityId: event.id,
  action: 'create',
  newValue: event,
});
```

### Excel Export
Use `ExcelJS` to generate `.xlsx` files. The report endpoint should:
1. Accept the same filter params as the list endpoint
2. Fetch all matching records (no pagination)
3. Generate the Excel buffer in memory
4. Return with headers: `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`

### RTL Support (Persian)
- Set `dir="rtl"` on the `<html>` element when locale is `fa`
- Use Tailwind's `rtl:` prefix for mirrored layouts
- Test all kiosk screens in both LTR and RTL

### WhatsApp Stub
Create a `NotificationProvider` interface:

```typescript
interface NotificationProvider {
  send(to: string, message: string): Promise<void>;
}

class EmailProvider implements NotificationProvider { ... }
class WhatsAppProvider implements NotificationProvider { ... } // stub, throws NotImplementedError
```

The `NotificationsModule` uses `NotificationProvider` via dependency injection.
Swapping to WhatsApp in the future = implement `WhatsAppProvider` + update config.

### Mini-App Registration
```typescript
// admin/shell/MiniAppRegistry.ts

import { dashboardApp }   from '../mini-apps/dashboard/manifest';
import { timeRecordsApp } from '../mini-apps/time-records/manifest';
import { ticketingApp }   from '../mini-apps/ticketing/manifest';
// ... import all mini-app manifests

export const ALL_MINI_APPS: MiniAppManifest[] = [
  dashboardApp,
  timeRecordsApp,
  ticketingApp,
  // ...
];

export function getVisibleApps(userRole: UserRole): MiniAppManifest[] {
  return ALL_MINI_APPS.filter(
    app => app.enabled && app.requiredRoles.includes(userRole)
  );
}
```

---

## ✅ First Steps for Claude Code

Follow this order exactly:

1. **Initialize monorepo** with npm workspaces (or Turborepo)
2. **Scaffold `apps/api`** — NestJS project with TypeScript
3. **Scaffold `apps/kiosk`** and **`apps/admin`** — Next.js with App Router + TypeScript
4. **Create `packages/shared-types`** — define all TypeScript interfaces
5. **Set up Docker Compose** — PostgreSQL + Redis
6. **Initialize Prisma** in `apps/api` — write `schema.prisma` matching the SQL schema above
7. **Run first migration** — verify all tables and indexes are created
8. **Implement Auth module** — JWT strategy, login endpoint, role guard decorator
9. **Implement Employees module** — CRUD + alias hashing
10. **Implement Time Records module** — state machine, event recording
11. **Build Kiosk frontend** — alias entry screen + action button screen (i18n from day one)
12. **Build Admin shell** — login page + app launcher
13. **Build mini-apps one by one** starting with: Dashboard → Time Records → Ticketing → Reports

---

## 🗒️ Out of Scope (Do Not Implement)

- Offline / local server sync
- WhatsApp integration (stub only)
- External API employee import (empty module stub only)
- Biometric / face recognition
- Payroll calculation
- Shift planning / scheduling
- Mobile native app (PWA is acceptable)

---

*Last updated: Planning session — May 2026*
*Stack confirmed. DB schema confirmed. Ready for implementation.*
