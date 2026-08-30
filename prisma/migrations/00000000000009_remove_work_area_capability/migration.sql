-- Remove the obsolete Work Area/Capability tables introduced by 00000000000008.
-- Drop child relations before the tables they reference; keep this migration
-- explicit so it does not hide unexpected schema drift with CASCADE.
DROP TABLE "capability_set_work_areas";
DROP TABLE "user_capabilities";
DROP TABLE "capability_sets";
DROP TABLE "work_areas";
