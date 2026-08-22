-- CreateTable
CREATE TABLE "users" (
    "user_id" TEXT NOT NULL,
    "github_numeric_id" BIGINT NOT NULL,
    "display_name" TEXT,
    "github_account_name" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("user_id")
);

-- CreateTable
CREATE TABLE "projects" (
    "project_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_by_user_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "projects_pkey" PRIMARY KEY ("project_id")
);

-- CreateTable
CREATE TABLE "memberships" (
    "project_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "role_key" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "joined_at" TIMESTAMPTZ(3) NOT NULL,
    "left_at" TIMESTAMPTZ(3),
    "changed_by_user_id" TEXT,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "memberships_pkey" PRIMARY KEY ("project_id","user_id")
);

-- CreateTable
CREATE TABLE "repositories" (
    "repository_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "normalized_identifier" TEXT NOT NULL,
    "base_branch" TEXT NOT NULL,
    "current_commit_sha" TEXT,
    "status" TEXT NOT NULL,
    "created_by_user_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "disabled_at" TIMESTAMPTZ(3),

    CONSTRAINT "repositories_pkey" PRIMARY KEY ("repository_id")
);

-- CreateTable
CREATE TABLE "restore_generations" (
    "generation" BIGINT NOT NULL,
    "is_current" BOOLEAN NOT NULL DEFAULT false,
    "activated_at" TIMESTAMPTZ(3) NOT NULL,
    "activated_by_user_id" TEXT,
    "reason_code" TEXT NOT NULL,

    CONSTRAINT "restore_generations_pkey" PRIMARY KEY ("generation")
);

-- CreateTable
CREATE TABLE "runners" (
    "runner_id" TEXT NOT NULL,
    "owner_user_id" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "runners_pkey" PRIMARY KEY ("runner_id")
);

-- CreateTable
CREATE TABLE "runner_bindings" (
    "runner_binding_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "runner_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "changed_by_user_id" TEXT,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "runner_bindings_pkey" PRIMARY KEY ("runner_binding_id")
);

-- CreateTable
CREATE TABLE "repository_runner_bindings" (
    "repository_runner_binding_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "repository_id" TEXT NOT NULL,
    "runner_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "authorized_by_user_id" TEXT NOT NULL,
    "authorized_at" TIMESTAMPTZ(3) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "repository_runner_bindings_pkey" PRIMARY KEY ("repository_runner_binding_id")
);

-- CreateTable
CREATE TABLE "runner_sessions" (
    "runner_session_id" TEXT NOT NULL,
    "runner_id" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "status" TEXT NOT NULL,
    "connected_at" TIMESTAMPTZ(3) NOT NULL,
    "last_heartbeat_at" TIMESTAMPTZ(3) NOT NULL,
    "closed_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "runner_sessions_pkey" PRIMARY KEY ("runner_session_id")
);

-- CreateTable
CREATE TABLE "requests" (
    "request_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "requester_user_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "withdrawn_at" TIMESTAMPTZ(3),

    CONSTRAINT "requests_pkey" PRIMARY KEY ("request_id")
);

-- CreateTable
CREATE TABLE "conversation_messages" (
    "conversation_message_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "author_user_id" TEXT NOT NULL,
    "sequence" BIGINT NOT NULL,
    "message_kind" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "conversation_messages_pkey" PRIMARY KEY ("conversation_message_id")
);

-- CreateTable
CREATE TABLE "contract_roots" (
    "contract_root_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "requester_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contract_roots_pkey" PRIMARY KEY ("contract_root_id")
);

-- CreateTable
CREATE TABLE "contract_versions" (
    "contract_version_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "contract_root_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "goal" TEXT NOT NULL,
    "acceptance_criteria" JSONB NOT NULL,
    "scope" JSONB NOT NULL,
    "forbidden_scope" JSONB NOT NULL,
    "constraints" JSONB NOT NULL,
    "non_goals" JSONB NOT NULL,
    "validation_requirements" JSONB NOT NULL,
    "known_risks" JSONB NOT NULL,
    "human_gate_conditions" JSONB NOT NULL,
    "evidence_refs" JSONB NOT NULL,
    "content_digest" TEXT NOT NULL,
    "created_by_user_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contract_versions_pkey" PRIMARY KEY ("contract_version_id")
);

-- CreateTable
CREATE TABLE "contract_repositories" (
    "project_id" TEXT NOT NULL,
    "contract_version_id" TEXT NOT NULL,
    "repository_id" TEXT NOT NULL,
    "base_branch" TEXT NOT NULL,
    "base_commit_sha" TEXT,
    "scope_digest" TEXT NOT NULL,

    CONSTRAINT "contract_repositories_pkey" PRIMARY KEY ("project_id","contract_version_id","repository_id")
);

-- CreateTable
CREATE TABLE "approvals" (
    "approval_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "contract_version_id" TEXT NOT NULL,
    "requester_user_id" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "reason" TEXT,
    "decided_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "approvals_pkey" PRIMARY KEY ("approval_id")
);

-- CreateTable
CREATE TABLE "task_plans" (
    "task_plan_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "request_id" TEXT NOT NULL,
    "approved_contract_version_id" TEXT NOT NULL,
    "revision_number" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "scope" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_by_user_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "task_plans_pkey" PRIMARY KEY ("task_plan_id")
);

-- CreateTable
CREATE TABLE "task_groups" (
    "task_group_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_plan_id" TEXT NOT NULL,
    "contract_version_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "task_groups_pkey" PRIMARY KEY ("task_group_id")
);

