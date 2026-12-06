CONTROL_PLANE_REPO := ../awop-control-plane
WEB_REPO := ../awop-web
RUNNER_REPO := ../awop-runner
PROTOCOL_REPO := ../awop-protocol
POSTGRES_COMPOSE := docker compose --env-file .env.postgres.local -f docker-compose.local-postgres.yml
POSTGRES_ENV_OVERRIDES := AWOP_POSTGRES_USER AWOP_POSTGRES_PASSWORD AWOP_POSTGRES_CONTAINER_NAME AWOP_POSTGRES_HOST_PORT AWOP_POSTGRES_VOLUME_NAME
LEGACY_CONTROL_PLANE_ENV_OVERRIDES := DATABASE_URL TEST_DATABASE_URL APP_BASE_URL AWOP_AUTH_HMAC_ENVIRONMENT CREDENTIALS_DIRECTORY AWOP_DATABASE_URL_CREDENTIAL AWOP_APPLICATION_SESSION_HMAC_CREDENTIAL AWOP_OAUTH_STATE_HMAC_CREDENTIAL AWOP_RUNNER_DEVICE_HMAC_CREDENTIAL AWOP_CONFIRMATION_CODE_HMAC_CREDENTIAL AWOP_GITHUB_OAUTH_CLIENT_ID_CREDENTIAL AWOP_GITHUB_OAUTH_CLIENT_SECRET_CREDENTIAL

.PHONY: help setup setup-legacy local-config local-https oauth-config local-test db-config db-up db-migrate db-test db-test-legacy verify dev dev-control-plane dev-control-plane-legacy dev-web

help:
	@printf '%s\n' \
	  'make setup       Prepare dependencies and local config for the current runtimes' \
	  'make setup-legacy  Install the former Control Plane and prepare its Prisma client' \
	  'make local-https Configure local HTTPS using an existing certificate and key' \
	  'make oauth-config Save a local GitHub OAuth App credential pair' \
	  'make db-config   Validate the local PostgreSQL Compose settings' \
	  'make db-up       Create the dedicated local PostgreSQL resources (after the setup gate)' \
	  'make db-migrate  Apply migrations to awop_dev' \
	  'make db-test     Run Rust Control Plane database and HTTP tests on disposable PostgreSQL' \
	  'make db-test-legacy  Reset awop_test and run the historical TypeScript tests' \
	  'make verify      Typecheck, test, lint, and build all four product repositories' \
	  'make dev         Start Control Plane and Web together'

setup:
	@test -f $(CONTROL_PLANE_REPO)/package.json -a -f $(WEB_REPO)/package.json -a -f $(RUNNER_REPO)/package.json -a -f $(PROTOCOL_REPO)/package.json || { echo 'Clone awop-control-plane, awop-web, awop-runner, and awop-protocol beside this repository, then rerun make setup.'; exit 1; }
	npm ci
	npm run local:configure
	npm ci --prefix $(PROTOCOL_REPO)
	npm ci --prefix $(WEB_REPO)
	npm ci --prefix $(RUNNER_REPO)
	cd "$(PROTOCOL_REPO)" && cargo fetch --locked
	cd "$(CONTROL_PLANE_REPO)" && cargo fetch --locked
	cd "$(RUNNER_REPO)" && cargo fetch --locked

setup-legacy: local-config
	npm ci --prefix $(CONTROL_PLANE_REPO)
	cd $(CONTROL_PLANE_REPO) && unset DATABASE_URL TEST_DATABASE_URL && npm run db:validate && npm run db:generate

local-config:
	npm run local:configure

local-https:
	npm run local:https

oauth-config:
	@cd $(CONTROL_PLANE_REPO) && zsh -e -c '\
	  if [[ -e opt/github-oauth-client-id || -L opt/github-oauth-client-id || -e opt/github-oauth-client-secret || -L opt/github-oauth-client-secret ]]; then \
	    print -u2 "OAuth credential files already exist; refusing to overwrite."; exit 1; \
	  fi; \
	  umask 077; \
	  read -r "oauth_client_id?GitHub OAuth Client ID: " || exit 1; \
	  read -r -s "oauth_client_secret?GitHub OAuth Client Secret: " || exit 1; \
	  print; \
	  if [[ -z "$$oauth_client_id" || -z "$$oauth_client_secret" ]]; then \
	    print -u2 "Both GitHub OAuth values are required."; exit 1; \
	  fi; \
	  printf "%s" "$$oauth_client_id" > opt/github-oauth-client-id; \
	  printf "%s" "$$oauth_client_secret" > opt/github-oauth-client-secret; \
	  chmod 600 opt/github-oauth-client-id opt/github-oauth-client-secret; \
	  unset oauth_client_id oauth_client_secret; \
	  print "Local GitHub OAuth credentials were saved."'

