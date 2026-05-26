# WorkTime App — Claude Context

## Quick Start

```
docker compose down && docker compose up --build
```

- Kiosk: http://localhost:3000
- Admin: http://localhost:3002
- API:   http://localhost:3001

## Architecture

npm workspaces monorepo with Turbo.

```
apps/
  api/      NestJS + Prisma + BullMQ  (port 3001)
  admin/    Next.js 14 app router     (port 3002)
  kiosk/    Next.js 14 pages router   (port 3000)
packages/
  shared-types/   TypeScript types only (main: ./src/index.ts)
  api-client/     Fetch wrapper
  ui-components/  Shared React components
```

## Docker Setup

Each app has its own Dockerfile at `apps/<name>/Dockerfile`.
Build context is the monorepo root (`.`).
`NEXT_PUBLIC_*` vars are baked at build time via ARG/ENV.

Key env vars set in `docker-compose.yml`:
- `DATABASE_URL`: postgres connection
- `REDIS_URL`: redis connection
- `ALIAS_SERVER_SECRET`: used to HMAC-hash employee aliases
- `NEXT_PUBLIC_API_URL=http://localhost:3001` (kiosk + admin)
- `NEXT_PUBLIC_LOCATION_ID=00000000-0000-0000-0000-000000000001` (kiosk)

## Database

Prisma with PostgreSQL. No migration files (schema-only via `prisma db push`).

On API container start: `prisma db push && prisma db seed && node dist/main`

Seed creates:
- Location: `Hauptstandort` (id: `00000000-0000-0000-0000-000000000001`)
- Admin user: username=`admin`, password=`admin123`
- Test employee: alias=`test123`, locationId=above (for kiosk login)
- Default system settings

## Kiosk Login

Employee aliases are stored as HMAC-SHA256 hashes (`ALIAS_SERVER_SECRET`).
The kiosk sends `{ alias, locationId }` to `POST /auth/kiosk/identify`.
Use alias `test123` to log in on kiosk (created by seed).

## Admin Login

`POST /auth/admin/login` with `{ username: "admin", password: "admin123" }`.
Go to http://localhost:3002 and log in.

## Known Issues & Fixes Applied

### TypeScript rootDir (api)
`apps/api/tsconfig.json` has NO `paths` and NO `rootDir`.
Reason: paths pointing to TS source files cause rootDir inference to shift,
breaking `nest build` output path (goes to `dist/apps/api/src/main.js` instead of `dist/main.js`).

### Prisma on Alpine Linux
API Dockerfile installs `openssl` via apk. Required for Prisma engine.

### NEXT_PUBLIC vars baked at build time
Changing `NEXT_PUBLIC_API_URL` or `NEXT_PUBLIC_LOCATION_ID` requires `--build`.

### Kiosk i18n — locale keys vs component keys
Locale files have both `"back"` and `"cancel"` keys.
`apps/kiosk/pages/session.tsx` uses `t('back')` for the back button (was `t('cancel')`, changed 2026-05-06).

### Settings save returning 400 (fixed)
`UpdateSettingDto.value` had no class-validator decorator. With `forbidNonWhitelisted: true`, NestJS rejected the field.
Fix: added `@Allow()` decorator to `value` in `apps/api/src/modules/settings/settings.controller.ts`.

### Admin Language Switching
Supported languages: Deutsch (de) and English (en). Default is `de`.
Translation keys live in `apps/admin/i18n/translations.ts` (type `Translations`, objects `de` and `en`).
Language context: `apps/admin/context/LanguageContext.tsx` — persists in `localStorage` as `worktime_admin_lang`.
All pages use `const { t } = useLanguage()` to access translated strings.
Language picker is in Settings page (`apps/admin/app/apps/settings/page.tsx`) as toggle buttons.
A compact dropdown also appears on the Login page header.

### Reports (Berichte)
`GET /reports/summary` returns `{ overview, byEmployee, byDay }`. locationId is optional (all locations if omitted).
Frontend groups byDay into weeks/months client-side using date-fns.
Views: Pro Mitarbeiter | Nach Tag | Nach Woche | Nach Monat. Preset buttons: Heute/Diese Woche/Diesen Monat/Benutzerdefiniert.

