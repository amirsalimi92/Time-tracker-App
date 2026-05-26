-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('super_admin', 'manager', 'shift_manager', 'employee');

-- CreateEnum
CREATE TYPE "SessionStatus" AS ENUM ('active', 'completed', 'corrected', 'pending_review');

-- CreateEnum
CREATE TYPE "EventType" AS ENUM ('clock_in', 'break_start', 'break_end', 'clock_out');

-- CreateEnum
CREATE TYPE "CorrectionAction" AS ENUM ('create', 'update', 'delete');

-- CreateEnum
CREATE TYPE "TicketStatus" AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('email', 'whatsapp');

-- CreateEnum
CREATE TYPE "NotificationFrequency" AS ENUM ('weekly', 'monthly', 'on_change');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('weekly_report', 'monthly_report', 'hours_changed', 'ticket_approved', 'ticket_rejected');

-- CreateEnum
CREATE TYPE "SendStatus" AS ENUM ('pending', 'sent', 'failed');

-- CreateTable
CREATE TABLE "locations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(100) NOT NULL,
    "address" TEXT,
    "timezone" VARCHAR(50) NOT NULL DEFAULT 'Europe/Berlin',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "locations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employees" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "location_id" UUID,
    "full_name" VARCHAR(100) NOT NULL,
    "email" VARCHAR(150),
    "phone" VARCHAR(30),
    "role" "UserRole" NOT NULL DEFAULT 'employee',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "alias_hash" VARCHAR(64),
    "admin_username" VARCHAR(50),
    "admin_password_hash" VARCHAR(255),
    "language_preference" VARCHAR(5) NOT NULL DEFAULT 'de',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "created_by" UUID,

    CONSTRAINT "employees_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_sessions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "employee_id" UUID NOT NULL,
    "location_id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "status" "SessionStatus" NOT NULL DEFAULT 'active',
    "total_work_minutes" INTEGER,
    "total_break_minutes" INTEGER,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "work_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "time_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "event_type" "EventType" NOT NULL,
    "event_time" TIMESTAMPTZ NOT NULL,
    "is_manual" BOOLEAN NOT NULL DEFAULT false,
    "recorded_by" UUID NOT NULL,
    "note" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "time_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "correction_tickets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL,
    "created_by" UUID NOT NULL,
    "status" "TicketStatus" NOT NULL DEFAULT 'pending',
    "description" TEXT NOT NULL,
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMPTZ,
    "review_note" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "correction_tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ticket_corrections" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ticket_id" UUID NOT NULL,
    "action" "CorrectionAction" NOT NULL,
    "event_type" "EventType" NOT NULL,
    "original_event_id" UUID,
    "original_time" TIMESTAMPTZ,
    "suggested_time" TIMESTAMPTZ,

    CONSTRAINT "ticket_corrections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_configs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "employee_id" UUID NOT NULL,
    "channel" "NotificationChannel" NOT NULL DEFAULT 'email',
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "frequency" "NotificationFrequency" NOT NULL DEFAULT 'weekly',
    "day_of_week" SMALLINT,
    "day_of_month" SMALLINT,
    "last_sent_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "employee_id" UUID NOT NULL,
    "type" "NotificationType" NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "status" "SendStatus" NOT NULL DEFAULT 'pending',
    "payload" JSONB,
    "error" TEXT,
    "sent_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "actor_id" UUID,
    "entity_type" VARCHAR(50) NOT NULL,
    "entity_id" UUID NOT NULL,
    "action" VARCHAR(30) NOT NULL,
    "old_value" JSONB,
    "new_value" JSONB,
    "ip_address" VARCHAR(45),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "system_settings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "location_id" UUID,
    "key" VARCHAR(50) NOT NULL,
    "value" JSONB NOT NULL,
    "updated_by" UUID,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "system_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "employees_alias_hash_key" ON "employees"("alias_hash");

-- CreateIndex
CREATE UNIQUE INDEX "employees_admin_username_key" ON "employees"("admin_username");

-- CreateIndex
CREATE INDEX "idx_employees_alias" ON "employees"("alias_hash");

-- CreateIndex
CREATE INDEX "idx_employees_location" ON "employees"("location_id");

-- CreateIndex
CREATE INDEX "idx_employees_role" ON "employees"("role");

-- CreateIndex
CREATE INDEX "idx_sessions_employee_date" ON "work_sessions"("employee_id", "date");

-- CreateIndex
CREATE INDEX "idx_sessions_location_date" ON "work_sessions"("location_id", "date");

-- CreateIndex
CREATE INDEX "idx_sessions_status" ON "work_sessions"("status");

-- CreateIndex
CREATE UNIQUE INDEX "work_sessions_employee_id_date_key" ON "work_sessions"("employee_id", "date");

-- CreateIndex
CREATE INDEX "idx_events_session" ON "time_events"("session_id");

-- CreateIndex
CREATE INDEX "idx_events_employee" ON "time_events"("employee_id");

-- CreateIndex
CREATE INDEX "idx_events_time" ON "time_events"("event_time");

-- CreateIndex
CREATE INDEX "idx_tickets_status" ON "correction_tickets"("status");

-- CreateIndex
CREATE INDEX "idx_tickets_session" ON "correction_tickets"("session_id");

-- CreateIndex
CREATE INDEX "idx_tickets_created_by" ON "correction_tickets"("created_by");

-- CreateIndex
CREATE UNIQUE INDEX "notification_configs_employee_id_channel_frequency_key" ON "notification_configs"("employee_id", "channel", "frequency");

-- CreateIndex
CREATE INDEX "idx_audit_entity" ON "audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "idx_audit_actor" ON "audit_logs"("actor_id");

-- CreateIndex
CREATE INDEX "idx_audit_created_at" ON "audit_logs"("created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "system_settings_location_id_key_key" ON "system_settings"("location_id", "key");

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employees" ADD CONSTRAINT "employees_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_sessions" ADD CONSTRAINT "work_sessions_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_sessions" ADD CONSTRAINT "work_sessions_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "time_events" ADD CONSTRAINT "time_events_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "work_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "time_events" ADD CONSTRAINT "time_events_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "time_events" ADD CONSTRAINT "time_events_recorded_by_fkey" FOREIGN KEY ("recorded_by") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_tickets" ADD CONSTRAINT "correction_tickets_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "work_sessions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_tickets" ADD CONSTRAINT "correction_tickets_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "correction_tickets" ADD CONSTRAINT "correction_tickets_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_corrections" ADD CONSTRAINT "ticket_corrections_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "correction_tickets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_corrections" ADD CONSTRAINT "ticket_corrections_original_event_id_fkey" FOREIGN KEY ("original_event_id") REFERENCES "time_events"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_configs" ADD CONSTRAINT "notification_configs_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_logs" ADD CONSTRAINT "notification_logs_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employees"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_settings" ADD CONSTRAINT "system_settings_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "locations"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "system_settings" ADD CONSTRAINT "system_settings_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "employees"("id") ON DELETE SET NULL ON UPDATE CASCADE;
