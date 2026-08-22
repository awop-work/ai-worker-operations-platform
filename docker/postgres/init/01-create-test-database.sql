-- The official PostgreSQL image runs this file only when the data volume is
-- initialized for the first time. Keep the test database separate from the
-- POSTGRES_DB development database and do not put credentials in this file.
CREATE DATABASE awop_test;