### Manual time correction (Zeiterfassung)
`PATCH /time-records/events/:eventId` — requires manager role, updates eventTime and marks isManual=true.
Only allowed on non-active sessions. Recalculates session totals and sets status to 'corrected'.
Session detail page shows a pencil icon per event row for manager/super_admin when session is not active.
Edit form shows both a date input and a time input (HH:mm). Date is initialized from the event's own eventTime (not session.date), so multi-day sessions can be corrected. Display shows full dd.MM.yyyy HH:mm per event.

### Ticket Creation Flow (redesigned)
`POST /tickets` accepts `{ sessionId?, employeeId?, description, corrections[] }`.
- `sessionId` is nullable (null for "create" tickets where no session exists yet).
- `employeeId` is set for "create" tickets (identifies target employee).
- DB: `correction_tickets.session_id` is nullable; `correction_tickets.employee_id` added.

**Frontend wizard (apps/admin/app/apps/ticketing/new/page.tsx):**
- Step 1: Pick employee + action (Create / Update / Delete).
- Step 2 Create: date + start/end time → auto-calculated duration → description.
- Step 2 Update: date → load sessions → pick session → show current times → pick start/end/both → new times → recalculated duration → description.
- Step 2 Delete: date → pick session → warning → description.

**Approval logic (tickets.service.ts):**
- Create-type: creates a new WorkSession + TimeEvents on approval.
- Delete-type: nullifies ticket.sessionId, deletes all events, deletes session.
- Update-type: applies event time changes + recalculates session totals.
- Only manager/super_admin can approve (enforced in controller).

### Employee delete vs deactivate
`DELETE /employees/:id` → deactivate (soft delete, sets isActive=false).
`DELETE /employees/:id/permanent` → hard delete. Fails with 409 if employee has work session records (ask user to deactivate instead).
Admin UI has both "Deaktivieren" (orange) and "Löschen" (red) buttons with a confirmation modal for delete.

### Kiosk session stats panel
After login on kiosk, the session page (`apps/kiosk/pages/session.tsx`) shows a 3-tile stats bar:
- **Schicht Arbeit** — current shift work time, counting live every second
- **Pause** — current shift break time, counting live every second
- **Diesen Monat** — total work minutes for current calendar month (completed/corrected sessions, static at login time)

After clock_out, the "goodbye" screen shows final shift work + break time.

Implementation:
- `KioskIdentifyResponse` extended with `sessionEvents[]` and `monthWorkMinutes` (shared-types + API).
- `auth.service.ts kioskIdentify` fetches active session's events (all, ordered asc) + aggregates month totals via Prisma.
- `index.tsx` stores both in `sessionStorage` before redirecting to session page.
- `session.tsx` reads sessionStorage on mount. `computeShiftStats(events, now)` recomputes live each second from raw events. When an event is recorded, it's appended locally so the counter stays accurate without re-fetching.
- Locale keys `statsShiftWork`, `statsBreak`, `statsMonth` added to all 5 locale files (de/en/fa/es/pt).

### Ticket list shows full details
Each ticket card in `apps/admin/app/apps/ticketing/page.tsx` now shows:
- Status badge + action type badge (create/update/delete) + short ID
- Target employee name (from `ticket.employee.fullName` for create-type; `ticket.session.employee.fullName` for update/delete-type)
- Date of the correction (from corrections[0].suggestedTime for create; session.date for update/delete)
- Correction details: new times (create), old→new times (update), deletion warning (delete)
- Created-by name + timestamp, plus review note if present

`tickets.service.ts findAll` includes `session.employee.fullName` for update/delete-type tickets.
`shared-types/ticket.ts`: `CorrectionTicket.createdBy/reviewedBy` are now `{ id, fullName }` objects; added `session.employee` and `employee` nested fields.

### Employee alias stored as plaintext
Alias is stored as plaintext in DB column `alias` (normalized to lowercase+trim).
The `Employee` type has `alias: string | null`. Admin edit form shows the real value.
Password field shows `••••••••` placeholder in edit mode with hint "Leer lassen, um Passwort nicht zu ändern".

## Rebuild Only Changed Services

```
docker compose up --build api       # rebuild only API
docker compose up --build kiosk     # rebuild only kiosk
docker compose up --build admin     # rebuild only admin
```

## Useful Commands

```powershell
# View logs
docker logs worktime_api -f
docker logs worktime_kiosk -f

# Run seed manually
docker exec worktime_api sh -c "npx prisma db seed"

# Connect to DB
docker exec -it worktime_postgres psql -U worktime -d worktime

# Full reset (deletes all data)
docker compose down -v && docker compose up --build
```
