-- AWOP-06-03-R2: retain the immutable receipt binding and result snapshot for operation replay.
ALTER TABLE "command_outbox"
  ADD COLUMN "expected_task_version" INTEGER;

ALTER TABLE "command_outbox"
  ADD COLUMN "expected_queue_version" INTEGER;

ALTER TABLE "command_outbox"
  ADD COLUMN "result_task_version" INTEGER;

ALTER TABLE "command_outbox"
  ADD COLUMN "result_queue_version" INTEGER;

ALTER TABLE "command_outbox"
  ADD COLUMN "result_lease_expires_at" TIMESTAMPTZ(3);
