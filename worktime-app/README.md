# WorkTime App

Work time tracking application for restaurants.

## Architecture

```
worktime-app/
├── apps/
│   ├── api/           NestJS backend  (port 3001)
│   ├── kiosk/         Next.js kiosk   (port 3000)
│   └── admin/         Next.js admin   (port 3002)
└── packages/
    ├── shared-types/  TypeScript interfaces
    ├── ui-components/ Shared React components
    └── api-client/    Typed API client
```

---

## Running the App (Current State)

Everything is already set up. Follow these steps every time you want to run the app.

### Step 1 — Start Docker (PostgreSQL + Redis)

Open Docker Desktop first, then open a terminal and run:

```
cd worktime-app
docker-compose up -d
```

You should see two containers running: `worktime-postgres` and `worktime-redis`.

### Step 2 — Start the API

Open a terminal and run:

```
cd worktime-app/apps/api
npm run dev
```

Wait until you see: `WorkTime API running on port 3001`

### Step 3 — Start the Kiosk

Open a **second** terminal and run:

```
cd worktime-app/apps/kiosk
npm run dev
```

Wait until you see: `ready - started server on 0.0.0.0:3000`

### Step 4 — Start the Admin Panel

Open a **third** terminal and run:

```
cd worktime-app/apps/admin
npm run dev
```

Wait until you see: `ready - started server on 0.0.0.0:3002`

---

## URLs

| App        | URL                            |
|------------|--------------------------------|
| Kiosk      | http://localhost:3000          |
| Admin      | http://localhost:3002          |
| API Docs   | http://localhost:3001/api/docs |

---

## Login Credentials

### Admin Panel (http://localhost:3002)
- **Username:** `admin`
- **Password:** `admin123`

### Kiosk (http://localhost:3000)
The kiosk uses a personal alias (PIN), not a username/password.
To create a kiosk user:
1. Log in to the admin panel
2. Go to **Mitarbeiter** (Employees)
3. Click **Hinzufügen** and fill in the name and **Alias** field (e.g. `1234`)
4. Save
5. Go to the kiosk at http://localhost:3000 and enter the alias

> **Note:** If you already created employees without an alias, open them with "Bearbeiten", add an alias, and save again.

---

## Fresh Setup (first time only)

If you are setting up from scratch on a new machine:

```
cd worktime-app
npm install
docker-compose up -d
cd apps/api
npx prisma migrate dev --name init
npx prisma db seed
cd ../..
```

---

## Running with Docker (Everything in Containers)

If you want to run the entire app (API + Admin + Kiosk + Database + Redis) with a single command:

### Prerequisites
- Docker Desktop must be installed and running

### Step 1 — Copy the env file (first time only)

No `.env` file is needed — all environment variables are set directly in `docker-compose.yml`.
For production, open `docker-compose.yml` and change the `JWT_SECRET`, `JWT_REFRESH_SECRET`, and `ALIAS_SERVER_SECRET` values.

### Step 2 — Build and start everything

```
cd worktime-app
docker compose up --build
```

The first build takes a few minutes. On subsequent runs, skip `--build`:

```
docker compose up
```

### Step 3 — Open the apps

| App      | URL                            |
|----------|--------------------------------|
| Kiosk    | http://localhost:3000          |
| Admin    | http://localhost:3002          |
| API Docs | http://localhost:3001/api/docs |

### Stopping

```
docker compose down
```

To also delete the database volume (full reset):

```
docker compose down -v
```

---

## Phase 1 Features

- Kiosk: alias entry, clock-in / break / clock-out, 5 languages (de/en/fa/es/pt, RTL for Farsi)
- Admin: login, app launcher, role-based access
- Employee Management: create/edit/deactivate, alias hashing (HMAC-SHA256)
- Time Records: session list, filters, session detail
- Correction Tickets: create, approve/reject
- Reports: aggregated hours + Excel export
- Settings: kiosk on/off, max break minutes
- Email notifications via BullMQ queue
- Audit logging on all mutations
- JWT auth (access 8h + refresh 7d)
