ALTER TABLE "Tenant" ADD COLUMN "whatsappRemindersEnabled" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "Appointment" ADD COLUMN "whatsappReminderSentAt" TIMESTAMPTZ(3);

CREATE INDEX "Appointment_tenantId_startsAt_status_whatsappReminderSentAt_idx"
ON "Appointment"("tenantId", "startsAt", "status", "whatsappReminderSentAt");