local-test:
	npm run local:test

db-config:
	@test -f .env.postgres.local || { echo '.env.postgres.local is only created for a fresh Docker setup; check the existing database configuration.'; exit 1; }
	@unset $(POSTGRES_ENV_OVERRIDES) && $(POSTGRES_COMPOSE) config --quiet

db-up:
	@test -f .env.postgres.local || { echo '.env.postgres.local is only created for a fresh Docker setup; check the existing database configuration.'; exit 1; }
	@if [ -n "$${DOCKER_HOST:-}" ] || [ -n "$${DOCKER_CONTEXT:-}" ]; then \
	  echo 'Unset DOCKER_HOST and DOCKER_CONTEXT before provisioning the local database.'; exit 1; \
	fi
	@if ! docker context inspect --format '{{.Endpoints.docker.Host}}' "$$(docker context show)" | grep -q '^unix://'; then \
	  echo 'make db-up requires a local Docker Unix socket context.'; exit 1; \
	fi
	@command -v lsof >/dev/null 2>&1 || { echo 'Cannot verify that local port 5432 is unused; install lsof before provisioning.'; exit 1; }
	@if lsof -nP -iTCP:5432 -sTCP:LISTEN >/dev/null 2>&1; then \
	  echo 'Local port 5432 is already in use; refusing to create PostgreSQL resources.'; exit 1; \
	fi
	@if [ "$$(awk -F= '$$1 == "AWOP_POSTGRES_CONTAINER_NAME" { print $$2 }' .env.postgres.local)" != "awop-local-postgres" ] || \
	   [ "$$(awk -F= '$$1 == "AWOP_POSTGRES_HOST_PORT" { print $$2 }' .env.postgres.local)" != "5432" ] || \
	   [ "$$(awk -F= '$$1 == "AWOP_POSTGRES_VOLUME_NAME" { print $$2 }' .env.postgres.local)" != "awop-local-postgres-data" ]; then \
	  echo 'Custom PostgreSQL resource names require the Local PostgreSQL provisioning procedure.'; exit 1; \
	fi
	@if docker inspect awop-local-postgres >/dev/null 2>&1; then \
	  echo 'awop-local-postgres already exists; refusing to change it. Use the existing local database.'; exit 1; \
	fi
	@if docker volume inspect awop-local-postgres-data >/dev/null 2>&1; then \
	  echo 'awop-local-postgres-data already exists; refusing to reuse or change it.'; exit 1; \
	fi
	$(MAKE) db-config
	@unset $(POSTGRES_ENV_OVERRIDES) && $(POSTGRES_COMPOSE) up -d

db-migrate: local-config
	@scripts/awop-ops local-db-migrate "$(CONTROL_PLANE_REPO)"

db-test:
	@scripts/awop-ops local-db-test "$(CONTROL_PLANE_REPO)"

db-test-legacy: local-config
	cd $(CONTROL_PLANE_REPO) && unset DATABASE_URL TEST_DATABASE_URL && npm run db:test:reset
	cd $(CONTROL_PLANE_REPO) && npm run build:repository
	cd $(CONTROL_PLANE_REPO) && unset DATABASE_URL TEST_DATABASE_URL && RUN_DATABASE_INTEGRATION=1 node --env-file=.env.local --input-type=module -e 'import { spawnSync } from "node:child_process"; const result = spawnSync("npm", ["run", "test:run"], { stdio: "inherit", env: process.env }); process.exitCode = result.status ?? 1;'

verify: local-test
	cd "$(PROTOCOL_REPO)" && cargo fmt --all -- --check && cargo clippy --workspace --all-targets --locked -- -D warnings && cargo test --locked --workspace && cargo build --release --locked && npm run typecheck && npm test
	cd "$(CONTROL_PLANE_REPO)" && unset DATABASE_URL TEST_DATABASE_URL RUN_DATABASE_INTEGRATION && npm run check
	cd $(WEB_REPO) && npm run check
	cd "$(RUNNER_REPO)" && cargo fmt --all -- --check && cargo clippy --workspace --all-targets --locked -- -D warnings && cargo test --workspace --locked -- --test-threads=1 && npm run build

dev: local-config
	@$(MAKE) -j2 dev-control-plane dev-web

dev-control-plane:
	@scripts/awop-ops local-control-plane "$(CONTROL_PLANE_REPO)"

dev-control-plane-legacy:
	cd "$(CONTROL_PLANE_REPO)" && unset $(LEGACY_CONTROL_PLANE_ENV_OVERRIDES) && ./node_modules/.bin/next dev -p 3001 --webpack --hostname 127.0.0.1

dev-web:
	npm run local:web