-- CreateTable
CREATE TABLE "task_group_assignments" (
    "task_group_assignment_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_group_id" TEXT NOT NULL,
    "assignee_user_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "reserved_at" TIMESTAMPTZ(3) NOT NULL,
    "released_at" TIMESTAMPTZ(3),

    CONSTRAINT "task_group_assignments_pkey" PRIMARY KEY ("task_group_assignment_id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "task_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_plan_id" TEXT NOT NULL,
    "task_group_id" TEXT,
    "title" TEXT NOT NULL,
    "task_kind" TEXT NOT NULL,
    "display_state" TEXT NOT NULL,
    "internal_stage" TEXT,
    "scope" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_by_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "completed_at" TIMESTAMPTZ(3),

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("task_id")
);

-- CreateTable
CREATE TABLE "task_repositories" (
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "repository_id" TEXT NOT NULL,
    "base_branch" TEXT NOT NULL,
    "base_commit_sha" TEXT,
    "scope" JSONB NOT NULL,
    "scope_digest" TEXT NOT NULL,

    CONSTRAINT "task_repositories_pkey" PRIMARY KEY ("project_id","task_id","repository_id")
);

-- CreateTable
CREATE TABLE "task_dependencies" (
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "depends_on_task_id" TEXT NOT NULL,
    "dependency_kind" TEXT NOT NULL,
    "created_by_user_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "task_dependencies_pkey" PRIMARY KEY ("project_id","task_id","depends_on_task_id")
);

-- CreateTable
CREATE TABLE "task_queue_entries" (
    "queue_entry_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "queue_sequence" BIGINT NOT NULL,
    "status" TEXT NOT NULL,
    "eligible_at" TIMESTAMPTZ(3) NOT NULL,
    "enqueued_at" TIMESTAMPTZ(3) NOT NULL,
    "dequeued_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 0,
    "restore_generation" BIGINT NOT NULL,

    CONSTRAINT "task_queue_entries_pkey" PRIMARY KEY ("queue_entry_id")
);

-- CreateTable
CREATE TABLE "claims" (
    "claim_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "assignee_user_id" TEXT NOT NULL,
    "runner_id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "claimed_at" TIMESTAMPTZ(3) NOT NULL,
    "released_at" TIMESTAMPTZ(3),

    CONSTRAINT "claims_pkey" PRIMARY KEY ("claim_id")
);

-- CreateTable
CREATE TABLE "leases" (
    "lease_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "claim_id" TEXT NOT NULL,
    "runner_id" TEXT NOT NULL,
    "runner_session_id" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "status" TEXT NOT NULL,
    "acquired_at" TIMESTAMPTZ(3) NOT NULL,
    "renewed_at" TIMESTAMPTZ(3) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "released_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "leases_pkey" PRIMARY KEY ("lease_id")
);

-- CreateTable
CREATE TABLE "executions" (
    "execution_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "claim_id" TEXT NOT NULL,
    "contract_version_id" TEXT NOT NULL,
    "runner_id" TEXT NOT NULL,
    "runner_session_id" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "attempt_number" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "internal_stage" TEXT,
    "version" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMPTZ(3) NOT NULL,
    "finished_at" TIMESTAMPTZ(3),

    CONSTRAINT "executions_pkey" PRIMARY KEY ("execution_id")
);

-- CreateTable
CREATE TABLE "change_reservations" (
    "change_reservation_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "claim_id" TEXT NOT NULL,
    "repository_id" TEXT NOT NULL,
    "reservation_kind" TEXT NOT NULL,
    "range" JSONB NOT NULL,
    "base_commit_sha" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "reserved_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "released_at" TIMESTAMPTZ(3),

    CONSTRAINT "change_reservations_pkey" PRIMARY KEY ("change_reservation_id")
);

-- CreateTable
CREATE TABLE "human_gates" (
    "human_gate_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "execution_id" TEXT,
    "gate_kind" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "reason" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "opened_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closed_at" TIMESTAMPTZ(3),

    CONSTRAINT "human_gates_pkey" PRIMARY KEY ("human_gate_id")
);

-- CreateTable
CREATE TABLE "human_gate_decisions" (
    "human_gate_decision_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "human_gate_id" TEXT NOT NULL,
    "decision_sequence" BIGINT NOT NULL,
    "decided_by_user_id" TEXT NOT NULL,
    "choice" TEXT NOT NULL,
    "comment" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "human_gate_decisions_pkey" PRIMARY KEY ("human_gate_decision_id")
);

-- CreateTable
CREATE TABLE "blockers" (
    "blocker_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "execution_id" TEXT,
    "blocker_kind" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "details" JSONB NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ(3),

    CONSTRAINT "blockers_pkey" PRIMARY KEY ("blocker_id")
);

-- CreateTable
CREATE TABLE "cancel_reviews" (
    "cancel_review_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "execution_id" TEXT,
    "status" TEXT NOT NULL,
    "decision" TEXT,
    "decided_by_user_id" TEXT,
    "reason" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decided_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "cancel_reviews_pkey" PRIMARY KEY ("cancel_review_id")
);

-- CreateTable
CREATE TABLE "command_outbox" (
    "command_id" TEXT NOT NULL,
    "operation_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "runner_session_id" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "command_kind" TEXT NOT NULL,
    "schema_version" INTEGER NOT NULL,
    "payload_digest" TEXT NOT NULL,
    "safe_parameters" JSONB,
    "sequence" BIGINT NOT NULL,
    "status" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sent_at" TIMESTAMPTZ(3),
    "acknowledged_at" TIMESTAMPTZ(3),
    "version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "command_outbox_pkey" PRIMARY KEY ("command_id")
);

-- CreateTable
CREATE TABLE "operation_results" (
    "result_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "command_id" TEXT NOT NULL,
    "operation_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "runner_session_id" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "payload_digest" TEXT NOT NULL,
    "result_status" TEXT NOT NULL,
    "result_sequence" BIGINT NOT NULL,
    "safe_summary" JSONB,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "version" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "operation_results_pkey" PRIMARY KEY ("result_id")
);

-- CreateTable
CREATE TABLE "execution_events" (
    "execution_event_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "event_sequence" BIGINT NOT NULL,
    "event_kind" TEXT NOT NULL,
    "operation_id" TEXT,
    "restore_generation" BIGINT NOT NULL,
    "payload_digest" TEXT NOT NULL,
    "safe_summary" JSONB,
    "occurred_at" TIMESTAMPTZ(3) NOT NULL,
    "received_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "execution_events_pkey" PRIMARY KEY ("execution_event_id")
);

-- CreateTable
CREATE TABLE "checkpoint_metadata" (
    "checkpoint_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "execution_id" TEXT NOT NULL,
    "runner_id" TEXT NOT NULL,
    "runner_session_id" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "repository_id" TEXT NOT NULL,
    "base_commit_sha" TEXT NOT NULL,
    "branch_name" TEXT NOT NULL,
    "checkpoint_digest" TEXT NOT NULL,
    "worktree_state_digest" TEXT NOT NULL,
    "completed_operation_sequence" BIGINT NOT NULL,
    "status" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "verified_at" TIMESTAMPTZ(3),

    CONSTRAINT "checkpoint_metadata_pkey" PRIMARY KEY ("checkpoint_id")
);

-- CreateTable
CREATE TABLE "map_versions" (
    "map_version_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "repository_id" TEXT NOT NULL,
    "version_number" INTEGER NOT NULL,
    "map_kind" TEXT NOT NULL,
    "base_commit_sha" TEXT NOT NULL,
    "source_digest" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "created_by_runner_id" TEXT,
    "restore_generation" BIGINT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "map_versions_pkey" PRIMARY KEY ("map_version_id")
);

-- CreateTable
CREATE TABLE "artifact_metadata" (
    "artifact_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "execution_id" TEXT,
    "artifact_kind" TEXT NOT NULL,
    "content_digest" TEXT NOT NULL,
    "media_type" TEXT NOT NULL,
    "byte_size" BIGINT NOT NULL,
    "scan_status" TEXT NOT NULL,
    "publication_scope" TEXT NOT NULL,
    "body_state" TEXT NOT NULL,
    "created_by_user_id" TEXT,
    "restore_generation" BIGINT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "published_at" TIMESTAMPTZ(3),

    CONSTRAINT "artifact_metadata_pkey" PRIMARY KEY ("artifact_id")
);

-- CreateTable
CREATE TABLE "evidence" (
    "evidence_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "task_id" TEXT NOT NULL,
    "execution_id" TEXT,
    "contract_version_id" TEXT,
    "artifact_id" TEXT,
    "map_version_id" TEXT,
    "evidence_kind" TEXT NOT NULL,
    "source_kind" TEXT NOT NULL,
    "content_digest" TEXT NOT NULL,
    "safe_summary" JSONB NOT NULL,
    "status" TEXT NOT NULL,
    "restore_generation" BIGINT NOT NULL,
    "created_by_user_id" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidence_pkey" PRIMARY KEY ("evidence_id")
);

-- CreateTable
CREATE TABLE "audit_events" (
    "audit_event_id" TEXT NOT NULL,
    "project_id" TEXT NOT NULL,
    "sequence" BIGINT NOT NULL,
    "actor_kind" TEXT NOT NULL,
    "actor_id" TEXT,
    "subject_kind" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "task_id" TEXT,
    "execution_id" TEXT,
    "operation_id" TEXT,
    "event_kind" TEXT NOT NULL,
    "outcome" TEXT NOT NULL,
    "payload_digest" TEXT NOT NULL,
    "safe_metadata" JSONB,
    "restore_generation" BIGINT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_events_pkey" PRIMARY KEY ("audit_event_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_github_numeric_id_key" ON "users"("github_numeric_id");

-- CreateIndex
CREATE INDEX "projects_created_by_user_id_created_at_idx" ON "projects"("created_by_user_id", "created_at");

-- CreateIndex
CREATE INDEX "memberships_user_id_status_project_id_idx" ON "memberships"("user_id", "status", "project_id");

-- CreateIndex
CREATE INDEX "memberships_project_id_status_idx" ON "memberships"("project_id", "status");

-- CreateIndex
CREATE INDEX "repositories_project_id_status_updated_at_idx" ON "repositories"("project_id", "status", "updated_at");

-- CreateIndex
CREATE UNIQUE INDEX "repositories_project_id_repository_id_key" ON "repositories"("project_id", "repository_id");

-- CreateIndex
CREATE UNIQUE INDEX "repositories_project_id_normalized_identifier_key" ON "repositories"("project_id", "normalized_identifier");

-- CreateIndex
CREATE INDEX "runners_owner_user_id_status_idx" ON "runners"("owner_user_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "runner_bindings_project_id_runner_binding_id_key" ON "runner_bindings"("project_id", "runner_binding_id");

-- CreateIndex
CREATE UNIQUE INDEX "runner_bindings_project_id_runner_id_key" ON "runner_bindings"("project_id", "runner_id");

-- CreateIndex
CREATE UNIQUE INDEX "repository_runner_bindings_project_id_repository_runner_bin_key" ON "repository_runner_bindings"("project_id", "repository_runner_binding_id");

-- CreateIndex
CREATE UNIQUE INDEX "repository_runner_bindings_project_id_repository_id_runner__key" ON "repository_runner_bindings"("project_id", "repository_id", "runner_id");

-- CreateIndex
CREATE INDEX "runner_sessions_runner_id_status_idx" ON "runner_sessions"("runner_id", "status");

-- CreateIndex
CREATE INDEX "runner_sessions_restore_generation_status_idx" ON "runner_sessions"("restore_generation", "status");

-- CreateIndex
CREATE INDEX "requests_project_id_status_created_at_idx" ON "requests"("project_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "requests_project_id_requester_user_id_created_at_idx" ON "requests"("project_id", "requester_user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "requests_project_id_request_id_key" ON "requests"("project_id", "request_id");

-- CreateIndex
CREATE UNIQUE INDEX "conversation_messages_project_id_conversation_message_id_key" ON "conversation_messages"("project_id", "conversation_message_id");

-- CreateIndex
CREATE UNIQUE INDEX "conversation_messages_project_id_request_id_sequence_key" ON "conversation_messages"("project_id", "request_id", "sequence");

-- CreateIndex
CREATE UNIQUE INDEX "contract_roots_project_id_contract_root_id_key" ON "contract_roots"("project_id", "contract_root_id");

-- CreateIndex
CREATE UNIQUE INDEX "contract_roots_project_id_request_id_key" ON "contract_roots"("project_id", "request_id");

-- CreateIndex
CREATE UNIQUE INDEX "contract_versions_project_id_contract_version_id_key" ON "contract_versions"("project_id", "contract_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "contract_versions_project_id_contract_root_id_version_numbe_key" ON "contract_versions"("project_id", "contract_root_id", "version_number");

-- CreateIndex
CREATE UNIQUE INDEX "approvals_project_id_approval_id_key" ON "approvals"("project_id", "approval_id");

-- CreateIndex
CREATE UNIQUE INDEX "task_plans_project_id_task_plan_id_key" ON "task_plans"("project_id", "task_plan_id");

-- CreateIndex
CREATE UNIQUE INDEX "task_plans_project_id_request_id_revision_number_key" ON "task_plans"("project_id", "request_id", "revision_number");

-- CreateIndex
CREATE UNIQUE INDEX "task_groups_project_id_task_group_id_key" ON "task_groups"("project_id", "task_group_id");

-- CreateIndex
CREATE UNIQUE INDEX "task_group_assignments_project_id_task_group_assignment_id_key" ON "task_group_assignments"("project_id", "task_group_assignment_id");

-- CreateIndex
CREATE INDEX "tasks_project_id_display_state_created_at_idx" ON "tasks"("project_id", "display_state", "created_at");

-- CreateIndex
CREATE INDEX "tasks_project_id_task_plan_id_display_state_idx" ON "tasks"("project_id", "task_plan_id", "display_state");

-- CreateIndex
CREATE UNIQUE INDEX "tasks_project_id_task_id_key" ON "tasks"("project_id", "task_id");

-- CreateIndex
CREATE INDEX "task_dependencies_project_id_depends_on_task_id_idx" ON "task_dependencies"("project_id", "depends_on_task_id");

-- CreateIndex
CREATE INDEX "task_dependencies_project_id_task_id_idx" ON "task_dependencies"("project_id", "task_id");

-- CreateIndex
CREATE UNIQUE INDEX "task_queue_entries_project_id_queue_entry_id_key" ON "task_queue_entries"("project_id", "queue_entry_id");

-- CreateIndex
CREATE UNIQUE INDEX "task_queue_entries_project_id_queue_sequence_key" ON "task_queue_entries"("project_id", "queue_sequence");

-- CreateIndex
CREATE UNIQUE INDEX "claims_project_id_claim_id_key" ON "claims"("project_id", "claim_id");

-- CreateIndex
CREATE UNIQUE INDEX "leases_project_id_lease_id_key" ON "leases"("project_id", "lease_id");

-- CreateIndex
CREATE UNIQUE INDEX "executions_project_id_execution_id_key" ON "executions"("project_id", "execution_id");

-- CreateIndex
CREATE UNIQUE INDEX "executions_project_id_claim_id_attempt_number_key" ON "executions"("project_id", "claim_id", "attempt_number");

-- CreateIndex
CREATE UNIQUE INDEX "change_reservations_project_id_change_reservation_id_key" ON "change_reservations"("project_id", "change_reservation_id");

-- CreateIndex
CREATE UNIQUE INDEX "human_gates_project_id_human_gate_id_key" ON "human_gates"("project_id", "human_gate_id");

-- CreateIndex
CREATE UNIQUE INDEX "human_gate_decisions_project_id_human_gate_decision_id_key" ON "human_gate_decisions"("project_id", "human_gate_decision_id");

-- CreateIndex
CREATE UNIQUE INDEX "human_gate_decisions_project_id_human_gate_id_decision_sequ_key" ON "human_gate_decisions"("project_id", "human_gate_id", "decision_sequence");

-- CreateIndex
CREATE INDEX "blockers_project_id_task_id_status_idx" ON "blockers"("project_id", "task_id", "status");

-- CreateIndex
CREATE INDEX "blockers_project_id_status_created_at_idx" ON "blockers"("project_id", "status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "blockers_project_id_blocker_id_key" ON "blockers"("project_id", "blocker_id");

-- CreateIndex
CREATE UNIQUE INDEX "cancel_reviews_project_id_cancel_review_id_key" ON "cancel_reviews"("project_id", "cancel_review_id");

-- CreateIndex
CREATE INDEX "command_outbox_project_id_status_created_at_idx" ON "command_outbox"("project_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "command_outbox_runner_session_id_status_idx" ON "command_outbox"("runner_session_id", "status");

-- CreateIndex
CREATE INDEX "command_outbox_restore_generation_status_idx" ON "command_outbox"("restore_generation", "status");

-- CreateIndex
CREATE UNIQUE INDEX "command_outbox_project_id_command_id_key" ON "command_outbox"("project_id", "command_id");

-- CreateIndex
CREATE UNIQUE INDEX "command_outbox_project_id_operation_id_key" ON "command_outbox"("project_id", "operation_id");

-- CreateIndex
CREATE UNIQUE INDEX "command_outbox_project_id_execution_id_sequence_key" ON "command_outbox"("project_id", "execution_id", "sequence");

-- CreateIndex
CREATE UNIQUE INDEX "operation_results_project_id_result_id_key" ON "operation_results"("project_id", "result_id");

-- CreateIndex
CREATE UNIQUE INDEX "operation_results_project_id_command_id_result_sequence_key" ON "operation_results"("project_id", "command_id", "result_sequence");

-- CreateIndex
CREATE INDEX "execution_events_project_id_event_kind_received_at_idx" ON "execution_events"("project_id", "event_kind", "received_at");

-- CreateIndex
CREATE UNIQUE INDEX "execution_events_project_id_execution_event_id_key" ON "execution_events"("project_id", "execution_event_id");

-- CreateIndex
CREATE UNIQUE INDEX "execution_events_project_id_execution_id_event_sequence_key" ON "execution_events"("project_id", "execution_id", "event_sequence");

-- CreateIndex
CREATE UNIQUE INDEX "checkpoint_metadata_project_id_checkpoint_id_key" ON "checkpoint_metadata"("project_id", "checkpoint_id");

-- CreateIndex
CREATE UNIQUE INDEX "map_versions_project_id_map_version_id_key" ON "map_versions"("project_id", "map_version_id");

-- CreateIndex
CREATE UNIQUE INDEX "map_versions_project_id_repository_id_version_number_map_ki_key" ON "map_versions"("project_id", "repository_id", "version_number", "map_kind");

-- CreateIndex
CREATE INDEX "artifact_metadata_project_id_task_id_created_at_idx" ON "artifact_metadata"("project_id", "task_id", "created_at");

-- CreateIndex
CREATE INDEX "artifact_metadata_project_id_scan_status_created_at_idx" ON "artifact_metadata"("project_id", "scan_status", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "artifact_metadata_project_id_artifact_id_key" ON "artifact_metadata"("project_id", "artifact_id");

-- CreateIndex
CREATE INDEX "evidence_project_id_task_id_evidence_kind_created_at_idx" ON "evidence"("project_id", "task_id", "evidence_kind", "created_at");

-- CreateIndex
CREATE INDEX "evidence_project_id_status_idx" ON "evidence"("project_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "evidence_project_id_evidence_id_key" ON "evidence"("project_id", "evidence_id");

-- CreateIndex
CREATE INDEX "audit_events_project_id_subject_kind_subject_id_created_at_idx" ON "audit_events"("project_id", "subject_kind", "subject_id", "created_at");

-- CreateIndex
CREATE INDEX "audit_events_project_id_event_kind_created_at_idx" ON "audit_events"("project_id", "event_kind", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "audit_events_project_id_audit_event_id_key" ON "audit_events"("project_id", "audit_event_id");

-- CreateIndex
CREATE UNIQUE INDEX "audit_events_project_id_sequence_key" ON "audit_events"("project_id", "sequence");

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_changed_by_user_id_fkey" FOREIGN KEY ("changed_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repositories" ADD CONSTRAINT "repositories_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repositories" ADD CONSTRAINT "repositories_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "restore_generations" ADD CONSTRAINT "restore_generations_activated_by_user_id_fkey" FOREIGN KEY ("activated_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "runners" ADD CONSTRAINT "runners_owner_user_id_fkey" FOREIGN KEY ("owner_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "runner_bindings" ADD CONSTRAINT "runner_bindings_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "runner_bindings" ADD CONSTRAINT "runner_bindings_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("runner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "runner_bindings" ADD CONSTRAINT "runner_bindings_changed_by_user_id_fkey" FOREIGN KEY ("changed_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repository_runner_bindings" ADD CONSTRAINT "repository_runner_bindings_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repository_runner_bindings" ADD CONSTRAINT "repository_runner_bindings_project_id_repository_id_fkey" FOREIGN KEY ("project_id", "repository_id") REFERENCES "repositories"("project_id", "repository_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repository_runner_bindings" ADD CONSTRAINT "repository_runner_bindings_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("runner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "repository_runner_bindings" ADD CONSTRAINT "repository_runner_bindings_authorized_by_user_id_fkey" FOREIGN KEY ("authorized_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "runner_sessions" ADD CONSTRAINT "runner_sessions_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("runner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "runner_sessions" ADD CONSTRAINT "runner_sessions_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requests" ADD CONSTRAINT "requests_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "requests" ADD CONSTRAINT "requests_requester_user_id_fkey" FOREIGN KEY ("requester_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_messages" ADD CONSTRAINT "conversation_messages_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_messages" ADD CONSTRAINT "conversation_messages_project_id_request_id_fkey" FOREIGN KEY ("project_id", "request_id") REFERENCES "requests"("project_id", "request_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversation_messages" ADD CONSTRAINT "conversation_messages_author_user_id_fkey" FOREIGN KEY ("author_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_roots" ADD CONSTRAINT "contract_roots_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_roots" ADD CONSTRAINT "contract_roots_project_id_request_id_fkey" FOREIGN KEY ("project_id", "request_id") REFERENCES "requests"("project_id", "request_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_roots" ADD CONSTRAINT "contract_roots_requester_user_id_fkey" FOREIGN KEY ("requester_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_versions" ADD CONSTRAINT "contract_versions_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_versions" ADD CONSTRAINT "contract_versions_project_id_contract_root_id_fkey" FOREIGN KEY ("project_id", "contract_root_id") REFERENCES "contract_roots"("project_id", "contract_root_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_versions" ADD CONSTRAINT "contract_versions_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_repositories" ADD CONSTRAINT "contract_repositories_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_repositories" ADD CONSTRAINT "contract_repositories_project_id_contract_version_id_fkey" FOREIGN KEY ("project_id", "contract_version_id") REFERENCES "contract_versions"("project_id", "contract_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "contract_repositories" ADD CONSTRAINT "contract_repositories_project_id_repository_id_fkey" FOREIGN KEY ("project_id", "repository_id") REFERENCES "repositories"("project_id", "repository_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approvals" ADD CONSTRAINT "approvals_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approvals" ADD CONSTRAINT "approvals_project_id_contract_version_id_fkey" FOREIGN KEY ("project_id", "contract_version_id") REFERENCES "contract_versions"("project_id", "contract_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "approvals" ADD CONSTRAINT "approvals_requester_user_id_fkey" FOREIGN KEY ("requester_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_plans" ADD CONSTRAINT "task_plans_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_plans" ADD CONSTRAINT "task_plans_project_id_request_id_fkey" FOREIGN KEY ("project_id", "request_id") REFERENCES "requests"("project_id", "request_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_plans" ADD CONSTRAINT "task_plans_project_id_approved_contract_version_id_fkey" FOREIGN KEY ("project_id", "approved_contract_version_id") REFERENCES "contract_versions"("project_id", "contract_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_plans" ADD CONSTRAINT "task_plans_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_groups" ADD CONSTRAINT "task_groups_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_groups" ADD CONSTRAINT "task_groups_project_id_task_plan_id_fkey" FOREIGN KEY ("project_id", "task_plan_id") REFERENCES "task_plans"("project_id", "task_plan_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_groups" ADD CONSTRAINT "task_groups_project_id_contract_version_id_fkey" FOREIGN KEY ("project_id", "contract_version_id") REFERENCES "contract_versions"("project_id", "contract_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_group_assignments" ADD CONSTRAINT "task_group_assignments_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_group_assignments" ADD CONSTRAINT "task_group_assignments_project_id_task_group_id_fkey" FOREIGN KEY ("project_id", "task_group_id") REFERENCES "task_groups"("project_id", "task_group_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_group_assignments" ADD CONSTRAINT "task_group_assignments_assignee_user_id_fkey" FOREIGN KEY ("assignee_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_project_id_task_plan_id_fkey" FOREIGN KEY ("project_id", "task_plan_id") REFERENCES "task_plans"("project_id", "task_plan_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_project_id_task_group_id_fkey" FOREIGN KEY ("project_id", "task_group_id") REFERENCES "task_groups"("project_id", "task_group_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_repositories" ADD CONSTRAINT "task_repositories_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_repositories" ADD CONSTRAINT "task_repositories_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_repositories" ADD CONSTRAINT "task_repositories_project_id_repository_id_fkey" FOREIGN KEY ("project_id", "repository_id") REFERENCES "repositories"("project_id", "repository_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_dependencies" ADD CONSTRAINT "task_dependencies_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_dependencies" ADD CONSTRAINT "task_dependencies_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_dependencies" ADD CONSTRAINT "task_dependencies_project_id_depends_on_task_id_fkey" FOREIGN KEY ("project_id", "depends_on_task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_dependencies" ADD CONSTRAINT "task_dependencies_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_queue_entries" ADD CONSTRAINT "task_queue_entries_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_queue_entries" ADD CONSTRAINT "task_queue_entries_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_queue_entries" ADD CONSTRAINT "task_queue_entries_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claims" ADD CONSTRAINT "claims_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claims" ADD CONSTRAINT "claims_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claims" ADD CONSTRAINT "claims_assignee_user_id_fkey" FOREIGN KEY ("assignee_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claims" ADD CONSTRAINT "claims_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("runner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "claims" ADD CONSTRAINT "claims_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_project_id_claim_id_fkey" FOREIGN KEY ("project_id", "claim_id") REFERENCES "claims"("project_id", "claim_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("runner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_runner_session_id_fkey" FOREIGN KEY ("runner_session_id") REFERENCES "runner_sessions"("runner_session_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leases" ADD CONSTRAINT "leases_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "executions" ADD CONSTRAINT "executions_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "executions" ADD CONSTRAINT "executions_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "executions" ADD CONSTRAINT "executions_project_id_claim_id_fkey" FOREIGN KEY ("project_id", "claim_id") REFERENCES "claims"("project_id", "claim_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "executions" ADD CONSTRAINT "executions_project_id_contract_version_id_fkey" FOREIGN KEY ("project_id", "contract_version_id") REFERENCES "contract_versions"("project_id", "contract_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "executions" ADD CONSTRAINT "executions_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("runner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "executions" ADD CONSTRAINT "executions_runner_session_id_fkey" FOREIGN KEY ("runner_session_id") REFERENCES "runner_sessions"("runner_session_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "executions" ADD CONSTRAINT "executions_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "change_reservations" ADD CONSTRAINT "change_reservations_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "change_reservations" ADD CONSTRAINT "change_reservations_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "change_reservations" ADD CONSTRAINT "change_reservations_project_id_claim_id_fkey" FOREIGN KEY ("project_id", "claim_id") REFERENCES "claims"("project_id", "claim_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "change_reservations" ADD CONSTRAINT "change_reservations_project_id_repository_id_fkey" FOREIGN KEY ("project_id", "repository_id") REFERENCES "repositories"("project_id", "repository_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "human_gates" ADD CONSTRAINT "human_gates_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "human_gates" ADD CONSTRAINT "human_gates_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "human_gates" ADD CONSTRAINT "human_gates_project_id_execution_id_fkey" FOREIGN KEY ("project_id", "execution_id") REFERENCES "executions"("project_id", "execution_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "human_gate_decisions" ADD CONSTRAINT "human_gate_decisions_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "human_gate_decisions" ADD CONSTRAINT "human_gate_decisions_project_id_human_gate_id_fkey" FOREIGN KEY ("project_id", "human_gate_id") REFERENCES "human_gates"("project_id", "human_gate_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "human_gate_decisions" ADD CONSTRAINT "human_gate_decisions_decided_by_user_id_fkey" FOREIGN KEY ("decided_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blockers" ADD CONSTRAINT "blockers_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blockers" ADD CONSTRAINT "blockers_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "blockers" ADD CONSTRAINT "blockers_project_id_execution_id_fkey" FOREIGN KEY ("project_id", "execution_id") REFERENCES "executions"("project_id", "execution_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cancel_reviews" ADD CONSTRAINT "cancel_reviews_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cancel_reviews" ADD CONSTRAINT "cancel_reviews_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cancel_reviews" ADD CONSTRAINT "cancel_reviews_project_id_execution_id_fkey" FOREIGN KEY ("project_id", "execution_id") REFERENCES "executions"("project_id", "execution_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cancel_reviews" ADD CONSTRAINT "cancel_reviews_decided_by_user_id_fkey" FOREIGN KEY ("decided_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "command_outbox" ADD CONSTRAINT "command_outbox_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "command_outbox" ADD CONSTRAINT "command_outbox_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "command_outbox" ADD CONSTRAINT "command_outbox_project_id_execution_id_fkey" FOREIGN KEY ("project_id", "execution_id") REFERENCES "executions"("project_id", "execution_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "command_outbox" ADD CONSTRAINT "command_outbox_runner_session_id_fkey" FOREIGN KEY ("runner_session_id") REFERENCES "runner_sessions"("runner_session_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "command_outbox" ADD CONSTRAINT "command_outbox_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_results" ADD CONSTRAINT "operation_results_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_results" ADD CONSTRAINT "operation_results_project_id_command_id_fkey" FOREIGN KEY ("project_id", "command_id") REFERENCES "command_outbox"("project_id", "command_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_results" ADD CONSTRAINT "operation_results_project_id_execution_id_fkey" FOREIGN KEY ("project_id", "execution_id") REFERENCES "executions"("project_id", "execution_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_results" ADD CONSTRAINT "operation_results_runner_session_id_fkey" FOREIGN KEY ("runner_session_id") REFERENCES "runner_sessions"("runner_session_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "operation_results" ADD CONSTRAINT "operation_results_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "execution_events" ADD CONSTRAINT "execution_events_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "execution_events" ADD CONSTRAINT "execution_events_project_id_execution_id_fkey" FOREIGN KEY ("project_id", "execution_id") REFERENCES "executions"("project_id", "execution_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "execution_events" ADD CONSTRAINT "execution_events_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkpoint_metadata" ADD CONSTRAINT "checkpoint_metadata_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkpoint_metadata" ADD CONSTRAINT "checkpoint_metadata_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkpoint_metadata" ADD CONSTRAINT "checkpoint_metadata_project_id_execution_id_fkey" FOREIGN KEY ("project_id", "execution_id") REFERENCES "executions"("project_id", "execution_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkpoint_metadata" ADD CONSTRAINT "checkpoint_metadata_runner_id_fkey" FOREIGN KEY ("runner_id") REFERENCES "runners"("runner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkpoint_metadata" ADD CONSTRAINT "checkpoint_metadata_runner_session_id_fkey" FOREIGN KEY ("runner_session_id") REFERENCES "runner_sessions"("runner_session_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkpoint_metadata" ADD CONSTRAINT "checkpoint_metadata_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "checkpoint_metadata" ADD CONSTRAINT "checkpoint_metadata_project_id_repository_id_fkey" FOREIGN KEY ("project_id", "repository_id") REFERENCES "repositories"("project_id", "repository_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "map_versions" ADD CONSTRAINT "map_versions_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "map_versions" ADD CONSTRAINT "map_versions_project_id_repository_id_fkey" FOREIGN KEY ("project_id", "repository_id") REFERENCES "repositories"("project_id", "repository_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "map_versions" ADD CONSTRAINT "map_versions_created_by_runner_id_fkey" FOREIGN KEY ("created_by_runner_id") REFERENCES "runners"("runner_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "map_versions" ADD CONSTRAINT "map_versions_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artifact_metadata" ADD CONSTRAINT "artifact_metadata_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artifact_metadata" ADD CONSTRAINT "artifact_metadata_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artifact_metadata" ADD CONSTRAINT "artifact_metadata_project_id_execution_id_fkey" FOREIGN KEY ("project_id", "execution_id") REFERENCES "executions"("project_id", "execution_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artifact_metadata" ADD CONSTRAINT "artifact_metadata_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "artifact_metadata" ADD CONSTRAINT "artifact_metadata_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_project_id_execution_id_fkey" FOREIGN KEY ("project_id", "execution_id") REFERENCES "executions"("project_id", "execution_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_project_id_contract_version_id_fkey" FOREIGN KEY ("project_id", "contract_version_id") REFERENCES "contract_versions"("project_id", "contract_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_project_id_artifact_id_fkey" FOREIGN KEY ("project_id", "artifact_id") REFERENCES "artifact_metadata"("project_id", "artifact_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_project_id_map_version_id_fkey" FOREIGN KEY ("project_id", "map_version_id") REFERENCES "map_versions"("project_id", "map_version_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_created_by_user_id_fkey" FOREIGN KEY ("created_by_user_id") REFERENCES "users"("user_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("project_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_project_id_task_id_fkey" FOREIGN KEY ("project_id", "task_id") REFERENCES "tasks"("project_id", "task_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_project_id_execution_id_fkey" FOREIGN KEY ("project_id", "execution_id") REFERENCES "executions"("project_id", "execution_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_restore_generation_fkey" FOREIGN KEY ("restore_generation") REFERENCES "restore_generations"("generation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AWOP table-definition checks.  Values remain text so the application can
-- evolve state machines without introducing a second enum source of truth.
ALTER TABLE "users"
  ADD CONSTRAINT "users_github_numeric_id_nonnegative" CHECK ("github_numeric_id" >= 0),
  ADD CONSTRAINT "users_version_nonnegative" CHECK ("version" >= 0),
  ADD CONSTRAINT "users_github_account_name_nonempty" CHECK (length(btrim("github_account_name")) > 0);

ALTER TABLE "projects"
  ADD CONSTRAINT "projects_name_nonempty" CHECK (length(btrim("name")) > 0),
  ADD CONSTRAINT "projects_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "memberships"
  ADD CONSTRAINT "memberships_role_key_check" CHECK ("role_key" IN ('PROJECT_ADMIN', 'MEMBER', 'VIEWER')),
  ADD CONSTRAINT "memberships_status_check" CHECK ("status" IN ('ACTIVE', 'LEFT', 'REVOKED')),
  ADD CONSTRAINT "memberships_left_at_check" CHECK (("status" = 'ACTIVE' AND "left_at" IS NULL) OR ("status" <> 'ACTIVE' AND "left_at" IS NOT NULL)),
  ADD CONSTRAINT "memberships_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "repositories"
  ADD CONSTRAINT "repositories_identifier_nonempty" CHECK (length(btrim("normalized_identifier")) > 0),
  ADD CONSTRAINT "repositories_base_branch_nonempty" CHECK (length(btrim("base_branch")) > 0),
  ADD CONSTRAINT "repositories_current_commit_sha_nonempty" CHECK ("current_commit_sha" IS NULL OR length(btrim("current_commit_sha")) > 0),
  ADD CONSTRAINT "repositories_status_check" CHECK ("status" IN ('ACTIVE', 'DISABLED')),
  ADD CONSTRAINT "repositories_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "restore_generations"
  ADD CONSTRAINT "restore_generations_generation_nonnegative" CHECK ("generation" >= 0),
  ADD CONSTRAINT "restore_generations_reason_code_nonempty" CHECK (length(btrim("reason_code")) > 0);

ALTER TABLE "runners"
  ADD CONSTRAINT "runners_display_name_nonempty" CHECK (length(btrim("display_name")) > 0),
  ADD CONSTRAINT "runners_platform_check" CHECK ("platform" = 'MACOS'),
  ADD CONSTRAINT "runners_status_check" CHECK ("status" IN ('PAUSED', 'AVAILABLE', 'OFFLINE', 'REVOKED')),
  ADD CONSTRAINT "runners_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "runner_bindings"
  ADD CONSTRAINT "runner_bindings_status_check" CHECK ("status" IN ('ACTIVE', 'REVOKED')),
  ADD CONSTRAINT "runner_bindings_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "repository_runner_bindings"
  ADD CONSTRAINT "repository_runner_bindings_status_check" CHECK ("status" IN ('ALLOWED', 'REVOKED')),
  ADD CONSTRAINT "repository_runner_bindings_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "runner_sessions"
  ADD CONSTRAINT "runner_sessions_status_check" CHECK ("status" IN ('CONNECTED', 'OFFLINE', 'CLOSED', 'INVALIDATED')),
  ADD CONSTRAINT "runner_sessions_version_nonnegative" CHECK ("version" >= 0),
  ADD CONSTRAINT "runner_sessions_closed_at_check" CHECK (("status" IN ('CONNECTED', 'OFFLINE') AND "closed_at" IS NULL) OR ("status" IN ('CLOSED', 'INVALIDATED') AND "closed_at" IS NOT NULL));

ALTER TABLE "requests"
  ADD CONSTRAINT "requests_status_check" CHECK ("status" IN ('REQUEST_INTAKE', 'CLARIFYING', 'CONTRACT_DRAFT', 'AWAITING_REQUESTER_APPROVAL', 'APPROVED')),
  ADD CONSTRAINT "requests_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "conversation_messages"
  ADD CONSTRAINT "conversation_messages_sequence_nonnegative" CHECK ("sequence" >= 0),
  ADD CONSTRAINT "conversation_messages_kind_check" CHECK ("message_kind" IN ('QUESTION', 'ANSWER')),
  ADD CONSTRAINT "conversation_messages_body_nonempty" CHECK (length(btrim("body")) > 0);

ALTER TABLE "contract_versions"
  ADD CONSTRAINT "contract_versions_version_number_positive" CHECK ("version_number" >= 1),
  ADD CONSTRAINT "contract_versions_goal_nonempty" CHECK (length(btrim("goal")) > 0),
  ADD CONSTRAINT "contract_versions_acceptance_criteria_json_check" CHECK (jsonb_typeof("acceptance_criteria") IN ('object', 'array')),
  ADD CONSTRAINT "contract_versions_scope_json_check" CHECK (jsonb_typeof("scope") IN ('object', 'array')),
  ADD CONSTRAINT "contract_versions_forbidden_scope_json_check" CHECK (jsonb_typeof("forbidden_scope") IN ('object', 'array')),
  ADD CONSTRAINT "contract_versions_constraints_json_check" CHECK (jsonb_typeof("constraints") IN ('object', 'array')),
  ADD CONSTRAINT "contract_versions_non_goals_json_check" CHECK (jsonb_typeof("non_goals") IN ('object', 'array')),
  ADD CONSTRAINT "contract_versions_validation_requirements_json_check" CHECK (jsonb_typeof("validation_requirements") IN ('object', 'array')),
  ADD CONSTRAINT "contract_versions_known_risks_json_check" CHECK (jsonb_typeof("known_risks") IN ('object', 'array')),
  ADD CONSTRAINT "contract_versions_human_gate_conditions_json_check" CHECK (jsonb_typeof("human_gate_conditions") IN ('object', 'array')),
  ADD CONSTRAINT "contract_versions_evidence_refs_array_check" CHECK (jsonb_typeof("evidence_refs") = 'array'),
  ADD CONSTRAINT "contract_versions_content_digest_nonempty" CHECK (length(btrim("content_digest")) > 0);

ALTER TABLE "contract_repositories"
  ADD CONSTRAINT "contract_repositories_base_branch_nonempty" CHECK (length(btrim("base_branch")) > 0),
  ADD CONSTRAINT "contract_repositories_base_commit_sha_nonempty" CHECK ("base_commit_sha" IS NULL OR length(btrim("base_commit_sha")) > 0),
  ADD CONSTRAINT "contract_repositories_scope_digest_nonempty" CHECK (length(btrim("scope_digest")) > 0);

ALTER TABLE "approvals"
  ADD CONSTRAINT "approvals_decision_check" CHECK ("decision" IN ('APPROVED', 'REJECTED', 'RETURNED'));

ALTER TABLE "task_plans"
  ADD CONSTRAINT "task_plans_revision_number_positive" CHECK ("revision_number" >= 1),
  ADD CONSTRAINT "task_plans_status_check" CHECK ("status" IN ('PLANNING', 'READY', 'SUPERSEDED')),
  ADD CONSTRAINT "task_plans_scope_json_check" CHECK (jsonb_typeof("scope") IN ('object', 'array')),
  ADD CONSTRAINT "task_plans_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "task_groups"
  ADD CONSTRAINT "task_groups_status_check" CHECK ("status" IN ('PLANNED', 'READY', 'CANCELED', 'COMPLETED')),
  ADD CONSTRAINT "task_groups_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "task_group_assignments"
  ADD CONSTRAINT "task_group_assignments_status_check" CHECK ("status" IN ('RESERVED', 'RELEASED')),
  ADD CONSTRAINT "task_group_assignments_released_at_check" CHECK (("status" = 'RESERVED' AND "released_at" IS NULL) OR ("status" = 'RELEASED' AND "released_at" IS NOT NULL));

ALTER TABLE "tasks"
  ADD CONSTRAINT "tasks_title_nonempty" CHECK (length(btrim("title")) > 0),
  ADD CONSTRAINT "tasks_task_kind_check" CHECK ("task_kind" IN ('EXPLORE', 'IMPLEMENT', 'VERIFY', 'EVALUATE', 'FINALIZE')),
  ADD CONSTRAINT "tasks_display_state_check" CHECK ("display_state" IN ('READY', 'IN_PROGRESS', 'WAITING', 'REVIEW', 'CANCELING', 'DONE', 'CANCELED')),
  ADD CONSTRAINT "tasks_internal_stage_check" CHECK ("internal_stage" IS NULL OR "internal_stage" IN ('SUPERVISING', 'EXPLORING', 'IMPLEMENTING', 'VERIFYING', 'REVIEWING', 'INTEGRATING')),
  ADD CONSTRAINT "tasks_scope_json_check" CHECK (jsonb_typeof("scope") IN ('object', 'array')),
  ADD CONSTRAINT "tasks_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "task_repositories"
  ADD CONSTRAINT "task_repositories_base_branch_nonempty" CHECK (length(btrim("base_branch")) > 0),
  ADD CONSTRAINT "task_repositories_scope_json_check" CHECK (jsonb_typeof("scope") IN ('object', 'array')),
  ADD CONSTRAINT "task_repositories_scope_digest_nonempty" CHECK (length(btrim("scope_digest")) > 0),
  ADD CONSTRAINT "task_repositories_base_commit_sha_nonempty" CHECK ("base_commit_sha" IS NULL OR length(btrim("base_commit_sha")) > 0);

ALTER TABLE "task_dependencies"
  ADD CONSTRAINT "task_dependencies_kind_check" CHECK ("dependency_kind" = 'FINISH_TO_START'),
  ADD CONSTRAINT "task_dependencies_not_self" CHECK ("task_id" <> "depends_on_task_id");

ALTER TABLE "task_queue_entries"
  ADD CONSTRAINT "task_queue_entries_sequence_nonnegative" CHECK ("queue_sequence" >= 0),
  ADD CONSTRAINT "task_queue_entries_status_check" CHECK ("status" IN ('QUEUED', 'DEQUEUED', 'REMOVED', 'INVALIDATED')),
  ADD CONSTRAINT "task_queue_entries_dequeued_at_check" CHECK (("status" = 'QUEUED' AND "dequeued_at" IS NULL) OR ("status" <> 'QUEUED' AND "dequeued_at" IS NOT NULL)),
  ADD CONSTRAINT "task_queue_entries_version_nonnegative" CHECK ("version" >= 0),
  ADD CONSTRAINT "task_queue_entries_generation_nonnegative" CHECK ("restore_generation" >= 0);

ALTER TABLE "claims"
  ADD CONSTRAINT "claims_status_check" CHECK ("status" IN ('ACTIVE', 'WAITING', 'RELEASED', 'COMPLETED', 'CANCELED', 'INVALIDATED')),
  ADD CONSTRAINT "claims_released_at_check" CHECK (("status" IN ('ACTIVE', 'WAITING') AND "released_at" IS NULL) OR ("status" NOT IN ('ACTIVE', 'WAITING') AND "released_at" IS NOT NULL)),
  ADD CONSTRAINT "claims_generation_nonnegative" CHECK ("restore_generation" >= 0),
  ADD CONSTRAINT "claims_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "leases"
  ADD CONSTRAINT "leases_status_check" CHECK ("status" IN ('HELD', 'RELEASED', 'EXPIRED', 'INVALIDATED')),
  ADD CONSTRAINT "leases_released_at_check" CHECK (("status" = 'HELD' AND "released_at" IS NULL) OR ("status" <> 'HELD' AND "released_at" IS NOT NULL)),
  ADD CONSTRAINT "leases_generation_nonnegative" CHECK ("restore_generation" >= 0),
  ADD CONSTRAINT "leases_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "executions"
  ADD CONSTRAINT "executions_attempt_number_positive" CHECK ("attempt_number" >= 1),
  ADD CONSTRAINT "executions_status_check" CHECK ("status" IN ('STARTING', 'RUNNING', 'WAITING', 'SUCCEEDED', 'FAILED', 'CANCELED', 'INVALIDATED')),
  ADD CONSTRAINT "executions_internal_stage_check" CHECK ("internal_stage" IS NULL OR "internal_stage" IN ('SUPERVISING', 'EXPLORING', 'IMPLEMENTING', 'VERIFYING', 'REVIEWING', 'INTEGRATING')),
  ADD CONSTRAINT "executions_generation_nonnegative" CHECK ("restore_generation" >= 0),
  ADD CONSTRAINT "executions_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "change_reservations"
  ADD CONSTRAINT "change_reservations_kind_check" CHECK ("reservation_kind" IN ('READ', 'WRITE')),
  ADD CONSTRAINT "change_reservations_range_json_check" CHECK (jsonb_typeof("range") IN ('object', 'array')),
  ADD CONSTRAINT "change_reservations_base_commit_sha_nonempty" CHECK (length(btrim("base_commit_sha")) > 0),
  ADD CONSTRAINT "change_reservations_status_check" CHECK ("status" IN ('HELD', 'RELEASED', 'REVIEW', 'INVALIDATED')),
  ADD CONSTRAINT "change_reservations_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "human_gates"
  ADD CONSTRAINT "human_gates_kind_check" CHECK ("gate_kind" IN ('REQUESTER_APPROVAL', 'SCOPE_CHANGE', 'CONFLICT_REVIEW', 'INTEGRATION_CONFIRMATION', 'OTHER')),
  ADD CONSTRAINT "human_gates_status_check" CHECK ("status" IN ('OPEN', 'APPROVED', 'REJECTED', 'CANCELED', 'EXPIRED')),
  ADD CONSTRAINT "human_gates_reason_json_check" CHECK (jsonb_typeof("reason") IN ('object', 'array')),
  ADD CONSTRAINT "human_gates_version_nonnegative" CHECK ("version" >= 0),
  ADD CONSTRAINT "human_gates_closed_at_check" CHECK (("status" = 'OPEN' AND "closed_at" IS NULL) OR ("status" <> 'OPEN' AND "closed_at" IS NOT NULL));

ALTER TABLE "human_gate_decisions"
  ADD CONSTRAINT "human_gate_decisions_sequence_nonnegative" CHECK ("decision_sequence" >= 0),
  ADD CONSTRAINT "human_gate_decisions_choice_check" CHECK ("choice" IN ('APPROVE', 'REJECT', 'RETURN'));

ALTER TABLE "blockers"
  ADD CONSTRAINT "blockers_kind_check" CHECK ("blocker_kind" IN ('DEPENDENCY', 'CONFLICT', 'APPROVAL', 'HUMAN_GATE', 'RUNNER_OFFLINE', 'EXTERNAL_CONFIRMATION', 'OTHER')),
  ADD CONSTRAINT "blockers_status_check" CHECK ("status" IN ('OPEN', 'RESOLVED', 'CANCELED')),
  ADD CONSTRAINT "blockers_details_json_check" CHECK (jsonb_typeof("details") IN ('object', 'array')),
  ADD CONSTRAINT "blockers_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "cancel_reviews"
  ADD CONSTRAINT "cancel_reviews_status_check" CHECK ("status" IN ('OPEN', 'DECIDED', 'SUPERSEDED')),
  ADD CONSTRAINT "cancel_reviews_decision_check" CHECK ("decision" IS NULL OR "decision" IN ('KEEP_CHANGES', 'CANCEL')),
  ADD CONSTRAINT "cancel_reviews_open_fields_check" CHECK (("status" = 'OPEN' AND "decision" IS NULL AND "decided_by_user_id" IS NULL AND "decided_at" IS NULL) OR "status" <> 'OPEN'),
  ADD CONSTRAINT "cancel_reviews_decision_fields_check" CHECK (("decision" IS NULL AND "decided_by_user_id" IS NULL AND "decided_at" IS NULL) OR ("decision" IS NOT NULL AND "decided_by_user_id" IS NOT NULL AND "decided_at" IS NOT NULL)),
  ADD CONSTRAINT "cancel_reviews_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "command_outbox"
  ADD CONSTRAINT "command_outbox_command_kind_check" CHECK ("command_kind" IN ('START', 'STOP', 'CHECKPOINT', 'VALIDATE', 'FINALIZE', 'RECONCILE', 'OTHER')),
  ADD CONSTRAINT "command_outbox_schema_version_positive" CHECK ("schema_version" >= 1),
  ADD CONSTRAINT "command_outbox_payload_digest_nonempty" CHECK (length(btrim("payload_digest")) > 0),
  ADD CONSTRAINT "command_outbox_sequence_nonnegative" CHECK ("sequence" >= 0),
  ADD CONSTRAINT "command_outbox_status_check" CHECK ("status" IN ('PENDING', 'SENT', 'ACKNOWLEDGED', 'SUCCEEDED', 'FAILED', 'UNKNOWN', 'INVALIDATED')),
  ADD CONSTRAINT "command_outbox_safe_parameters_json_check" CHECK ("safe_parameters" IS NULL OR jsonb_typeof("safe_parameters") IN ('object', 'array')),
  ADD CONSTRAINT "command_outbox_generation_nonnegative" CHECK ("restore_generation" >= 0),
  ADD CONSTRAINT "command_outbox_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "operation_results"
  ADD CONSTRAINT "operation_results_payload_digest_nonempty" CHECK (length(btrim("payload_digest")) > 0),
  ADD CONSTRAINT "operation_results_status_check" CHECK ("result_status" IN ('SUCCEEDED', 'FAILED', 'UNKNOWN', 'REJECTED')),
  ADD CONSTRAINT "operation_results_sequence_nonnegative" CHECK ("result_sequence" >= 0),
  ADD CONSTRAINT "operation_results_safe_summary_json_check" CHECK ("safe_summary" IS NULL OR jsonb_typeof("safe_summary") IN ('object', 'array')),
  ADD CONSTRAINT "operation_results_generation_nonnegative" CHECK ("restore_generation" >= 0),
  ADD CONSTRAINT "operation_results_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "execution_events"
  ADD CONSTRAINT "execution_events_sequence_nonnegative" CHECK ("event_sequence" >= 0),
  ADD CONSTRAINT "execution_events_kind_check" CHECK ("event_kind" IN ('STARTED', 'PROGRESS', 'CHECKPOINTED', 'WAITING', 'RESUMED', 'SUCCEEDED', 'FAILED', 'INVALIDATED', 'OTHER')),
  ADD CONSTRAINT "execution_events_payload_digest_nonempty" CHECK (length(btrim("payload_digest")) > 0),
  ADD CONSTRAINT "execution_events_safe_summary_json_check" CHECK ("safe_summary" IS NULL OR jsonb_typeof("safe_summary") IN ('object', 'array')),
  ADD CONSTRAINT "execution_events_generation_nonnegative" CHECK ("restore_generation" >= 0);

ALTER TABLE "checkpoint_metadata"
  ADD CONSTRAINT "checkpoint_metadata_base_commit_sha_nonempty" CHECK (length(btrim("base_commit_sha")) > 0),
  ADD CONSTRAINT "checkpoint_metadata_branch_name_nonempty" CHECK (length(btrim("branch_name")) > 0),
  ADD CONSTRAINT "checkpoint_metadata_checkpoint_digest_nonempty" CHECK (length(btrim("checkpoint_digest")) > 0),
  ADD CONSTRAINT "checkpoint_metadata_worktree_state_digest_nonempty" CHECK (length(btrim("worktree_state_digest")) > 0),
  ADD CONSTRAINT "checkpoint_metadata_sequence_nonnegative" CHECK ("completed_operation_sequence" >= 0),
  ADD CONSTRAINT "checkpoint_metadata_status_check" CHECK ("status" IN ('SAVED', 'VERIFIED', 'STALE', 'INVALIDATED')),
  ADD CONSTRAINT "checkpoint_metadata_generation_nonnegative" CHECK ("restore_generation" >= 0);

ALTER TABLE "map_versions"
  ADD CONSTRAINT "map_versions_version_number_nonnegative" CHECK ("version_number" >= 0),
  ADD CONSTRAINT "map_versions_kind_check" CHECK ("map_kind" IN ('REPOSITORY_CODE_GRAPH', 'IMPACT')),
  ADD CONSTRAINT "map_versions_base_commit_sha_nonempty" CHECK (length(btrim("base_commit_sha")) > 0),
  ADD CONSTRAINT "map_versions_source_digest_nonempty" CHECK (length(btrim("source_digest")) > 0),
  ADD CONSTRAINT "map_versions_status_check" CHECK ("status" IN ('DRAFT', 'CURRENT', 'SUPERSEDED', 'STALE', 'INVALIDATED')),
  ADD CONSTRAINT "map_versions_generation_nonnegative" CHECK ("restore_generation" >= 0),
  ADD CONSTRAINT "map_versions_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "artifact_metadata"
  ADD CONSTRAINT "artifact_metadata_kind_check" CHECK ("artifact_kind" IN ('VALIDATION', 'INTEGRATION', 'CODE_SNIPPET', 'DIFF_EXCERPT', 'LOG_EXCERPT', 'SCREENSHOT', 'OTHER')),
  ADD CONSTRAINT "artifact_metadata_content_digest_nonempty" CHECK (length(btrim("content_digest")) > 0),
  ADD CONSTRAINT "artifact_metadata_media_type_nonempty" CHECK (length(btrim("media_type")) > 0),
  ADD CONSTRAINT "artifact_metadata_byte_size_nonnegative" CHECK ("byte_size" >= 0),
  ADD CONSTRAINT "artifact_metadata_scan_status_check" CHECK ("scan_status" IN ('UNSCANNED', 'PASSED', 'DETECTED', 'FAILED', 'QUARANTINED')),
  ADD CONSTRAINT "artifact_metadata_publication_scope_check" CHECK ("publication_scope" IN ('PRIVATE', 'REQUESTER_ONLY', 'PROJECT_READERS')),
  ADD CONSTRAINT "artifact_metadata_body_state_check" CHECK ("body_state" IN ('NOT_STORED', 'ATTACHED', 'DELETED')),
  ADD CONSTRAINT "artifact_metadata_generation_nonnegative" CHECK ("restore_generation" >= 0),
  ADD CONSTRAINT "artifact_metadata_version_nonnegative" CHECK ("version" >= 0);

ALTER TABLE "evidence"
  ADD CONSTRAINT "evidence_kind_check" CHECK ("evidence_kind" IN ('VALIDATION', 'VERIFIED_IMPACT', 'INTEGRATION', 'RECONCILIATION', 'CONFLICT', 'CHECKPOINT', 'OTHER')),
  ADD CONSTRAINT "evidence_source_kind_check" CHECK ("source_kind" IN ('SERVER', 'RUNNER', 'HUMAN', 'PROVIDER')),
  ADD CONSTRAINT "evidence_content_digest_nonempty" CHECK (length(btrim("content_digest")) > 0),
  ADD CONSTRAINT "evidence_safe_summary_json_check" CHECK (jsonb_typeof("safe_summary") IN ('object', 'array')),
  ADD CONSTRAINT "evidence_status_check" CHECK ("status" IN ('DRAFT', 'CONFIRMED', 'REJECTED', 'SUPERSEDED')),
  ADD CONSTRAINT "evidence_generation_nonnegative" CHECK ("restore_generation" >= 0);

ALTER TABLE "audit_events"
  ADD CONSTRAINT "audit_events_sequence_nonnegative" CHECK ("sequence" >= 0),
  ADD CONSTRAINT "audit_events_actor_kind_check" CHECK ("actor_kind" IN ('USER', 'RUNNER', 'SYSTEM', 'PROVIDER')),
  ADD CONSTRAINT "audit_events_subject_kind_check" CHECK ("subject_kind" IN ('PROJECT', 'REQUEST', 'CONTRACT', 'TASK', 'EXECUTION', 'COMMAND', 'ARTIFACT', 'MAP', 'RUNNER', 'MEMBERSHIP', 'OTHER')),
  ADD CONSTRAINT "audit_events_event_kind_check" CHECK ("event_kind" IN ('AUTHORIZATION_DENIED', 'CREDENTIAL_REVOKED', 'GIT_OPERATION', 'ARTIFACT_SHARED', 'CANCEL', 'STATE_CHANGE', 'RECONCILIATION', 'OTHER')),
  ADD CONSTRAINT "audit_events_outcome_check" CHECK ("outcome" IN ('ACCEPTED', 'REJECTED', 'FAILED', 'UNKNOWN')),
  ADD CONSTRAINT "audit_events_subject_id_nonempty" CHECK (length(btrim("subject_id")) > 0),
  ADD CONSTRAINT "audit_events_payload_digest_nonempty" CHECK (length(btrim("payload_digest")) > 0),
  ADD CONSTRAINT "audit_events_safe_metadata_json_check" CHECK ("safe_metadata" IS NULL OR jsonb_typeof("safe_metadata") IN ('object', 'array')),
  ADD CONSTRAINT "audit_events_generation_nonnegative" CHECK ("restore_generation" >= 0);

-- Partial uniqueness protects the one-current/one-active boundaries. Timing,
-- retry counts, retention, and other B-01..B-08 decisions intentionally do not
-- appear here.
CREATE UNIQUE INDEX "restore_generations_current_key"
  ON "restore_generations" ("is_current") WHERE "is_current" = TRUE;
CREATE UNIQUE INDEX "runner_sessions_active_key"
  ON "runner_sessions" ("runner_id") WHERE "status" IN ('CONNECTED', 'OFFLINE');
CREATE UNIQUE INDEX "approvals_approved_key"
  ON "approvals" ("project_id", "contract_version_id") WHERE "decision" = 'APPROVED';
CREATE UNIQUE INDEX "task_group_assignments_reserved_key"
  ON "task_group_assignments" ("project_id", "task_group_id") WHERE "status" = 'RESERVED';
CREATE UNIQUE INDEX "task_queue_entries_queued_task_key"
  ON "task_queue_entries" ("project_id", "task_id") WHERE "status" = 'QUEUED';
CREATE UNIQUE INDEX "claims_current_task_key"
  ON "claims" ("project_id", "task_id") WHERE "status" IN ('ACTIVE', 'WAITING');
CREATE UNIQUE INDEX "leases_held_task_key"
  ON "leases" ("project_id", "task_id") WHERE "status" = 'HELD';
CREATE UNIQUE INDEX "leases_held_runner_key"
  ON "leases" ("runner_id") WHERE "status" = 'HELD';
CREATE UNIQUE INDEX "executions_current_task_key"
  ON "executions" ("project_id", "task_id") WHERE "status" IN ('STARTING', 'RUNNING', 'WAITING');
CREATE UNIQUE INDEX "human_gates_open_task_key"
  ON "human_gates" ("project_id", "task_id") WHERE "status" = 'OPEN';
CREATE UNIQUE INDEX "cancel_reviews_open_task_key"
  ON "cancel_reviews" ("project_id", "task_id") WHERE "status" = 'OPEN';
CREATE UNIQUE INDEX "checkpoint_metadata_latest_key"
  ON "checkpoint_metadata" ("project_id", "task_id", "execution_id") WHERE "status" = 'SAVED';
CREATE UNIQUE INDEX "map_versions_current_key"
  ON "map_versions" ("project_id", "repository_id", "map_kind") WHERE "status" = 'CURRENT';

-- Generation 0 is the only initial mutable fence. Later recovery work creates
-- and switches generations transactionally instead of replacing this seed.
INSERT INTO "restore_generations" ("generation", "is_current", "activated_at", "reason_code")
VALUES (0, TRUE, CURRENT_TIMESTAMP, 'INITIAL');
