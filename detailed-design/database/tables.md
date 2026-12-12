# テーブル定義書

**第2リリース** ｜ [データベース設計書](./README.md) ｜ [詳細設計の目次](../README.md) ｜ [HTML版](./awop-table-definitions-release-2.html) ｜ [PDF版](./awop-table-definitions-release-2.pdf)

[テーブル索引](#テーブル索引) ｜ [表ごとの定義](#テーブル定義)

Control Planeの[移行SQL 81件](https://github.com/awop-work/awop-control-plane/tree/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/)を空の一時DBに順番に適用し、84テーブル、1,120列を整理しました。参照したコミットは `82266bea7cca472a7f84aaf96c40a4fd81704d72` です。稼働環境への反映状況は含みません。

[データベース全体図](./README.md#データベース全体図) ｜ [機能別の物理ER図35枚](./README.md#機能別の物理er図) ｜ [制約の検証記録](./table-definition-evidence.md)

## 読み方

- 物理名の見出しから、列、外部キー、参照元、索引、チェック制約とトリガーを確認できます。日本語の名称と用途は設計上の説明です。SQLの定義は移行後の状態を示します。
- PKは主キー、FKは外部キーです。複合キーの列順はキーの定義に従います。型の `TIMESTAMPTZ(3)` はタイムゾーン付き日時で、小数秒は3桁です。既定値の「—」は既定値の指定がないことを表します。
- 外部キーの「親」は子1行に対応する親の件数、「子」は親1行に対応する子の件数です。NULL可否と、条件なしの一意性から求めています。条件付きの上限や列間の制約は別に確認してください。
- 全305本の外部キーで親キーの更新は CASCADE です。親行の削除が RESTRICT の場合は参照があれば削除できず、CASCADE の場合は子行も削除します。
- 索引は主キー用84本を含めて349本です。主キー以外の一意索引142本のうち19本は条件に合う行だけを対象とします。種別が「一意制約」のものは制約を実現する索引です。すべてB-treeです。
- 各表の末尾で、チェック制約422件とトリガー8件のうち該当する定義を展開できます。トリガー関数の本体は移行SQLを参照してください。

## テーブル索引

| 分野 | テーブル |
| --- | --- |
| 認証とセッション | [`users`](#users)、[`oauth_states`](#oauth_states)、[`application_sessions`](#application_sessions) |
| プロジェクトと権限 | [`projects`](#projects)、[`memberships`](#memberships)、[`membership_additional_roles`](#membership_additional_roles)、[`project_roles`](#project_roles)、[`project_role_permissions`](#project_role_permissions)、[`invites`](#invites)、[`confirmation_codes`](#confirmation_codes)、[`project_automation_settings`](#project_automation_settings) |
| リポジトリとRunner | [`repositories`](#repositories)、[`runners`](#runners)、[`pairing_codes`](#pairing_codes)、[`runner_device_credentials`](#runner_device_credentials)、[`runner_sessions`](#runner_sessions)、[`runner_bindings`](#runner_bindings)、[`repository_runner_bindings`](#repository_runner_bindings)、[`runner_cli_availability`](#runner_cli_availability)、[`project_provider_permissions`](#project_provider_permissions)、[`runner_provider_account_permissions`](#runner_provider_account_permissions) |
| 依頼と契約 | [`requests`](#requests)、[`conversation_messages`](#conversation_messages)、[`clarifying_questions`](#clarifying_questions)、[`request_conversation_commands`](#request_conversation_commands)、[`request_conversation_results`](#request_conversation_results)、[`contract_drafts`](#contract_drafts)、[`contract_roots`](#contract_roots)、[`contract_versions`](#contract_versions)、[`approvals`](#approvals)、[`contract_repositories`](#contract_repositories)、[`specification_intent_reviews`](#specification_intent_reviews) |
| 計画とチケット | [`task_plans`](#task_plans)、[`task_groups`](#task_groups)、[`task_group_dashboard_display_bindings`](#task_group_dashboard_display_bindings)、[`tasks`](#tasks)、[`task_repositories`](#task_repositories)、[`task_dependencies`](#task_dependencies)、[`task_dependency_notifications`](#task_dependency_notifications)、[`task_comments`](#task_comments)、[`task_process_history`](#task_process_history)、[`task_state_history`](#task_state_history)、[`worker_task_proposal_reservations`](#worker_task_proposal_reservations) |
| 待ち順と受領 | [`task_queue_entries`](#task_queue_entries)、[`claims`](#claims)、[`leases`](#leases)、[`change_reservations`](#change_reservations)、[`conflict_decisions`](#conflict_decisions)、[`blockers`](#blockers) |
| 実行と再開 | [`executions`](#executions)、[`command_outbox`](#command_outbox)、[`operation_results`](#operation_results)、[`execution_events`](#execution_events)、[`checkpoint_metadata`](#checkpoint_metadata)、[`runner_finalizer_commands`](#runner_finalizer_commands)、[`execution_policy_snapshots`](#execution_policy_snapshots)、[`execution_provider_audits`](#execution_provider_audits) |
| 人の判断と取消し | [`human_gates`](#human_gates)、[`human_gate_decisions`](#human_gate_decisions)、[`task_decision_answers`](#task_decision_answers)、[`cancel_reviews`](#cancel_reviews)、[`remote_cancel_target_bindings`](#remote_cancel_target_bindings)、[`remote_cancel_handoffs`](#remote_cancel_handoffs)、[`cancel_revert_bindings`](#cancel_revert_bindings)、[`cancel_terminal_applications`](#cancel_terminal_applications) |
| 構成マップと影響範囲 | [`map_roots`](#map_roots)、[`map_versions`](#map_versions)、[`map_nodes`](#map_nodes)、[`map_version_nodes`](#map_version_nodes)、[`map_edges`](#map_edges)、[`analysis_bindings`](#analysis_bindings)、[`baseline_drafts`](#baseline_drafts)、[`baseline_draft_history`](#baseline_draft_history)、[`map_change_sets`](#map_change_sets)、[`task_impacts`](#task_impacts) |
| 検証と成果物 | [`verification_snapshots`](#verification_snapshots)、[`evidence`](#evidence)、[`artifact_metadata`](#artifact_metadata)、[`artifact_cleanup_recovery`](#artifact_cleanup_recovery)、[`audit_events`](#audit_events) |
| バックアップと復元 | [`restore_generations`](#restore_generations)、[`backup_generations`](#backup_generations)、[`project_deletion_recovery`](#project_deletion_recovery)、[`backup_project_deletions`](#backup_project_deletions) |

## テーブル定義

### analysis_bindings

**解析の割当** ｜ 構成マップと影響範囲 ｜ [物理ER図 初期マップの解析と下書き](./README.md#物理er図-初期マップの解析と下書き)

解析を行うRunner、対象リポジトリ、基準版と進捗を管理する。

主キー `analysis_binding_id` ｜ 25列 ｜ 外部キー7本 ｜ 索引8本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `analysis_binding_id` | PK | `TEXT` | 不可 | — | 解析の割当ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `repository_id` | FK | `TEXT` | 不可 | — | 対象リポジトリのID |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `analyst_user_id` | FK | `TEXT` | 不可 | — | 解析を担当する利用者 |
| `analysis_mode` | — | `TEXT` | 不可 | — | 解析方法の区分 |
| `capabilities` | — | `JSONB` | 不可 | — | 利用可能な機能 |
| `base_commit_sha` | — | `TEXT` | 不可 | — | 比較の基準となるコミット |
| `base_map_version_id` | FK | `TEXT` | 可 | — | 基準の構成マップ版 |
| `base_map_root_version` | — | `INTEGER` | 不可 | — | 解析開始時のマップ管理版 |
| `base_source_digest` | — | `TEXT` | 可 | — | 解析元の基準となる照合値 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `issued_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 発行した時刻 |
| `expires_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 有効期限 |
| `claimed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 処理を引き受けた時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `task_id` | FK | `TEXT` | 可 | — | 対象チケットのID |
| `active_correlation_key` | — | `TEXT` | 可 | — | 進行中の解析を突き合わせるキー |
| `runner_delegation_state` | — | `TEXT` | 不可 | `'PENDING'::text` | Runnerへの委任状態 |
| `repository_runner_binding_id` | FK | `TEXT` | 可 | — | Runnerとリポジトリの対応ID |
| `progress_report` | — | `JSONB` | 可 | — | 直近の進捗報告 |
| `progress_started_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 進捗の計測開始時刻 |
| `progress_reported_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 進捗を報告した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `analyst_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id, base_map_version_id` | [`map_versions`](#map_versions) `(project_id, map_version_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, repository_id` | [`repositories`](#repositories) `(project_id, repository_id)` | 1 | 0..N | RESTRICT |
| `project_id, repository_runner_binding_id` | [`repository_runner_bindings`](#repository_runner_bindings) `(project_id, repository_runner_binding_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 0..1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |

**参照元** [`baseline_drafts`](#baseline_drafts)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `analysis_bindings_pkey` | 主キー | `analysis_binding_id` | 全行 |
| `analysis_bindings_project_id_active_correlation_key_key` | 一意 | `project_id, active_correlation_key` | 全行 |
| `analysis_bindings_project_id_analysis_binding_id_key` | 一意 | `project_id, analysis_binding_id` | 全行 |
| `analysis_bindings_analyst_user_id_status_idx` | 通常 | `analyst_user_id, status` | 全行 |
| `analysis_bindings_project_id_repository_id_status_idx` | 通常 | `project_id, repository_id, status` | 全行 |
| `analysis_bindings_project_id_repository_runner_binding_id_idx` | 通常 | `project_id, repository_runner_binding_id` | 全行 |
| `analysis_bindings_project_id_status_expires_at_idx` | 通常 | `project_id, status, expires_at` | 全行 |
| `analysis_bindings_project_id_task_id_status_idx` | 通常 | `project_id, task_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー7本、チェック16件、トリガー0件）</summary>

```sql
CONSTRAINT "analysis_bindings_analyst_user_id_fkey" FOREIGN KEY (analyst_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "analysis_bindings_project_id_base_map_version_id_fkey" FOREIGN KEY (project_id, base_map_version_id) REFERENCES map_versions(project_id, map_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "analysis_bindings_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "analysis_bindings_project_id_repository_id_fkey" FOREIGN KEY (project_id, repository_id) REFERENCES repositories(project_id, repository_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "analysis_bindings_project_id_repository_runner_binding_id_fkey" FOREIGN KEY (project_id, repository_runner_binding_id) REFERENCES repository_runner_bindings(project_id, repository_runner_binding_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "analysis_bindings_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "analysis_bindings_runner_id_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "analysis_bindings_analyst_user_id_nonempty" CHECK (length(btrim(analyst_user_id)) > 0)

CONSTRAINT "analysis_bindings_base_commit_sha_nonempty" CHECK (length(btrim(base_commit_sha)) > 0)

CONSTRAINT "analysis_bindings_base_map_root_version_nonnegative" CHECK (base_map_root_version >= 0)

CONSTRAINT "analysis_bindings_base_snapshot_check" CHECK (base_map_version_id IS NULL AND base_source_digest IS NULL OR base_map_version_id IS NOT NULL AND base_source_digest IS NOT NULL AND length(btrim(base_map_version_id)) > 0 AND length(btrim(base_source_digest)) > 0)

CONSTRAINT "analysis_bindings_capabilities_check" CHECK (capabilities = '["REPOSITORY_READ", "MAP_DRAFT_SUBMIT"]'::jsonb)

CONSTRAINT "analysis_bindings_claimed_at_check" CHECK (status = 'ACTIVE'::text AND claimed_at IS NULL OR status = 'CLAIMED'::text AND claimed_at IS NOT NULL OR (status = ANY (ARRAY['EXPIRED'::text, 'REVOKED'::text])))

CONSTRAINT "analysis_bindings_expiry_check" CHECK (expires_at > issued_at)

CONSTRAINT "analysis_bindings_id_nonempty" CHECK (length(btrim(analysis_binding_id)) > 0)

CONSTRAINT "analysis_bindings_mode_check" CHECK (analysis_mode = 'INITIAL'::text)

CONSTRAINT "analysis_bindings_repository_id_nonempty" CHECK (length(btrim(repository_id)) > 0)

CONSTRAINT "analysis_bindings_repository_runner_binding_id_nonempty" CHECK (repository_runner_binding_id IS NULL OR length(btrim(repository_runner_binding_id)) > 0)

CONSTRAINT "analysis_bindings_runner_delegation_state_check" CHECK (runner_delegation_state = ANY (ARRAY['PENDING'::text, 'IN_FLIGHT'::text, 'ACCEPTED'::text, 'FAILED'::text]))

CONSTRAINT "analysis_bindings_runner_id_nonempty" CHECK (length(btrim(runner_id)) > 0)

CONSTRAINT "analysis_bindings_status_check" CHECK (status = ANY (ARRAY['ACTIVE'::text, 'CLAIMED'::text, 'EXPIRED'::text, 'REVOKED'::text]))

CONSTRAINT "analysis_bindings_task_id_nonempty" CHECK (length(btrim(task_id)) > 0)

CONSTRAINT "analysis_bindings_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 14](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000014_awop_08_04_analysis_binding/migration.sql) ｜ [変更 16](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000016_awop_08_04_multi_repository_version/migration.sql) ｜ [変更 17](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000017_awop_08_04_analysis_task_evidence/migration.sql) ｜ [変更 50](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000050_awop_09_19_c23_project_initial_analysis_correlation/migration.sql) ｜ [変更 51](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000051_awop_09_19_c23_runner_dispatch_fence/migration.sql) ｜ [変更 53](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000053_awop_09_19_c33_d3_initial_analysis_repository_binding/migration.sql) ｜ [変更 20261006000000](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/20261006000000_initial_analysis_progress/migration.sql)

### application_sessions

**ログインセッション** ｜ 認証とセッション ｜ [物理ER図 認証とログインの復元世代](./README.md#物理er図-認証とログインの復元世代)

ログインした利用者、セッションの有効期限、失効と復元世代を管理する。

主キー `application_session_id` ｜ 17列 ｜ 外部キー2本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `application_session_id` | PK | `TEXT` | 不可 | — | ログインセッションのID |
| `material_digest` | — | `TEXT` | 不可 | — | 提示値との照合に使う値 |
| `hmac_environment` | — | `TEXT` | 不可 | — | 照合値を区別する環境 |
| `hmac_purpose` | — | `TEXT` | 不可 | — | 照合値を区別する用途 |
| `digest_version` | — | `INTEGER` | 不可 | — | 照合方式の版 |
| `user_id` | FK | `TEXT` | 不可 | — | 対象利用者のID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `issued_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 発行した時刻 |
| `last_activity_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に利用した時刻 |
| `idle_expires_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 無操作で失効する時刻 |
| `absolute_expires_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 操作の有無に関わらず失効する時刻 |
| `revoked_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 失効させた時刻 |
| `rotated_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 更新して切り替えた時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `application_sessions_pkey` | 主キー | `application_session_id` | 全行 |
| `application_sessions_hmac_environment_hmac_purpose_digest_v_key` | 一意 | `hmac_environment, hmac_purpose, digest_version, material_digest` | 全行 |
| `application_sessions_restore_generation_status_idx` | 通常 | `restore_generation, status` | 全行 |
| `application_sessions_status_idle_expires_at_idx` | 通常 | `status, idle_expires_at` | 全行 |
| `application_sessions_user_id_status_idx` | 通常 | `user_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック0件、トリガー0件）</summary>

```sql
CONSTRAINT "application_sessions_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "application_sessions_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT
```

</details>

[索引へ](#テーブル索引) ｜ [作成 2](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000002_auth_session_boundaries/migration.sql)

### approvals

**承認記録** ｜ 依頼と契約 ｜ [物理ER図 依頼と契約の承認](./README.md#物理er図-依頼と契約の承認)

契約版に対する依頼者の判断と理由を記録する。

主キー `approval_id` ｜ 7列 ｜ 外部キー3本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `approval_id` | PK | `TEXT` | 不可 | — | 承認記録のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `contract_version_id` | FK | `TEXT` | 不可 | — | 契約版のID |
| `requester_user_id` | FK | `TEXT` | 不可 | — | 依頼者のID |
| `decision` | — | `TEXT` | 不可 | — | 判断の内容 |
| `reason` | — | `TEXT` | 可 | — | 判断または操作の理由 |
| `decided_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 判断を記録した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, contract_version_id` | [`contract_versions`](#contract_versions) `(project_id, contract_version_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `requester_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `approvals_pkey` | 主キー | `approval_id` | 全行 |
| `approvals_approved_key` | 条件付き一意 | `project_id, contract_version_id` | `decision = 'APPROVED'::text` |
| `approvals_project_id_approval_id_key` | 一意 | `project_id, approval_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック1件、トリガー0件）</summary>

```sql
CONSTRAINT "approvals_project_id_contract_version_id_fkey" FOREIGN KEY (project_id, contract_version_id) REFERENCES contract_versions(project_id, contract_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "approvals_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "approvals_requester_user_id_fkey" FOREIGN KEY (requester_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "approvals_decision_check" CHECK (decision = ANY (ARRAY['APPROVED'::text, 'REJECTED'::text, 'RETURNED'::text]))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### artifact_cleanup_recovery

**成果物の削除処理** ｜ 検証と成果物 ｜ [物理ER図 検証記録と監査の範囲](./README.md#物理er図-検証記録と監査の範囲)

ファイルの削除が中断した場合に、処理を再開し監査記録を残すための情報を保持する。

主キー `artifact_id` ｜ 18列 ｜ 外部キー2本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `artifact_id` | PK | `TEXT` | 不可 | — | 成果物のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `artifact_kind` | — | `TEXT` | 不可 | — | 成果物の区分 |
| `content_digest` | — | `TEXT` | 不可 | — | 内容の同一性を調べる照合値 |
| `byte_size` | — | `BIGINT` | 不可 | — | バイト単位の大きさ |
| `created_by_user_id` | — | `TEXT` | 不可 | — | 作成した利用者 |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `artifact_created_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 成果物を作成した時刻 |
| `cleanup_state` | — | `TEXT` | 不可 | — | 削除処理の進行状態 |
| `scheduled_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 処理の予定時刻 |
| `last_attempt_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 最後に処理を試みた時刻 |
| `retry_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 次に処理を試す時刻 |
| `completed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 処理を完了した時刻 |
| `failure_reason` | — | `TEXT` | 可 | — | 失敗した理由 |
| `audit_recorded` | — | `BOOLEAN` | 不可 | `false` | 監査記録の保存済みフラグ |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `artifact_cleanup_recovery_pkey` | 主キー | `artifact_id` | 全行 |
| `artifact_cleanup_recovery_project_id_artifact_id_key` | 一意 | `project_id, artifact_id` | 全行 |
| `artifact_cleanup_recovery_project_id_cleanup_state_retry_at_idx` | 通常 | `project_id, cleanup_state, retry_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック4件、トリガー0件）</summary>

```sql
CONSTRAINT "artifact_cleanup_recovery_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "artifact_cleanup_recovery_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "artifact_cleanup_recovery_byte_size_check" CHECK (byte_size >= 0)

CONSTRAINT "artifact_cleanup_recovery_failure_reason_check" CHECK (failure_reason IS NULL OR length(btrim(failure_reason)) > 0)

CONSTRAINT "artifact_cleanup_recovery_state_check" CHECK (cleanup_state = 'STAGING'::text AND last_attempt_at IS NULL AND retry_at IS NULL AND completed_at IS NULL AND failure_reason IS NULL AND audit_recorded = false OR cleanup_state = 'COMMITTED'::text AND last_attempt_at IS NULL AND retry_at IS NULL AND completed_at IS NOT NULL AND failure_reason IS NULL AND audit_recorded = false OR (cleanup_state = ANY (ARRAY['DELETE_FAILED'::text, 'PENDING'::text])) AND retry_at IS NOT NULL AND completed_at IS NULL OR cleanup_state = 'COMPLETED'::text AND retry_at IS NULL AND completed_at IS NOT NULL)

CONSTRAINT "artifact_cleanup_recovery_version_check" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 21](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000021_awop_09_08_artifact_cleanup_recovery/migration.sql) ｜ [変更 22](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000022_awop_09_08_artifact_staging_ownership/migration.sql)

### artifact_metadata

**成果物の管理情報** ｜ 検証と成果物 ｜ [物理ER図 判断の根拠と成果物](./README.md#物理er図-判断の根拠と成果物)

添付の内容を特定する照合値、保存状態、検査結果と公開範囲を保持する。

主キー `artifact_id` ｜ 23列 ｜ 外部キー5本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `artifact_id` | PK | `TEXT` | 不可 | — | 成果物のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 可 | — | 実行のID |
| `artifact_kind` | — | `TEXT` | 不可 | — | 成果物の区分 |
| `content_digest` | — | `TEXT` | 不可 | — | 内容の同一性を調べる照合値 |
| `media_type` | — | `TEXT` | 不可 | — | ファイルのメディア型 |
| `byte_size` | — | `BIGINT` | 不可 | — | バイト単位の大きさ |
| `scan_status` | — | `TEXT` | 不可 | — | 内容検査の状態 |
| `publication_scope` | — | `TEXT` | 不可 | — | 閲覧を許可する範囲 |
| `body_state` | — | `TEXT` | 不可 | — | ファイル本体の保存状態 |
| `created_by_user_id` | FK | `TEXT` | 可 | — | 作成した利用者 |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `published_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 公開した時刻 |
| `reference_released_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 参照を解放した時刻 |
| `deletion_planned_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 削除を予定した時刻 |
| `last_attempt_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 最後に処理を試みた時刻 |
| `retry_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 次に処理を試す時刻 |
| `deleted_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 削除した時刻 |
| `deletion_reason` | — | `TEXT` | 可 | — | 削除の理由 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `created_by_user_id` | [`users`](#users) `(user_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |

**参照元** [`evidence`](#evidence)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `artifact_metadata_pkey` | 主キー | `artifact_id` | 全行 |
| `artifact_metadata_project_id_artifact_id_key` | 一意 | `project_id, artifact_id` | 全行 |
| `artifact_metadata_project_id_body_state_retry_at_idx` | 通常 | `project_id, body_state, retry_at` | 全行 |
| `artifact_metadata_project_id_scan_status_created_at_idx` | 通常 | `project_id, scan_status, created_at` | 全行 |
| `artifact_metadata_project_id_task_id_created_at_idx` | 通常 | `project_id, task_id, created_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー5本、チェック11件、トリガー0件）</summary>

```sql
CONSTRAINT "artifact_metadata_created_by_user_id_fkey" FOREIGN KEY (created_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "artifact_metadata_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "artifact_metadata_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "artifact_metadata_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "artifact_metadata_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "artifact_metadata_body_state_check" CHECK (body_state = ANY (ARRAY['NOT_STORED'::text, 'ATTACHED'::text, 'PENDING_DELETION'::text, 'DELETE_FAILED'::text, 'DELETED'::text]))

CONSTRAINT "artifact_metadata_byte_size_nonnegative" CHECK (byte_size >= 0)

CONSTRAINT "artifact_metadata_content_digest_nonempty" CHECK (length(btrim(content_digest)) > 0)

CONSTRAINT "artifact_metadata_deletion_reason_nonempty" CHECK (deletion_reason IS NULL OR length(btrim(deletion_reason)) > 0)

CONSTRAINT "artifact_metadata_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "artifact_metadata_kind_check" CHECK (artifact_kind = ANY (ARRAY['VALIDATION'::text, 'INTEGRATION'::text, 'CODE_SNIPPET'::text, 'DIFF_EXCERPT'::text, 'LOG_EXCERPT'::text, 'SCREENSHOT'::text, 'OTHER'::text]))

CONSTRAINT "artifact_metadata_lifecycle_fields_check" CHECK (body_state = 'NOT_STORED'::text AND reference_released_at IS NULL AND deletion_planned_at IS NULL AND last_attempt_at IS NULL AND retry_at IS NULL AND deleted_at IS NULL AND deletion_reason IS NULL OR body_state = 'ATTACHED'::text AND deletion_planned_at IS NULL AND last_attempt_at IS NULL AND retry_at IS NULL AND deleted_at IS NULL AND deletion_reason IS NULL OR body_state = 'PENDING_DELETION'::text AND reference_released_at IS NOT NULL AND deletion_planned_at IS NOT NULL AND retry_at IS NULL AND deletion_reason IS NOT NULL AND deleted_at IS NULL OR body_state = 'DELETE_FAILED'::text AND reference_released_at IS NOT NULL AND deletion_planned_at IS NOT NULL AND last_attempt_at IS NOT NULL AND retry_at IS NOT NULL AND deletion_reason IS NOT NULL AND deleted_at IS NULL OR body_state = 'DELETED'::text AND deleted_at IS NOT NULL AND retry_at IS NULL AND deletion_reason IS NOT NULL)

CONSTRAINT "artifact_metadata_media_type_nonempty" CHECK (length(btrim(media_type)) > 0)

CONSTRAINT "artifact_metadata_publication_scope_check" CHECK (publication_scope = ANY (ARRAY['PRIVATE'::text, 'REQUESTER_ONLY'::text, 'PROJECT_READERS'::text]))

CONSTRAINT "artifact_metadata_scan_status_check" CHECK (scan_status = ANY (ARRAY['UNSCANNED'::text, 'PASSED'::text, 'DETECTED'::text, 'FAILED'::text, 'QUARANTINED'::text]))

CONSTRAINT "artifact_metadata_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 20](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000020_awop_09_08_artifact_lifecycle/migration.sql)

### audit_events

**監査イベント** ｜ 検証と成果物 ｜ [物理ER図 検証記録と監査の範囲](./README.md#物理er図-検証記録と監査の範囲)

操作者、対象、処理結果と発生時刻を記録する。

主キー `audit_event_id` ｜ 16列 ｜ 外部キー4本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `audit_event_id` | PK | `TEXT` | 不可 | — | 監査イベントのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `sequence` | — | `BIGINT` | 不可 | — | 記録または操作の順序 |
| `actor_kind` | — | `TEXT` | 不可 | — | 操作主体の区分 |
| `actor_id` | — | `TEXT` | 可 | — | 操作主体の識別子 |
| `subject_kind` | — | `TEXT` | 不可 | — | 監査対象の区分 |
| `subject_id` | — | `TEXT` | 不可 | — | 監査対象の識別子 |
| `task_id` | FK | `TEXT` | 可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 可 | — | 実行のID |
| `operation_id` | — | `TEXT` | 可 | — | 再送をまたいで使う操作ID |
| `event_kind` | — | `TEXT` | 不可 | — | 出来事の区分 |
| `outcome` | — | `TEXT` | 不可 | — | 監査対象の処理結果 |
| `payload_digest` | — | `TEXT` | 不可 | — | 送受信した内容の照合値 |
| `safe_metadata` | — | `JSONB` | 可 | — | 監査用に絞り込んだ付随情報 |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 0..1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `audit_events_pkey` | 主キー | `audit_event_id` | 全行 |
| `audit_events_project_id_audit_event_id_key` | 一意 | `project_id, audit_event_id` | 全行 |
| `audit_events_project_id_sequence_key` | 一意 | `project_id, sequence` | 全行 |
| `audit_events_project_id_event_kind_created_at_idx` | 通常 | `project_id, event_kind, created_at` | 全行 |
| `audit_events_project_id_subject_kind_subject_id_created_at_idx` | 通常 | `project_id, subject_kind, subject_id, created_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー4本、チェック14件、トリガー2件）</summary>

```sql
CONSTRAINT "audit_events_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "audit_events_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "audit_events_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "audit_events_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "audit_events_actor_kind_check" CHECK (actor_kind = ANY (ARRAY['USER'::text, 'RUNNER'::text, 'SYSTEM'::text, 'PROVIDER'::text]))

CONSTRAINT "audit_events_artifact_lifecycle_subject_check" CHECK ((event_kind <> ALL (ARRAY['ARTIFACT_DELETION_PLANNED'::text, 'ARTIFACT_DELETION_CANCELED'::text, 'ARTIFACT_DELETION_SUCCEEDED'::text, 'ARTIFACT_DELETION_FAILED'::text, 'ARTIFACT_DELETION_RETRIED'::text])) OR subject_kind = 'ARTIFACT'::text)

CONSTRAINT "audit_events_event_kind_check" CHECK (event_kind = ANY (ARRAY['AUTHORIZATION_DENIED'::text, 'CREDENTIAL_REVOKED'::text, 'GIT_OPERATION'::text, 'ARTIFACT_SHARED'::text, 'CANCEL'::text, 'STATE_CHANGE'::text, 'RECONCILIATION'::text, 'OTHER'::text, 'INVITE_ISSUED'::text, 'INVITE_REISSUED'::text, 'INVITE_ACCEPTED'::text, 'INVITE_DECLINED'::text, 'INVITE_REVOKED'::text, 'INVITE_EXPIRED'::text, 'ARTIFACT_DELETION_PLANNED'::text, 'ARTIFACT_DELETION_CANCELED'::text, 'ARTIFACT_DELETION_SUCCEEDED'::text, 'ARTIFACT_DELETION_FAILED'::text, 'ARTIFACT_DELETION_RETRIED'::text, 'REPOSITORY_REGISTERED'::text, 'REPOSITORY_REGISTRATION_REJECTED'::text, 'REPOSITORY_UNREGISTERED'::text, 'REPOSITORY_REREGISTERED'::text]))

CONSTRAINT "audit_events_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "audit_events_invite_event_subject_check" CHECK ((event_kind <> ALL (ARRAY['INVITE_ISSUED'::text, 'INVITE_REISSUED'::text, 'INVITE_ACCEPTED'::text, 'INVITE_DECLINED'::text, 'INVITE_REVOKED'::text, 'INVITE_EXPIRED'::text])) OR subject_kind = 'INVITE'::text)

CONSTRAINT "audit_events_invite_subject_event_check" CHECK (subject_kind <> 'INVITE'::text OR (event_kind = ANY (ARRAY['INVITE_ISSUED'::text, 'INVITE_REISSUED'::text, 'INVITE_ACCEPTED'::text, 'INVITE_DECLINED'::text, 'INVITE_REVOKED'::text, 'INVITE_EXPIRED'::text])))

CONSTRAINT "audit_events_outcome_check" CHECK (outcome = ANY (ARRAY['ACCEPTED'::text, 'REJECTED'::text, 'FAILED'::text, 'UNKNOWN'::text]))

CONSTRAINT "audit_events_payload_digest_nonempty" CHECK (length(btrim(payload_digest)) > 0)

CONSTRAINT "audit_events_repository_ownership_subject_check" CHECK ((event_kind <> ALL (ARRAY['REPOSITORY_REGISTERED'::text, 'REPOSITORY_REGISTRATION_REJECTED'::text, 'REPOSITORY_UNREGISTERED'::text, 'REPOSITORY_REREGISTERED'::text])) OR subject_kind = 'REPOSITORY'::text)

CONSTRAINT "audit_events_repository_subject_event_check" CHECK (subject_kind <> 'REPOSITORY'::text OR (event_kind = ANY (ARRAY['REPOSITORY_REGISTERED'::text, 'REPOSITORY_REGISTRATION_REJECTED'::text, 'REPOSITORY_UNREGISTERED'::text, 'REPOSITORY_REREGISTERED'::text])))

CONSTRAINT "audit_events_safe_metadata_json_check" CHECK (awop_audit_safe_metadata_is_safe(safe_metadata))

CONSTRAINT "audit_events_sequence_nonnegative" CHECK (sequence >= 0)

CONSTRAINT "audit_events_subject_id_nonempty" CHECK (length(btrim(subject_id)) > 0)

CONSTRAINT "audit_events_subject_kind_check" CHECK (subject_kind = ANY (ARRAY['PROJECT'::text, 'REQUEST'::text, 'CONTRACT'::text, 'TASK'::text, 'EXECUTION'::text, 'COMMAND'::text, 'ARTIFACT'::text, 'MAP'::text, 'RUNNER'::text, 'MEMBERSHIP'::text, 'INVITE'::text, 'REPOSITORY'::text, 'OTHER'::text]))

CREATE TRIGGER audit_events_append_only_row_guard BEFORE DELETE OR UPDATE ON audit_events FOR EACH ROW EXECUTE FUNCTION awop_audit_events_append_only_guard()

CREATE TRIGGER audit_events_append_only_truncate_guard BEFORE TRUNCATE ON audit_events FOR EACH STATEMENT EXECUTE FUNCTION awop_audit_events_append_only_guard()
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 10](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000010_awop_09_10_audit_append_only/migration.sql) ｜ [変更 32](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000032_awop_02_09_repository_ownership/migration.sql)

### backup_generations

**バックアップ世代** ｜ バックアップと復元 ｜ [物理ER図 バックアップと復元世代](./README.md#物理er図-バックアップと復元世代)

取得時点、DBと成果物の整合、保存先、検証と外部保存の状態を管理する。

主キー `backup_generation_id` ｜ 34列 ｜ 外部キー2本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `backup_generation_id` | PK | `TEXT` | 不可 | — | バックアップの世代ID |
| `project_id` | FK | `TEXT` | 可 | — | 所属先プロジェクトのID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `consistency_point` | — | `TEXT` | 不可 | — | データの整合を取った時点 |
| `target_version` | — | `TEXT` | 不可 | — | 対象データの版 |
| `captured_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | データを取得した時刻 |
| `db_snapshot_present` | — | `BOOLEAN` | 不可 | — | DBスナップショットの有無 |
| `db_snapshot_id` | — | `TEXT` | 可 | — | DBスナップショットのID |
| `db_snapshot_checksum` | — | `TEXT` | 可 | — | DBスナップショットの照合値 |
| `db_snapshot_version` | — | `TEXT` | 可 | — | DBスナップショットの版 |
| `db_snapshot_consistency_point` | — | `TEXT` | 可 | — | DBの整合を取った時点 |
| `db_snapshot_complete` | — | `BOOLEAN` | 可 | — | DBの取得完了を示す値 |
| `artifact_manifest_present` | — | `BOOLEAN` | 不可 | — | 収録一覧の有無 |
| `artifact_manifest_checksum` | — | `TEXT` | 可 | — | 収録一覧の照合値 |
| `artifact_manifest_version` | — | `TEXT` | 可 | — | 収録一覧の形式の版 |
| `artifact_manifest` | — | `JSONB` | 不可 | — | 成果物の収録一覧 |
| `deletion_records` | — | `JSONB` | 不可 | — | 削除の記録 |
| `backup_checksum` | — | `TEXT` | 不可 | — | バックアップ全体の照合値 |
| `verification_result` | — | `TEXT` | 不可 | — | バックアップの検証結果 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `destination_provider` | — | `TEXT` | 不可 | — | 保存先のサービス |
| `destination_region` | — | `TEXT` | 不可 | — | 保存先のリージョン |
| `destination_storage_class` | — | `TEXT` | 不可 | — | 保存先のストレージ区分 |
| `destination_public` | — | `BOOLEAN` | 不可 | — | 保存先が公開されているか |
| `destination_metadata` | — | `JSONB` | 不可 | — | 保存先の付随情報 |
| `backup_encryption_algorithm` | — | `TEXT` | 不可 | — | バックアップの暗号化方式 |
| `backup_encryption_required` | — | `BOOLEAN` | 不可 | — | 暗号化を必須とする設定 |
| `external_write_status` | — | `TEXT` | 不可 | `'NOT_APPROVED'::text` | 外部保存の処理状態 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `db_snapshot_payload` | — | `BYTEA` | 可 | — | 保存したDBデータ |
| `artifact_payloads` | — | `JSONB` | 不可 | `'[]'::jsonb` | 保存した成果物のデータ |
| `archive_project_id` | — | `TEXT` | 可 | — | 保存時のプロジェクトID |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 0..1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `backup_generations_pkey` | 主キー | `backup_generation_id` | 全行 |
| `backup_generations_project_id_backup_generation_id_key` | 一意 | `project_id, backup_generation_id` | 全行 |
| `backup_generations_project_id_consistency_point_idx` | 通常 | `project_id, consistency_point` | 全行 |
| `backup_generations_project_id_status_captured_at_idx` | 通常 | `project_id, status, captured_at` | 全行 |
| `backup_generations_restore_generation_status_idx` | 通常 | `restore_generation, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック22件、トリガー0件）</summary>

```sql
CONSTRAINT "backup_generations_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "backup_generations_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "backup_generations_artifact_manifest_checksum_format" CHECK (artifact_manifest_checksum IS NULL OR artifact_manifest_checksum ~ '^sha256:[0-9a-f]{64}$'::text)

CONSTRAINT "backup_generations_artifact_manifest_fields_check" CHECK (NOT artifact_manifest_present AND artifact_manifest_checksum IS NULL AND artifact_manifest_version IS NULL OR artifact_manifest_present AND artifact_manifest_checksum IS NOT NULL AND artifact_manifest_version IS NOT NULL AND length(btrim(artifact_manifest_version)) > 0)

CONSTRAINT "backup_generations_backup_checksum_format" CHECK (backup_checksum ~ '^sha256:[0-9a-f]{64}$'::text)

CONSTRAINT "backup_generations_consistency_point_nonempty" CHECK (length(btrim(consistency_point)) > 0)

CONSTRAINT "backup_generations_db_snapshot_checksum_format" CHECK (db_snapshot_checksum IS NULL OR db_snapshot_checksum ~ '^sha256:[0-9a-f]{64}$'::text)

CONSTRAINT "backup_generations_db_snapshot_fields_check" CHECK (NOT db_snapshot_present AND db_snapshot_id IS NULL AND db_snapshot_checksum IS NULL AND db_snapshot_version IS NULL AND db_snapshot_consistency_point IS NULL AND db_snapshot_complete IS NULL OR db_snapshot_present AND db_snapshot_id IS NOT NULL AND length(btrim(db_snapshot_id)) > 0 AND db_snapshot_checksum IS NOT NULL AND db_snapshot_version IS NOT NULL AND length(btrim(db_snapshot_version)) > 0 AND db_snapshot_complete IS NOT NULL AND (db_snapshot_consistency_point IS NULL OR length(btrim(db_snapshot_consistency_point)) > 0))

CONSTRAINT "backup_generations_destination_check" CHECK (destination_provider = 'AMAZON_S3'::text AND destination_region = 'ap-northeast-1'::text AND destination_storage_class = 'STANDARD'::text AND destination_public = false)

CONSTRAINT "backup_generations_encryption_check" CHECK (backup_encryption_algorithm = 'AES-256-GCM'::text AND backup_encryption_required = true)

CONSTRAINT "backup_generations_external_write_status_check" CHECK (external_write_status = ANY (ARRAY['NOT_APPROVED'::text, 'APPROVED'::text]))

CONSTRAINT "backup_generations_id_nonempty" CHECK (length(btrim(backup_generation_id)) > 0)

CONSTRAINT "backup_generations_json_shape_check" CHECK (jsonb_typeof(artifact_manifest) = 'array'::text AND jsonb_typeof(deletion_records) = 'array'::text AND jsonb_typeof(destination_metadata) = 'object'::text)

CONSTRAINT "backup_generations_one_scope" CHECK (num_nonnulls(project_id, archive_project_id) = 1 AND (archive_project_id IS NULL OR length(btrim(archive_project_id)) > 0))

CONSTRAINT "backup_generations_payload_checksum_binding_check" CHECK (status <> 'SUCCEEDED'::text OR db_snapshot_payload IS NOT NULL AND jsonb_array_length(artifact_payloads) = jsonb_array_length(artifact_manifest))

CONSTRAINT "backup_generations_payload_shape_check" CHECK (jsonb_typeof(artifact_payloads) = 'array'::text)

CONSTRAINT "backup_generations_project_id_nonempty" CHECK (length(btrim(project_id)) > 0)

CONSTRAINT "backup_generations_restore_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "backup_generations_status_check" CHECK (status = ANY (ARRAY['INCOMPLETE'::text, 'FAILED'::text, 'SUCCEEDED'::text]))

CONSTRAINT "backup_generations_status_verification_check" CHECK ((status = 'SUCCEEDED'::text) = (verification_result = 'PASSED'::text))

CONSTRAINT "backup_generations_success_components_check" CHECK (status <> 'SUCCEEDED'::text OR db_snapshot_present AND artifact_manifest_present AND db_snapshot_complete = true)

CONSTRAINT "backup_generations_target_version_nonempty" CHECK (length(btrim(target_version)) > 0)

CONSTRAINT "backup_generations_verification_result_check" CHECK (verification_result = ANY (ARRAY['FAILED'::text, 'PASSED'::text]))

CONSTRAINT "backup_generations_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 25](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000025_awop_10_03_backup_generation/migration.sql) ｜ [変更 26](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000026_awop_10_03_backup_payloads/migration.sql) ｜ [変更 20261128010000](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/20261128010000_instance_backup_ownership/migration.sql)

### backup_project_deletions

**削除済みプロジェクト** ｜ バックアップと復元 ｜ [物理ER図 プロジェクトの削除と復元](./README.md#物理er図-プロジェクトの削除と復元)

プロジェクトの削除時に、DB内に削除済みIDを記録する。バックアップ取得後の削除は、復元時にS3の現行台帳で確認する。

主キー `deleted_project_id` ｜ 1列 ｜ 外部キー0本 ｜ 索引1本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `deleted_project_id` | PK | `TEXT` | 不可 | — | 削除済みプロジェクトのID |

**外部キー** なし

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `backup_project_deletions_pkey` | 主キー | `deleted_project_id` | 全行 |

[索引へ](#テーブル索引) ｜ [作成 20261128010000](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/20261128010000_instance_backup_ownership/migration.sql)

### baseline_draft_history

**下書きの履歴** ｜ 構成マップと影響範囲 ｜ [物理ER図 初期マップの解析と下書き](./README.md#物理er図-初期マップの解析と下書き)

初期マップの下書きに対して行った操作とその時点の内容を記録する。

主キー `baseline_draft_history_id` ｜ 12列 ｜ 外部キー3本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `baseline_draft_history_id` | PK | `TEXT` | 不可 | — | 下書き変更履歴のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `baseline_draft_id` | FK | `TEXT` | 不可 | — | 初期マップの下書きID |
| `actor_user_id` | FK | `TEXT` | 不可 | — | 操作した利用者 |
| `action` | — | `TEXT` | 不可 | — | 実行した操作 |
| `before_status` | — | `TEXT` | 可 | — | 更新前の状態 |
| `after_status` | — | `TEXT` | 不可 | — | 更新後の状態 |
| `before_content` | — | `JSONB` | 可 | — | 変更前の内容 |
| `after_content` | — | `JSONB` | 不可 | — | 変更後の内容 |
| `reason` | — | `TEXT` | 可 | — | 判断または操作の理由 |
| `draft_version` | — | `INTEGER` | 不可 | — | 下書きの版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `actor_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id, baseline_draft_id` | [`baseline_drafts`](#baseline_drafts) `(project_id, baseline_draft_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `baseline_draft_history_pkey` | 主キー | `baseline_draft_history_id` | 全行 |
| `baseline_draft_history_project_id_baseline_draft_history_id_key` | 一意 | `project_id, baseline_draft_history_id` | 全行 |
| `baseline_draft_history_project_id_baseline_draft_id_draft_v_idx` | 通常 | `project_id, baseline_draft_id, draft_version` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック6件、トリガー0件）</summary>

```sql
CONSTRAINT "baseline_draft_history_actor_user_id_fkey" FOREIGN KEY (actor_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "baseline_draft_history_project_id_baseline_draft_id_fkey" FOREIGN KEY (project_id, baseline_draft_id) REFERENCES baseline_drafts(project_id, baseline_draft_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "baseline_draft_history_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "baseline_draft_history_action_check" CHECK (action = ANY (ARRAY['CREATED'::text, 'EDITED'::text, 'SUBMITTED'::text, 'CONFIRMED'::text]))

CONSTRAINT "baseline_draft_history_after_content_json_check" CHECK (jsonb_typeof(after_content) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "baseline_draft_history_after_status_check" CHECK (after_status = ANY (ARRAY['DRAFT'::text, 'SUBMITTED'::text, 'CONFIRMED'::text]))

CONSTRAINT "baseline_draft_history_before_content_json_check" CHECK (before_content IS NULL OR (jsonb_typeof(before_content) = ANY (ARRAY['object'::text, 'array'::text])))

CONSTRAINT "baseline_draft_history_id_nonempty" CHECK (length(btrim(baseline_draft_history_id)) > 0)

CONSTRAINT "baseline_draft_history_version_nonnegative" CHECK (draft_version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 12](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000012_awop_08_04_baseline_draft/migration.sql)

### baseline_drafts

**初期マップの下書き** ｜ 構成マップと影響範囲 ｜ [物理ER図 初期マップの解析と下書き](./README.md#物理er図-初期マップの解析と下書き)

解析結果をもとにした下書きの確認と確定の状態を管理する。

主キー `baseline_draft_id` ｜ 19列 ｜ 外部キー8本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `baseline_draft_id` | PK | `TEXT` | 不可 | — | 初期マップの下書きID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `content` | — | `JSONB` | 不可 | — | 記録した内容 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_by_user_id` | FK | `TEXT` | 不可 | — | 作成した利用者 |
| `updated_by_user_id` | FK | `TEXT` | 不可 | — | 最後に更新した利用者 |
| `submitted_by_user_id` | FK | `TEXT` | 可 | — | 提出した利用者 |
| `confirmed_by_user_id` | FK | `TEXT` | 可 | — | 確認した利用者 |
| `submitted_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 提出した時刻 |
| `confirmed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 確認した時刻 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `repository_id` | FK | `TEXT` | 不可 | — | 対象リポジトリのID |
| `base_commit_sha` | — | `TEXT` | 不可 | — | 比較の基準となるコミット |
| `base_map_version_id` | FK | `TEXT` | 可 | — | 基準の構成マップ版 |
| `base_map_root_version` | — | `INTEGER` | 不可 | — | 解析開始時のマップ管理版 |
| `base_source_digest` | — | `TEXT` | 可 | — | 解析元の基準となる照合値 |
| `analysis_binding_id` | FK | `TEXT` | 不可 | — | 解析の割当ID |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `confirmed_by_user_id` | [`users`](#users) `(user_id)` | 0..1 | 0..N | RESTRICT |
| `created_by_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id, analysis_binding_id` | [`analysis_bindings`](#analysis_bindings) `(project_id, analysis_binding_id)` | 1 | 0..N | RESTRICT |
| `project_id, base_map_version_id` | [`map_versions`](#map_versions) `(project_id, map_version_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, repository_id` | [`repositories`](#repositories) `(project_id, repository_id)` | 1 | 0..N | RESTRICT |
| `submitted_by_user_id` | [`users`](#users) `(user_id)` | 0..1 | 0..N | RESTRICT |
| `updated_by_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |

**参照元** [`baseline_draft_history`](#baseline_draft_history)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `baseline_drafts_pkey` | 主キー | `baseline_draft_id` | 全行 |
| `baseline_drafts_project_id_baseline_draft_id_key` | 一意 | `project_id, baseline_draft_id` | 全行 |
| `baseline_drafts_project_id_analysis_binding_id_idx` | 通常 | `project_id, analysis_binding_id` | 全行 |
| `baseline_drafts_project_id_status_updated_at_idx` | 通常 | `project_id, status, updated_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー8本、チェック10件、トリガー0件）</summary>

```sql
CONSTRAINT "baseline_drafts_confirmed_by_user_id_fkey" FOREIGN KEY (confirmed_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "baseline_drafts_created_by_user_id_fkey" FOREIGN KEY (created_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "baseline_drafts_project_id_analysis_binding_id_fkey" FOREIGN KEY (project_id, analysis_binding_id) REFERENCES analysis_bindings(project_id, analysis_binding_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "baseline_drafts_project_id_base_map_version_id_fkey" FOREIGN KEY (project_id, base_map_version_id) REFERENCES map_versions(project_id, map_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "baseline_drafts_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "baseline_drafts_project_id_repository_id_fkey" FOREIGN KEY (project_id, repository_id) REFERENCES repositories(project_id, repository_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "baseline_drafts_submitted_by_user_id_fkey" FOREIGN KEY (submitted_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "baseline_drafts_updated_by_user_id_fkey" FOREIGN KEY (updated_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "baseline_drafts_analysis_binding_id_nonempty" CHECK (length(btrim(analysis_binding_id)) > 0)

CONSTRAINT "baseline_drafts_base_commit_sha_nonempty" CHECK (length(btrim(base_commit_sha)) > 0)

CONSTRAINT "baseline_drafts_base_map_root_version_nonnegative" CHECK (base_map_root_version >= 0)

CONSTRAINT "baseline_drafts_base_source_digest_consistent" CHECK (base_map_version_id IS NULL AND base_source_digest IS NULL OR base_map_version_id IS NOT NULL AND base_source_digest IS NOT NULL AND length(btrim(base_source_digest)) > 0)

CONSTRAINT "baseline_drafts_confirmation_fields_check" CHECK (status = 'DRAFT'::text AND submitted_at IS NULL AND confirmed_at IS NULL OR status = 'SUBMITTED'::text AND submitted_at IS NOT NULL AND confirmed_at IS NULL OR status = 'CONFIRMED'::text AND submitted_at IS NOT NULL AND confirmed_at IS NOT NULL)

CONSTRAINT "baseline_drafts_content_json_check" CHECK (jsonb_typeof(content) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "baseline_drafts_id_nonempty" CHECK (length(btrim(baseline_draft_id)) > 0)

CONSTRAINT "baseline_drafts_repository_id_nonempty" CHECK (length(btrim(repository_id)) > 0)

CONSTRAINT "baseline_drafts_status_check" CHECK (status = ANY (ARRAY['DRAFT'::text, 'SUBMITTED'::text, 'CONFIRMED'::text]))

CONSTRAINT "baseline_drafts_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 12](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000012_awop_08_04_baseline_draft/migration.sql) ｜ [変更 13](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000013_awop_08_04_review_corrections/migration.sql) ｜ [変更 14](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000014_awop_08_04_analysis_binding/migration.sql)

### blockers

**待機の原因** ｜ 待ち順と受領 ｜ [物理ER図 待ち順と競合の判定](./README.md#物理er図-待ち順と競合の判定)

チケットの進行を妨げている条件と解消状況を記録する。

主キー `blocker_id` ｜ 10列 ｜ 外部キー3本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `blocker_id` | PK | `TEXT` | 不可 | — | 待機原因のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 可 | — | 実行のID |
| `blocker_kind` | — | `TEXT` | 不可 | — | 待機原因の区分 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `details` | — | `JSONB` | 不可 | — | 待機に関する詳細 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `resolved_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 解決した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `blockers_pkey` | 主キー | `blocker_id` | 全行 |
| `blockers_project_id_blocker_id_key` | 一意 | `project_id, blocker_id` | 全行 |
| `blockers_project_id_status_created_at_idx` | 通常 | `project_id, status, created_at` | 全行 |
| `blockers_project_id_task_id_status_idx` | 通常 | `project_id, task_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック4件、トリガー0件）</summary>

```sql
CONSTRAINT "blockers_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "blockers_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "blockers_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "blockers_details_json_check" CHECK (jsonb_typeof(details) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "blockers_kind_check" CHECK (blocker_kind = ANY (ARRAY['DEPENDENCY'::text, 'CONFLICT'::text, 'APPROVAL'::text, 'HUMAN_GATE'::text, 'RUNNER_OFFLINE'::text, 'EXTERNAL_CONFIRMATION'::text, 'OTHER'::text]))

CONSTRAINT "blockers_status_check" CHECK (status = ANY (ARRAY['OPEN'::text, 'RESOLVED'::text, 'CANCELED'::text]))

CONSTRAINT "blockers_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### cancel_revert_bindings

**取り消し後の検証** ｜ 人の判断と取消し ｜ [物理ER図 変更の打ち消しと検証](./README.md#物理er図-変更の打ち消しと検証)

統合済みの変更を打ち消す前後の対象、検証時点、証跡を結び付ける。

主キー `binding_id` ｜ 31列 ｜ 外部キー9本 ｜ 索引8本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `binding_version` | — | `INTEGER` | 不可 | `1` | 対応付けの版 |
| `binding_id` | PK | `TEXT` | 不可 | — | 対象との対応付けのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `source_task_id` | FK | `TEXT` | 不可 | — | 打ち消す対象のチケットID |
| `source_execution_id` | FK | `TEXT` | 不可 | — | 打ち消す対象の実行ID |
| `source_snapshot_id` | FK | `TEXT` | 不可 | — | 参照元の検証記録 |
| `repository_id` | FK | `TEXT` | 不可 | — | 対象リポジトリのID |
| `source_evidence_id` | FK | `TEXT` | 不可 | — | 参照元の証跡ID |
| `remote_target_binding_id` | FK | `TEXT` | 可 | — | リモート操作対象の対応ID |
| `revert_request_id` | — | `TEXT` | 不可 | — | 打ち消しを依頼した識別子 |
| `operation_id` | — | `TEXT` | 不可 | — | 再送をまたいで使う操作ID |
| `base_branch` | — | `TEXT` | 不可 | — | 基準ブランチ |
| `remote_commit_sha` | — | `TEXT` | 不可 | — | リモートで確認したコミット |
| `integrated_commit_sha` | — | `TEXT` | 不可 | — | 統合後のコミット |
| `pull_request_number` | — | `INTEGER` | 可 | — | 対象のプルリクエスト番号 |
| `method` | — | `TEXT` | 不可 | — | 操作の方法 |
| `content_identifier` | — | `TEXT` | 不可 | — | 検証対象の内容の識別子 |
| `post_revert_snapshot_id` | FK | `TEXT` | 可 | — | 打ち消し後の検証記録 |
| `post_revert_evidence_id` | FK | `TEXT` | 可 | — | 打ち消し後の証跡ID |
| `post_revert_evidence_digest` | — | `TEXT` | 可 | — | 打ち消し後の証跡の照合値 |
| `post_revert_content_identifier` | — | `TEXT` | 可 | — | 打ち消し後の内容の識別子 |
| `post_revert_remote_commit_sha` | — | `TEXT` | 可 | — | 打ち消し後のリモートのコミット |
| `post_revert_integrated_commit_sha` | — | `TEXT` | 可 | — | 打ち消し後に統合されたコミット |
| `post_revert_base_branch` | — | `TEXT` | 可 | — | 打ち消し後の基準ブランチ |
| `post_revert_method` | — | `TEXT` | 可 | — | 打ち消しを確認した方法 |
| `post_revert_confirmed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 打ち消しを確認した時刻 |
| `done_conditions_rechecked` | — | `BOOLEAN` | 不可 | `false` | 完了条件の再確認結果 |
| `status` | — | `TEXT` | 不可 | `'PENDING'::text` | 処理の現在の状態 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, post_revert_evidence_id` | [`evidence`](#evidence) `(project_id, evidence_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, post_revert_snapshot_id` | [`verification_snapshots`](#verification_snapshots) `(project_id, snapshot_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, remote_target_binding_id` | [`remote_cancel_target_bindings`](#remote_cancel_target_bindings) `(project_id, binding_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, repository_id` | [`repositories`](#repositories) `(project_id, repository_id)` | 1 | 0..N | RESTRICT |
| `project_id, source_evidence_id` | [`evidence`](#evidence) `(project_id, evidence_id)` | 1 | 0..N | RESTRICT |
| `project_id, source_execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..N | RESTRICT |
| `project_id, source_snapshot_id` | [`verification_snapshots`](#verification_snapshots) `(project_id, snapshot_id)` | 1 | 0..N | RESTRICT |
| `project_id, source_task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** [`cancel_terminal_applications`](#cancel_terminal_applications)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `cancel_revert_bindings_pkey` | 主キー | `binding_id` | 全行 |
| `cancel_revert_bindings_project_id_binding_id_key` | 一意 | `project_id, binding_id` | 全行 |
| `cancel_revert_bindings_project_id_operation_id_key` | 一意 | `project_id, operation_id` | 全行 |
| `cancel_revert_bindings_project_id_revert_request_id_key` | 一意 | `project_id, revert_request_id` | 全行 |
| `cancel_revert_bindings_project_id_source_task_id_source_sna_key` | 一意 | `project_id, source_task_id, source_snapshot_id, repository_id` | 全行 |
| `cancel_revert_bindings_project_id_post_revert_evidence_id_idx` | 通常 | `project_id, post_revert_evidence_id` | 全行 |
| `cancel_revert_bindings_project_id_source_evidence_id_idx` | 通常 | `project_id, source_evidence_id` | 全行 |
| `cancel_revert_bindings_project_id_source_task_id_source_sna_idx` | 通常 | `project_id, source_task_id, source_snapshot_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー9本、チェック3件、トリガー1件）</summary>

```sql
CONSTRAINT "cancel_revert_bindings_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_revert_bindings_project_post_evidence_fkey" FOREIGN KEY (project_id, post_revert_evidence_id) REFERENCES evidence(project_id, evidence_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_revert_bindings_project_post_snapshot_fkey" FOREIGN KEY (project_id, post_revert_snapshot_id) REFERENCES verification_snapshots(project_id, snapshot_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_revert_bindings_project_remote_target_binding_fkey" FOREIGN KEY (project_id, remote_target_binding_id) REFERENCES remote_cancel_target_bindings(project_id, binding_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_revert_bindings_project_repository_fkey" FOREIGN KEY (project_id, repository_id) REFERENCES repositories(project_id, repository_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_revert_bindings_project_source_evidence_fkey" FOREIGN KEY (project_id, source_evidence_id) REFERENCES evidence(project_id, evidence_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_revert_bindings_project_source_execution_fkey" FOREIGN KEY (project_id, source_execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_revert_bindings_project_source_snapshot_fkey" FOREIGN KEY (project_id, source_snapshot_id) REFERENCES verification_snapshots(project_id, snapshot_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_revert_bindings_project_source_task_fkey" FOREIGN KEY (project_id, source_task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_revert_bindings_identity_check" CHECK (length(btrim(binding_id)) > 0 AND length(btrim(project_id)) > 0 AND length(btrim(source_task_id)) > 0 AND length(btrim(source_execution_id)) > 0 AND length(btrim(source_snapshot_id)) > 0 AND length(btrim(repository_id)) > 0 AND length(btrim(source_evidence_id)) > 0 AND length(btrim(revert_request_id)) > 0 AND length(btrim(operation_id)) > 0 AND length(btrim(base_branch)) > 0 AND length(btrim(remote_commit_sha)) > 0 AND length(btrim(integrated_commit_sha)) > 0 AND length(btrim(method)) > 0 AND length(btrim(content_identifier)) > 0 AND (remote_target_binding_id IS NULL OR length(btrim(remote_target_binding_id)) > 0) AND (post_revert_snapshot_id IS NULL OR length(btrim(post_revert_snapshot_id)) > 0) AND (post_revert_evidence_id IS NULL OR length(btrim(post_revert_evidence_id)) > 0) AND (post_revert_evidence_digest IS NULL OR length(btrim(post_revert_evidence_digest)) > 0) AND (post_revert_content_identifier IS NULL OR length(btrim(post_revert_content_identifier)) > 0) AND (post_revert_remote_commit_sha IS NULL OR length(btrim(post_revert_remote_commit_sha)) > 0) AND (post_revert_integrated_commit_sha IS NULL OR length(btrim(post_revert_integrated_commit_sha)) > 0) AND (post_revert_base_branch IS NULL OR length(btrim(post_revert_base_branch)) > 0))

CONSTRAINT "cancel_revert_bindings_safe_value_check" CHECK (binding_id !~ '[[:space:][:cntrl:]\\/]'::text AND project_id !~ '[[:space:][:cntrl:]\\/]'::text AND source_task_id !~ '[[:space:][:cntrl:]\\/]'::text AND source_execution_id !~ '[[:space:][:cntrl:]\\/]'::text AND source_snapshot_id !~ '[[:space:][:cntrl:]\\/]'::text AND repository_id !~ '[[:space:][:cntrl:]\\/]'::text AND source_evidence_id !~ '[[:space:][:cntrl:]\\/]'::text AND revert_request_id !~ '[[:space:][:cntrl:]\\/]'::text AND operation_id !~ '[[:space:][:cntrl:]\\/]'::text AND base_branch !~ '[[:space:][:cntrl:]]'::text AND remote_commit_sha !~ '[[:space:][:cntrl:]\\/]'::text AND integrated_commit_sha !~ '[[:space:][:cntrl:]\\/]'::text AND method !~ '[[:space:][:cntrl:]\\/]'::text AND content_identifier !~ '[[:space:][:cntrl:]\\/]'::text AND (remote_target_binding_id IS NULL OR remote_target_binding_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (post_revert_snapshot_id IS NULL OR post_revert_snapshot_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (post_revert_evidence_id IS NULL OR post_revert_evidence_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (post_revert_evidence_digest IS NULL OR post_revert_evidence_digest !~ '[[:space:][:cntrl:]\\/]'::text) AND (post_revert_content_identifier IS NULL OR post_revert_content_identifier !~ '[[:space:][:cntrl:]\\/]'::text) AND (post_revert_remote_commit_sha IS NULL OR post_revert_remote_commit_sha !~ '[[:space:][:cntrl:]\\/]'::text) AND (post_revert_integrated_commit_sha IS NULL OR post_revert_integrated_commit_sha !~ '[[:space:][:cntrl:]\\/]'::text) AND (post_revert_base_branch IS NULL OR post_revert_base_branch !~ '[[:space:][:cntrl:]]'::text) AND binding_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND project_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND source_task_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND source_execution_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND source_snapshot_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND repository_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND source_evidence_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND revert_request_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND operation_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND base_branch !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND remote_commit_sha !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND integrated_commit_sha !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND content_identifier !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND concat_ws('|'::text, binding_id, project_id, source_task_id, source_execution_id, source_snapshot_id, repository_id, source_evidence_id, remote_target_binding_id, revert_request_id, operation_id, base_branch, remote_commit_sha, integrated_commit_sha, method, content_identifier, post_revert_snapshot_id, post_revert_evidence_id, post_revert_evidence_digest, post_revert_content_identifier, post_revert_remote_commit_sha, post_revert_integrated_commit_sha, post_revert_base_branch, post_revert_method) !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=]|(?:https?|ssh|git)://)'::text)

CONSTRAINT "cancel_revert_bindings_state_check" CHECK (binding_version = 1 AND length(base_branch) >= 1 AND length(base_branch) <= 512 AND base_branch ~ '^[A-Za-z0-9][A-Za-z0-9._/-]*$'::text AND base_branch !~ '[.][.]'::text AND base_branch !~ '//'::text AND base_branch !~ '/$'::text AND base_branch !~ '[.]$'::text AND base_branch !~ '[.]lock$'::text AND remote_commit_sha ~ '^[A-Fa-f0-9]{40,64}$'::text AND integrated_commit_sha ~ '^[A-Fa-f0-9]{40,64}$'::text AND (post_revert_remote_commit_sha IS NULL OR post_revert_remote_commit_sha ~ '^[A-Fa-f0-9]{40,64}$'::text) AND (post_revert_integrated_commit_sha IS NULL OR post_revert_integrated_commit_sha ~ '^[A-Fa-f0-9]{40,64}$'::text) AND (method = ANY (ARRAY['MERGE'::text, 'SQUASH'::text, 'CHERRY_PICK'::text])) AND (post_revert_method IS NULL OR (post_revert_method = ANY (ARRAY['MERGE'::text, 'SQUASH'::text, 'CHERRY_PICK'::text]))) AND (status = ANY (ARRAY['PENDING'::text, 'HANDOFF_PENDING'::text, 'HANDOFF_SENT'::text, 'RECONCILIATION_REQUIRED'::text, 'POST_REVERT_READY'::text])) AND version >= 0 AND (pull_request_number IS NULL OR pull_request_number > 0) AND (status <> 'POST_REVERT_READY'::text OR post_revert_snapshot_id IS NOT NULL AND post_revert_evidence_id IS NOT NULL AND post_revert_evidence_digest IS NOT NULL AND post_revert_content_identifier IS NOT NULL AND post_revert_remote_commit_sha IS NOT NULL AND post_revert_integrated_commit_sha IS NOT NULL AND post_revert_base_branch IS NOT NULL AND post_revert_method IS NOT NULL AND post_revert_confirmed_at IS NOT NULL AND done_conditions_rechecked = true) AND (post_revert_snapshot_id IS NULL OR post_revert_evidence_id IS NOT NULL) AND (post_revert_evidence_id IS NULL OR post_revert_snapshot_id IS NOT NULL) AND updated_at >= created_at)

CREATE TRIGGER cancel_revert_bindings_source_immutability_guard BEFORE UPDATE ON cancel_revert_bindings FOR EACH ROW EXECUTE FUNCTION awop_cancel_revert_bindings_update_guard()
```

</details>

[索引へ](#テーブル索引) ｜ [作成 40](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000040_awop_07_12_r5_cancel_revert_binding/migration.sql)

### cancel_reviews

**取消しの確認** ｜ 人の判断と取消し ｜ [物理ER図 取消しの確認とリモート操作](./README.md#物理er図-取消しの確認とリモート操作)

チケットの取消しについて判断した人、結果、理由を記録する。

主キー `cancel_review_id` ｜ 11列 ｜ 外部キー4本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `cancel_review_id` | PK | `TEXT` | 不可 | — | 取消し確認のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 可 | — | 実行のID |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `decision` | — | `TEXT` | 可 | — | 判断の内容 |
| `decided_by_user_id` | FK | `TEXT` | 可 | — | 判断した利用者 |
| `reason` | — | `TEXT` | 可 | — | 判断または操作の理由 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `decided_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 判断を記録した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `decided_by_user_id` | [`users`](#users) `(user_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** [`remote_cancel_handoffs`](#remote_cancel_handoffs)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `cancel_reviews_pkey` | 主キー | `cancel_review_id` | 全行 |
| `cancel_reviews_open_task_key` | 条件付き一意 | `project_id, task_id` | `status = 'OPEN'::text` |
| `cancel_reviews_project_id_cancel_review_id_key` | 一意 | `project_id, cancel_review_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー4本、チェック5件、トリガー0件）</summary>

```sql
CONSTRAINT "cancel_reviews_decided_by_user_id_fkey" FOREIGN KEY (decided_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_reviews_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_reviews_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_reviews_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_reviews_decision_check" CHECK (decision IS NULL OR (decision = ANY (ARRAY['KEEP_CHANGES'::text, 'CANCEL'::text])))

CONSTRAINT "cancel_reviews_decision_fields_check" CHECK (decision IS NULL AND decided_by_user_id IS NULL AND decided_at IS NULL OR decision IS NOT NULL AND decided_by_user_id IS NOT NULL AND decided_at IS NOT NULL)

CONSTRAINT "cancel_reviews_open_fields_check" CHECK (status = 'OPEN'::text AND decision IS NULL AND decided_by_user_id IS NULL AND decided_at IS NULL OR status <> 'OPEN'::text)

CONSTRAINT "cancel_reviews_status_check" CHECK (status = ANY (ARRAY['OPEN'::text, 'DECIDED'::text, 'SUPERSEDED'::text]))

CONSTRAINT "cancel_reviews_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### cancel_terminal_applications

**取消しの確定** ｜ 人の判断と取消し ｜ [物理ER図 変更の打ち消しと検証](./README.md#物理er図-変更の打ち消しと検証)

チケットの終了に使った処理、対象の版、完了の根拠を記録する。

主キー `terminal_application_id` ｜ 22列 ｜ 外部キー9本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `application_version` | — | `INTEGER` | 不可 | `1` | 適用記録の形式の版 |
| `terminal_application_id` | PK | `TEXT` | 不可 | — | 取消し確定記録のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `terminal_operation_id` | — | `TEXT` | 不可 | — | 終了を確定する操作ID |
| `terminal_kind` | — | `TEXT` | 不可 | — | 確定した終了の種別 |
| `snapshot_id` | FK | `TEXT` | 不可 | — | 検証時点の記録ID |
| `execution_id` | FK | `TEXT` | 不可 | — | 実行のID |
| `close_operation_id` | — | `TEXT` | 可 | — | クローズ操作のID |
| `close_evidence_id` | FK | `TEXT` | 可 | — | クローズ操作の証跡ID |
| `close_evidence_digest` | — | `TEXT` | 可 | — | クローズ操作の証跡の照合値 |
| `delete_operation_id` | — | `TEXT` | 可 | — | 削除操作のID |
| `delete_evidence_id` | FK | `TEXT` | 可 | — | 削除操作の証跡ID |
| `delete_evidence_digest` | — | `TEXT` | 可 | — | 削除操作の証跡の照合値 |
| `revert_binding_id` | FK | `TEXT` | 可 | — | 打ち消し操作の対応ID |
| `post_revert_snapshot_id` | FK | `TEXT` | 可 | — | 打ち消し後の検証記録 |
| `post_revert_evidence_id` | FK | `TEXT` | 可 | — | 打ち消し後の証跡ID |
| `post_revert_evidence_digest` | — | `TEXT` | 可 | — | 打ち消し後の証跡の照合値 |
| `terminal_task_version` | — | `INTEGER` | 不可 | — | 終了確定時のチケットの版 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, close_evidence_id` | [`evidence`](#evidence) `(project_id, evidence_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, delete_evidence_id` | [`evidence`](#evidence) `(project_id, evidence_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, post_revert_evidence_id` | [`evidence`](#evidence) `(project_id, evidence_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, post_revert_snapshot_id` | [`verification_snapshots`](#verification_snapshots) `(project_id, snapshot_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, revert_binding_id` | [`cancel_revert_bindings`](#cancel_revert_bindings) `(project_id, binding_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, snapshot_id` | [`verification_snapshots`](#verification_snapshots) `(project_id, snapshot_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** [`task_dependency_notifications`](#task_dependency_notifications)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `cancel_terminal_applications_pkey` | 主キー | `terminal_application_id` | 全行 |
| `cancel_terminal_applications_project_application_key` | 一意 | `project_id, terminal_application_id` | 全行 |
| `cancel_terminal_applications_project_operation_key` | 一意 | `project_id, terminal_operation_id` | 全行 |
| `cancel_terminal_applications_project_task_operation_key` | 一意 | `project_id, task_id, terminal_operation_id` | 全行 |
| `cancel_terminal_applications_project_task_kind_idx` | 通常 | `project_id, task_id, terminal_kind` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー9本、チェック3件、トリガー1件）</summary>

```sql
CONSTRAINT "cancel_terminal_applications_project_close_evidence_fkey" FOREIGN KEY (project_id, close_evidence_id) REFERENCES evidence(project_id, evidence_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_terminal_applications_project_delete_evidence_fkey" FOREIGN KEY (project_id, delete_evidence_id) REFERENCES evidence(project_id, evidence_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_terminal_applications_project_execution_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_terminal_applications_project_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_terminal_applications_project_post_evidence_fkey" FOREIGN KEY (project_id, post_revert_evidence_id) REFERENCES evidence(project_id, evidence_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_terminal_applications_project_post_snapshot_fkey" FOREIGN KEY (project_id, post_revert_snapshot_id) REFERENCES verification_snapshots(project_id, snapshot_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_terminal_applications_project_revert_binding_fkey" FOREIGN KEY (project_id, revert_binding_id) REFERENCES cancel_revert_bindings(project_id, binding_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_terminal_applications_project_snapshot_fkey" FOREIGN KEY (project_id, snapshot_id) REFERENCES verification_snapshots(project_id, snapshot_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_terminal_applications_project_task_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "cancel_terminal_applications_identity_check" CHECK (length(btrim(terminal_application_id)) > 0 AND length(btrim(project_id)) > 0 AND length(btrim(task_id)) > 0 AND length(btrim(terminal_operation_id)) > 0 AND length(btrim(terminal_kind)) > 0 AND length(btrim(snapshot_id)) > 0 AND length(btrim(execution_id)) > 0 AND (close_operation_id IS NULL OR length(btrim(close_operation_id)) > 0) AND (close_evidence_id IS NULL OR length(btrim(close_evidence_id)) > 0) AND (close_evidence_digest IS NULL OR length(btrim(close_evidence_digest)) > 0) AND (delete_operation_id IS NULL OR length(btrim(delete_operation_id)) > 0) AND (delete_evidence_id IS NULL OR length(btrim(delete_evidence_id)) > 0) AND (delete_evidence_digest IS NULL OR length(btrim(delete_evidence_digest)) > 0) AND (revert_binding_id IS NULL OR length(btrim(revert_binding_id)) > 0) AND (post_revert_snapshot_id IS NULL OR length(btrim(post_revert_snapshot_id)) > 0) AND (post_revert_evidence_id IS NULL OR length(btrim(post_revert_evidence_id)) > 0) AND (post_revert_evidence_digest IS NULL OR length(btrim(post_revert_evidence_digest)) > 0))

CONSTRAINT "cancel_terminal_applications_safe_value_check" CHECK (terminal_application_id !~ '[[:space:][:cntrl:]\\/]'::text AND project_id !~ '[[:space:][:cntrl:]\\/]'::text AND task_id !~ '[[:space:][:cntrl:]\\/]'::text AND terminal_operation_id !~ '[[:space:][:cntrl:]\\/]'::text AND terminal_kind !~ '[[:space:][:cntrl:]\\/]'::text AND snapshot_id !~ '[[:space:][:cntrl:]\\/]'::text AND execution_id !~ '[[:space:][:cntrl:]\\/]'::text AND (close_operation_id IS NULL OR close_operation_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (close_evidence_id IS NULL OR close_evidence_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (close_evidence_digest IS NULL OR close_evidence_digest !~ '[[:space:][:cntrl:]\\/]'::text) AND (delete_operation_id IS NULL OR delete_operation_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (delete_evidence_id IS NULL OR delete_evidence_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (delete_evidence_digest IS NULL OR delete_evidence_digest !~ '[[:space:][:cntrl:]\\/]'::text) AND (revert_binding_id IS NULL OR revert_binding_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (post_revert_snapshot_id IS NULL OR post_revert_snapshot_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (post_revert_evidence_id IS NULL OR post_revert_evidence_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (post_revert_evidence_digest IS NULL OR post_revert_evidence_digest !~ '[[:space:][:cntrl:]\\/]'::text) AND concat_ws('|'::text, terminal_application_id, project_id, task_id, terminal_operation_id, snapshot_id, execution_id, close_operation_id, close_evidence_id, close_evidence_digest, delete_operation_id, delete_evidence_id, delete_evidence_digest, revert_binding_id, post_revert_snapshot_id, post_revert_evidence_id, post_revert_evidence_digest) !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=]|(?:https?|ssh|git)://)'::text)

CONSTRAINT "cancel_terminal_applications_state_check" CHECK (application_version = 1 AND (terminal_kind = ANY (ARRAY['REMOTE_CLOSE_DELETE'::text, 'INTEGRATED_REVERT'::text])) AND version >= 0 AND terminal_task_version > 0 AND updated_at >= created_at AND (terminal_kind = 'REMOTE_CLOSE_DELETE'::text AND execution_id IS NOT NULL AND close_operation_id IS NOT NULL AND close_evidence_id IS NOT NULL AND delete_operation_id IS NOT NULL AND delete_evidence_id IS NOT NULL AND revert_binding_id IS NULL AND post_revert_snapshot_id IS NULL AND post_revert_evidence_id IS NULL AND post_revert_evidence_digest IS NULL OR terminal_kind = 'INTEGRATED_REVERT'::text AND execution_id IS NOT NULL AND revert_binding_id IS NOT NULL AND post_revert_evidence_id IS NOT NULL AND post_revert_evidence_digest IS NOT NULL AND close_operation_id IS NULL AND close_evidence_id IS NULL AND close_evidence_digest IS NULL AND delete_operation_id IS NULL AND delete_evidence_id IS NULL AND delete_evidence_digest IS NULL))

CREATE TRIGGER cancel_terminal_applications_update_guard BEFORE UPDATE ON cancel_terminal_applications FOR EACH ROW EXECUTE FUNCTION awop_cancel_terminal_applications_update_guard()
```

</details>

[索引へ](#テーブル索引) ｜ [作成 41](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000041_awop_07_12_r4_atomic_cancel_terminal/migration.sql) ｜ [変更 44](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000044_awop_07_12_revert_result_terminal/migration.sql)

### change_reservations

**変更範囲の予約** ｜ 待ち順と受領 ｜ [物理ER図 実行枠と変更範囲の予約](./README.md#物理er図-実行枠と変更範囲の予約)

作業が同じ範囲への変更と競合しないように、読取・書込範囲を確保する。

主キー `change_reservation_id` ｜ 12列 ｜ 外部キー4本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `change_reservation_id` | PK | `TEXT` | 不可 | — | 変更範囲の予約ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `claim_id` | FK | `TEXT` | 不可 | — | チケット受領のID |
| `repository_id` | FK | `TEXT` | 不可 | — | 対象リポジトリのID |
| `reservation_kind` | — | `TEXT` | 不可 | — | 読取または書込の区分 |
| `range` | — | `JSONB` | 不可 | — | 予約する変更範囲 |
| `base_commit_sha` | — | `TEXT` | 不可 | — | 比較の基準となるコミット |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `reserved_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 予約した時刻 |
| `released_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 占有を解放した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, claim_id` | [`claims`](#claims) `(project_id, claim_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, repository_id` | [`repositories`](#repositories) `(project_id, repository_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `change_reservations_pkey` | 主キー | `change_reservation_id` | 全行 |
| `change_reservations_active_range_key` | 条件付き一意 | `project_id, repository_id, md5(range::text)` | `(status = ANY (ARRAY['HELD'::text, 'REVIEW'::text])) AND reservation_kind = 'WRITE'::text` |
| `change_reservations_project_id_change_reservation_id_key` | 一意 | `project_id, change_reservation_id` | 全行 |
| `change_reservations_project_id_repository_id_status_release_idx` | 通常 | `project_id, repository_id, status, released_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー4本、チェック5件、トリガー0件）</summary>

```sql
CONSTRAINT "change_reservations_project_id_claim_id_fkey" FOREIGN KEY (project_id, claim_id) REFERENCES claims(project_id, claim_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "change_reservations_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "change_reservations_project_id_repository_id_fkey" FOREIGN KEY (project_id, repository_id) REFERENCES repositories(project_id, repository_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "change_reservations_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "change_reservations_base_commit_sha_nonempty" CHECK (length(btrim(base_commit_sha)) > 0)

CONSTRAINT "change_reservations_kind_check" CHECK (reservation_kind = ANY (ARRAY['READ'::text, 'WRITE'::text]))

CONSTRAINT "change_reservations_range_json_check" CHECK (jsonb_typeof(range) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "change_reservations_status_check" CHECK (status = ANY (ARRAY['HELD'::text, 'RELEASED'::text, 'REVIEW'::text, 'INVALIDATED'::text]))

CONSTRAINT "change_reservations_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### checkpoint_metadata

**再開地点** ｜ 実行と再開 ｜ [物理ER図 実行指示と再開地点](./README.md#物理er図-実行指示と再開地点)

中断した作業を再開できるか確認するため、端末と作業ツリーの照合値を保持する。

主キー `checkpoint_id` ｜ 16列 ｜ 外部キー7本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `checkpoint_id` | PK | `TEXT` | 不可 | — | 再開地点のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 不可 | — | 実行のID |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `runner_session_id` | FK | `TEXT` | 不可 | — | Runnerの接続ID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `repository_id` | FK | `TEXT` | 不可 | — | 対象リポジトリのID |
| `base_commit_sha` | — | `TEXT` | 不可 | — | 比較の基準となるコミット |
| `branch_name` | — | `TEXT` | 不可 | — | ブランチ名 |
| `checkpoint_digest` | — | `TEXT` | 不可 | — | 再開情報の照合値 |
| `worktree_state_digest` | — | `TEXT` | 不可 | — | 作業ツリーの状態の照合値 |
| `completed_operation_sequence` | — | `BIGINT` | 不可 | — | 完了済みの操作連番 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `verified_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 検証した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, repository_id` | [`repositories`](#repositories) `(project_id, repository_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |
| `runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_session_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `checkpoint_metadata_pkey` | 主キー | `checkpoint_id` | 全行 |
| `checkpoint_metadata_latest_key` | 条件付き一意 | `project_id, task_id, execution_id` | `status = 'SAVED'::text` |
| `checkpoint_metadata_project_id_checkpoint_id_key` | 一意 | `project_id, checkpoint_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー7本、チェック7件、トリガー0件）</summary>

```sql
CONSTRAINT "checkpoint_metadata_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "checkpoint_metadata_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "checkpoint_metadata_project_id_repository_id_fkey" FOREIGN KEY (project_id, repository_id) REFERENCES repositories(project_id, repository_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "checkpoint_metadata_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "checkpoint_metadata_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "checkpoint_metadata_runner_id_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "checkpoint_metadata_runner_session_id_fkey" FOREIGN KEY (runner_session_id) REFERENCES runner_sessions(runner_session_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "checkpoint_metadata_base_commit_sha_nonempty" CHECK (length(btrim(base_commit_sha)) > 0)

CONSTRAINT "checkpoint_metadata_branch_name_nonempty" CHECK (length(btrim(branch_name)) > 0)

CONSTRAINT "checkpoint_metadata_checkpoint_digest_nonempty" CHECK (length(btrim(checkpoint_digest)) > 0)

CONSTRAINT "checkpoint_metadata_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "checkpoint_metadata_sequence_nonnegative" CHECK (completed_operation_sequence >= 0)

CONSTRAINT "checkpoint_metadata_status_check" CHECK (status = ANY (ARRAY['SAVED'::text, 'VERIFIED'::text, 'STALE'::text, 'INVALIDATED'::text]))

CONSTRAINT "checkpoint_metadata_worktree_state_digest_nonempty" CHECK (length(btrim(worktree_state_digest)) > 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### claims

**受領履歴** ｜ 待ち順と受領 ｜ [物理ER図 チケットの受領と実行](./README.md#物理er図-チケットの受領と実行)

チケットを受領した人、Runner、確定と解放の時刻を記録する。

主キー `claim_id` ｜ 10列 ｜ 外部キー5本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `claim_id` | PK | `TEXT` | 不可 | — | チケット受領のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `assignee_user_id` | FK | `TEXT` | 不可 | — | 作業の担当者 |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `claimed_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 処理を引き受けた時刻 |
| `released_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 占有を解放した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `assignee_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |

**参照元** [`change_reservations`](#change_reservations)、[`executions`](#executions)、[`leases`](#leases)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `claims_pkey` | 主キー | `claim_id` | 全行 |
| `claims_active_task_key` | 条件付き一意 | `project_id, task_id` | `released_at IS NULL` |
| `claims_current_task_key` | 条件付き一意 | `project_id, task_id` | `status = ANY (ARRAY['ACTIVE'::text, 'WAITING'::text])` |
| `claims_project_id_claim_id_key` | 一意 | `project_id, claim_id` | 全行 |
| `claims_project_id_task_id_status_released_at_idx` | 通常 | `project_id, task_id, status, released_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー5本、チェック4件、トリガー0件）</summary>

```sql
CONSTRAINT "claims_assignee_user_id_fkey" FOREIGN KEY (assignee_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "claims_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "claims_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "claims_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "claims_runner_id_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "claims_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "claims_released_at_check" CHECK ((status = ANY (ARRAY['ACTIVE'::text, 'WAITING'::text])) AND released_at IS NULL OR (status <> ALL (ARRAY['ACTIVE'::text, 'WAITING'::text])) AND released_at IS NOT NULL)

CONSTRAINT "claims_status_check" CHECK (status = ANY (ARRAY['ACTIVE'::text, 'WAITING'::text, 'RELEASED'::text, 'COMPLETED'::text, 'CANCELED'::text, 'INVALIDATED'::text]))

CONSTRAINT "claims_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### clarifying_questions

**確認事項** ｜ 依頼と契約 ｜ [物理ER図 依頼と相談の記録](./README.md#物理er図-依頼と相談の記録)

依頼の不明点、回答の方法、解決した時刻を記録する。

主キー `clarifying_question_id` ｜ 13列 ｜ 外部キー1本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `clarifying_question_id` | PK | `TEXT` | 不可 | — | 確認事項のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `request_id` | FK | `TEXT` | 不可 | — | 依頼のID |
| `question` | — | `TEXT` | 不可 | — | 利用者への質問 |
| `answer_method` | — | `JSONB` | 不可 | — | 回答の受け付け方 |
| `resolution_target` | — | `TEXT` | 不可 | — | 回答により確定する対象 |
| `reason` | — | `TEXT` | 不可 | — | 判断または操作の理由 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `resolved_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 解決した時刻 |
| `answered_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 回答を確定した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, request_id` | [`requests`](#requests) `(project_id, request_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `clarifying_questions_pkey` | 主キー | `clarifying_question_id` | 全行 |
| `clarifying_questions_project_id_clarifying_question_id_key` | 一意 | `project_id, clarifying_question_id` | 全行 |
| `clarifying_questions_project_id_request_id_status_idx` | 通常 | `project_id, request_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー1本、チェック10件、トリガー0件）</summary>

```sql
CONSTRAINT "clarifying_questions_project_id_request_id_fkey" FOREIGN KEY (project_id, request_id) REFERENCES requests(project_id, request_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "clarifying_questions_answer_method_object_check" CHECK (jsonb_typeof(answer_method) = 'object'::text)

CONSTRAINT "clarifying_questions_id_nonempty" CHECK (length(btrim(clarifying_question_id)) > 0)

CONSTRAINT "clarifying_questions_project_id_nonempty" CHECK (length(btrim(project_id)) > 0)

CONSTRAINT "clarifying_questions_question_nonempty" CHECK (length(btrim(question)) > 0)

CONSTRAINT "clarifying_questions_reason_check" CHECK (reason = ANY (ARRAY['MISSING_INFORMATION'::text, 'AMBIGUITY'::text, 'CONTRADICTION'::text, 'PRIORITY_UNRESOLVED'::text]))

CONSTRAINT "clarifying_questions_request_id_nonempty" CHECK (length(btrim(request_id)) > 0)

CONSTRAINT "clarifying_questions_resolution_target_nonempty" CHECK (length(btrim(resolution_target)) > 0)

CONSTRAINT "clarifying_questions_resolved_at_check" CHECK (status = 'OPEN'::text AND resolved_at IS NULL OR status = 'RESOLVED'::text AND resolved_at IS NOT NULL)

CONSTRAINT "clarifying_questions_status_check" CHECK (status = ANY (ARRAY['OPEN'::text, 'RESOLVED'::text]))

CONSTRAINT "clarifying_questions_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 27](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000027_awop_03_03_clarifying_state_guard/migration.sql) ｜ [変更 20261005143000](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/20261005143000_clarifying_question_answered_at/migration.sql)

### command_outbox

**実行指示** ｜ 実行と再開 ｜ [物理ER図 実行指示と再開地点](./README.md#物理er図-実行指示と再開地点)

Runnerへの指示を送信前に記録し、再送時も元の操作を識別する。

主キー `command_id` ｜ 22列 ｜ 外部キー5本 ｜ 索引8本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `command_id` | PK | `TEXT` | 不可 | — | 処理指示のID |
| `operation_id` | — | `TEXT` | 不可 | — | 再送をまたいで使う操作ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 不可 | — | 実行のID |
| `runner_session_id` | FK | `TEXT` | 不可 | — | Runnerの接続ID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `command_kind` | — | `TEXT` | 不可 | — | 指示の区分 |
| `schema_version` | — | `INTEGER` | 不可 | — | 記録形式の版 |
| `payload_digest` | — | `TEXT` | 不可 | — | 送受信した内容の照合値 |
| `safe_parameters` | — | `JSONB` | 可 | — | 操作に必要な保存可能な引数 |
| `sequence` | — | `BIGINT` | 不可 | — | 記録または操作の順序 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `sent_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 送信した時刻 |
| `acknowledged_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 受領確認を受けた時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `expected_task_version` | — | `INTEGER` | 可 | — | 前提とするチケットの版 |
| `expected_queue_version` | — | `INTEGER` | 可 | — | 前提とする待ち行列の版 |
| `result_task_version` | — | `INTEGER` | 可 | — | 処理後のチケットの版 |
| `result_queue_version` | — | `INTEGER` | 可 | — | 処理後の待ち行列の版 |
| `result_lease_expires_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 結果の処理権が切れる時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_session_id)` | 1 | 0..N | RESTRICT |

**参照元** [`operation_results`](#operation_results)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `command_outbox_pkey` | 主キー | `command_id` | 全行 |
| `command_outbox_project_id_command_id_key` | 一意 | `project_id, command_id` | 全行 |
| `command_outbox_project_id_execution_id_sequence_key` | 一意 | `project_id, execution_id, sequence` | 全行 |
| `command_outbox_project_id_operation_id_key` | 一意 | `project_id, operation_id` | 全行 |
| `command_outbox_project_id_status_created_at_idx` | 通常 | `project_id, status, created_at` | 全行 |
| `command_outbox_restore_generation_status_idx` | 通常 | `restore_generation, status` | 全行 |
| `command_outbox_runner_session_id_status_idx` | 通常 | `runner_session_id, status` | 全行 |
| `command_outbox_unnotified_order_idx` | 通常 | `project_id, status, created_at, sequence, command_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー5本、チェック14件、トリガー0件）</summary>

```sql
CONSTRAINT "command_outbox_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "command_outbox_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "command_outbox_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "command_outbox_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "command_outbox_runner_session_id_fkey" FOREIGN KEY (runner_session_id) REFERENCES runner_sessions(runner_session_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "command_outbox_acknowledgement_timestamp_check" CHECK (acknowledged_at IS NULL OR sent_at IS NOT NULL AND acknowledged_at >= sent_at)

CONSTRAINT "command_outbox_command_kind_check" CHECK (command_kind = ANY (ARRAY['START'::text, 'STOP'::text, 'CHECKPOINT'::text, 'VALIDATE'::text, 'FINALIZE'::text, 'RECONCILE'::text, 'OTHER'::text]))

CONSTRAINT "command_outbox_created_before_sent_check" CHECK (sent_at IS NULL OR sent_at >= created_at)

CONSTRAINT "command_outbox_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "command_outbox_identity_fields_nonempty" CHECK (length(btrim(command_id)) > 0 AND length(btrim(operation_id)) > 0 AND length(btrim(project_id)) > 0 AND length(btrim(task_id)) > 0 AND length(btrim(execution_id)) > 0 AND length(btrim(runner_session_id)) > 0)

CONSTRAINT "command_outbox_payload_digest_format" CHECK (payload_digest ~ '^sha256:[0-9a-f]{64}$'::text)

CONSTRAINT "command_outbox_payload_digest_nonempty" CHECK (length(btrim(payload_digest)) > 0)

CONSTRAINT "command_outbox_pending_timestamp_check" CHECK (status <> 'PENDING'::text OR sent_at IS NULL AND acknowledged_at IS NULL)

CONSTRAINT "command_outbox_safe_parameters_json_check" CHECK (safe_parameters IS NULL OR (jsonb_typeof(safe_parameters) = ANY (ARRAY['object'::text, 'array'::text])))

CONSTRAINT "command_outbox_schema_version_positive" CHECK (schema_version >= 1)

CONSTRAINT "command_outbox_sent_timestamp_check" CHECK (status <> 'SENT'::text OR sent_at IS NOT NULL)

CONSTRAINT "command_outbox_sequence_nonnegative" CHECK (sequence >= 0)

CONSTRAINT "command_outbox_status_check" CHECK (status = ANY (ARRAY['PENDING'::text, 'SENT'::text, 'ACKNOWLEDGED'::text, 'SUCCEEDED'::text, 'FAILED'::text, 'UNKNOWN'::text, 'INVALIDATED'::text]))

CONSTRAINT "command_outbox_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 24](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000024_awop_06_03_operation_replay_snapshot/migration.sql) ｜ [変更 29](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000029_awop_09_02_durable_command_outbox/migration.sql)

### confirmation_codes

**確認コード** ｜ プロジェクトと権限 ｜ [物理ER図 招待と確認コード](./README.md#物理er図-招待と確認コード)

招待の確認に使う照合値と、試行回数・消費状況を管理する。

主キー `confirmation_code_id` ｜ 19列 ｜ 外部キー4本 ｜ 索引8本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `confirmation_code_id` | PK | `TEXT` | 不可 | — | 確認コードのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `invite_id` | FK | `TEXT` | 不可 | — | 招待のID |
| `canonical_email` | — | `TEXT` | 不可 | — | 照合用に正規化したメールアドレス |
| `user_id` | FK | `TEXT` | 不可 | — | 対象利用者のID |
| `generation` | — | `INTEGER` | 不可 | — | 確認コードの発行世代 |
| `material_digest` | — | `TEXT` | 不可 | — | 提示値との照合に使う値 |
| `hmac_environment` | — | `TEXT` | 不可 | — | 照合値を区別する環境 |
| `hmac_purpose` | — | `TEXT` | 不可 | — | 照合値を区別する用途 |
| `digest_version` | — | `INTEGER` | 不可 | — | 照合方式の版 |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `attempt_count` | — | `INTEGER` | 不可 | — | 試行した回数 |
| `issued_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 発行した時刻 |
| `expires_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 有効期限 |
| `consumed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 一度限りの情報を使用した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, invite_id` | [`invites`](#invites) `(project_id, invite_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `confirmation_codes_pkey` | 主キー | `confirmation_code_id` | 全行 |
| `confirmation_codes_hmac_environment_hmac_purpose_digest_ver_key` | 一意 | `hmac_environment, hmac_purpose, digest_version, material_digest` | 全行 |
| `confirmation_codes_project_id_confirmation_code_id_key` | 一意 | `project_id, confirmation_code_id` | 全行 |
| `confirmation_codes_project_id_invite_id_generation_key` | 一意 | `project_id, invite_id, generation` | 全行 |
| `confirmation_codes_project_id_invite_id_status_generation_idx` | 通常 | `project_id, invite_id, status, generation` | 全行 |
| `confirmation_codes_project_id_status_expires_at_idx` | 通常 | `project_id, status, expires_at` | 全行 |
| `confirmation_codes_restore_generation_status_idx` | 通常 | `restore_generation, status` | 全行 |
| `confirmation_codes_user_id_status_idx` | 通常 | `user_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー4本、チェック12件、トリガー0件）</summary>

```sql
CONSTRAINT "confirmation_codes_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "confirmation_codes_project_id_invite_id_fkey" FOREIGN KEY (project_id, invite_id) REFERENCES invites(project_id, invite_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "confirmation_codes_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "confirmation_codes_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "confirmation_codes_attempt_count_check" CHECK (attempt_count >= 0 AND attempt_count <= 5)

CONSTRAINT "confirmation_codes_canonical_email_check" CHECK (length(canonical_email) >= 3 AND length(canonical_email) <= 320 AND canonical_email = lower(canonical_email) AND canonical_email !~ '[[:space:]]'::text AND canonical_email !~ '[[:cntrl:]]'::text AND canonical_email ~ '^[^@[:space:]]+@[^@[:space:]]+$'::text)

CONSTRAINT "confirmation_codes_consumed_at_state_check" CHECK ((status = 'CONSUMED'::text) = (consumed_at IS NOT NULL))

CONSTRAINT "confirmation_codes_digest_version_check" CHECK (digest_version = 1)

CONSTRAINT "confirmation_codes_expiry_exactly_ten_minutes" CHECK (expires_at = (issued_at + '00:10:00'::interval))

CONSTRAINT "confirmation_codes_generation_check" CHECK (generation >= 1 AND generation <= 4)

CONSTRAINT "confirmation_codes_hmac_environment_check" CHECK (length(hmac_environment) >= 1 AND length(hmac_environment) <= 512 AND hmac_environment = btrim(hmac_environment) AND hmac_environment !~ '[[:space:]]'::text AND hmac_environment !~ '[[:cntrl:]]'::text)

CONSTRAINT "confirmation_codes_hmac_purpose_check" CHECK (hmac_purpose = 'confirmation-code'::text)

CONSTRAINT "confirmation_codes_material_digest_check" CHECK (material_digest ~ '^[0-9a-f]{64}$'::text)

CONSTRAINT "confirmation_codes_pending_attempt_state_check" CHECK ((status <> 'PENDING'::text OR attempt_count < 5) AND (status <> 'EXHAUSTED'::text OR attempt_count = 5) AND (status <> 'CONSUMED'::text OR attempt_count >= 1))

CONSTRAINT "confirmation_codes_status_check" CHECK (status = ANY (ARRAY['PENDING'::text, 'CONSUMED'::text, 'EXHAUSTED'::text, 'REVOKED'::text, 'EXPIRED'::text]))

CONSTRAINT "confirmation_codes_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 11](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000011_awop_02_06_confirmation_code/migration.sql)

### conflict_decisions

**競合の判定** ｜ 待ち順と受領 ｜ [物理ER図 待ち順と競合の判定](./README.md#物理er図-待ち順と競合の判定)

判定時の入力と結果、競合相手、解除条件を保存する。

主キー `conflict_decision_id` ｜ 19列 ｜ 外部キー3本 ｜ 索引6本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `conflict_decision_id` | PK | `TEXT` | 不可 | — | 競合判定のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `schema_version` | — | `INTEGER` | 不可 | — | 記録形式の版 |
| `result` | — | `TEXT` | 不可 | — | 処理結果の内容 |
| `reason` | — | `TEXT` | 不可 | — | 判断または操作の理由 |
| `release_condition` | — | `TEXT` | 不可 | — | 待機を解除する条件 |
| `evidence` | — | `JSONB` | 不可 | — | 判断に用いた根拠 |
| `conflicting_task_ids` | — | `JSONB` | 不可 | — | 競合するチケットの一覧 |
| `target_node_ids` | — | `JSONB` | 不可 | — | 判定対象の要素一覧 |
| `decided_by` | — | `TEXT` | 不可 | — | 判定した主体 |
| `decided_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 判断を記録した時刻 |
| `input_snapshot_id` | — | `TEXT` | 不可 | — | 判定入力の記録ID |
| `input_snapshot_hash` | — | `TEXT` | 不可 | — | 判定入力の照合値 |
| `input_snapshot` | — | `JSONB` | 不可 | — | 判定時の入力の写し |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `conflict_decisions_pkey` | 主キー | `conflict_decision_id` | 全行 |
| `conflict_decisions_project_id_conflict_decision_id_key` | 一意 | `project_id, conflict_decision_id` | 全行 |
| `conflict_decisions_project_id_input_snapshot_id_key` | 一意 | `project_id, input_snapshot_id` | 全行 |
| `conflict_decisions_project_id_result_created_at_idx` | 通常 | `project_id, result, created_at` | 全行 |
| `conflict_decisions_project_id_task_id_created_at_idx` | 通常 | `project_id, task_id, created_at` | 全行 |
| `conflict_decisions_restore_generation_result_idx` | 通常 | `restore_generation, result` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック11件、トリガー0件）</summary>

```sql
CONSTRAINT "conflict_decisions_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "conflict_decisions_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "conflict_decisions_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "conflict_decisions_conflicting_task_ids_check" CHECK (jsonb_typeof(conflicting_task_ids) = 'array'::text)

CONSTRAINT "conflict_decisions_evidence_check" CHECK (jsonb_typeof(evidence) = 'object'::text AND evidence <> '{}'::jsonb OR jsonb_typeof(evidence) = 'array'::text AND evidence <> '[]'::jsonb)

CONSTRAINT "conflict_decisions_input_snapshot_check" CHECK (jsonb_typeof(input_snapshot) = 'object'::text)

CONSTRAINT "conflict_decisions_input_snapshot_hash_check" CHECK (input_snapshot_hash ~ '^sha256:[0-9a-f]{64}$'::text)

CONSTRAINT "conflict_decisions_reason_check" CHECK (length(reason) >= 1 AND length(reason) <= 512 AND reason = btrim(reason) AND reason !~ '[[:cntrl:]]'::text)

CONSTRAINT "conflict_decisions_release_condition_check" CHECK (length(release_condition) >= 1 AND length(release_condition) <= 512 AND release_condition = btrim(release_condition) AND release_condition !~ '[[:cntrl:]]'::text)

CONSTRAINT "conflict_decisions_restore_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "conflict_decisions_result_check" CHECK (result = ANY (ARRAY['NO_CONFLICT'::text, 'DEPENDENCY'::text, 'WAITING_FOR_TURN'::text, 'CONFIRMED_CONFLICT'::text, 'NEEDS_HUMAN_DECISION'::text]))

CONSTRAINT "conflict_decisions_schema_version_check" CHECK (schema_version = 1)

CONSTRAINT "conflict_decisions_target_node_ids_check" CHECK (jsonb_typeof(target_node_ids) = 'array'::text)

CONSTRAINT "conflict_decisions_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 13](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000013_awop_07_03_conflict_decision/migration.sql)

### contract_drafts

**契約の下書き** ｜ 依頼と契約 ｜ [物理ER図 依頼と相談の記録](./README.md#物理er図-依頼と相談の記録)

承認前の仕様と下書きの版を依頼ごとに管理する。

主キー `contract_draft_id` ｜ 12列 ｜ 外部キー1本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `contract_draft_id` | PK | `TEXT` | 不可 | — | 契約の下書きID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `request_id` | FK | `TEXT` | 不可 | — | 依頼のID |
| `operation_id` | — | `TEXT` | 不可 | — | 再送をまたいで使う操作ID |
| `request_version` | — | `INTEGER` | 不可 | — | 依頼の版 |
| `proposal` | — | `JSONB` | 不可 | — | 確認時に提示した提案 |
| `content_digest` | — | `TEXT` | 不可 | — | 内容の同一性を調べる照合値 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `returned_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 結果を返した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, request_id` | [`requests`](#requests) `(project_id, request_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `contract_drafts_pkey` | 主キー | `contract_draft_id` | 全行 |
| `contract_drafts_current_request_key` | 条件付き一意 | `project_id, request_id` | `status = 'DRAFT'::text` |
| `contract_drafts_project_id_contract_draft_id_key` | 一意 | `project_id, contract_draft_id` | 全行 |
| `contract_drafts_project_id_operation_id_key` | 一意 | `project_id, operation_id` | 全行 |
| `contract_drafts_project_id_request_id_status_created_at_idx` | 通常 | `project_id, request_id, status, created_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー1本、チェック10件、トリガー0件）</summary>

```sql
CONSTRAINT "contract_drafts_project_id_request_id_fkey" FOREIGN KEY (project_id, request_id) REFERENCES requests(project_id, request_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "contract_drafts_content_digest_check" CHECK (content_digest ~ '^sha256:[0-9a-f]{64}$'::text)

CONSTRAINT "contract_drafts_id_nonempty" CHECK (length(btrim(contract_draft_id)) > 0)

CONSTRAINT "contract_drafts_operation_id_nonempty" CHECK (length(btrim(operation_id)) > 0)

CONSTRAINT "contract_drafts_project_id_nonempty" CHECK (length(btrim(project_id)) > 0)

CONSTRAINT "contract_drafts_proposal_object_check" CHECK (jsonb_typeof(proposal) = 'object'::text)

CONSTRAINT "contract_drafts_request_id_nonempty" CHECK (length(btrim(request_id)) > 0)

CONSTRAINT "contract_drafts_request_version_nonnegative" CHECK (request_version >= 0)

CONSTRAINT "contract_drafts_returned_at_check" CHECK (status = 'DRAFT'::text AND returned_at IS NULL OR status = 'RETURNED'::text AND returned_at IS NOT NULL)

CONSTRAINT "contract_drafts_status_check" CHECK (status = ANY (ARRAY['DRAFT'::text, 'RETURNED'::text]))

CONSTRAINT "contract_drafts_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 30](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000030_awop_03_03_contract_draft_lifecycle/migration.sql)

### contract_repositories

**契約の対象リポジトリ** ｜ 依頼と契約 ｜ [物理ER図 契約版の対象と仕様の確認](./README.md#物理er図-契約版の対象と仕様の確認)

契約の版と、その版で扱うリポジトリの対応を保存する。

主キー `project_id, contract_version_id, repository_id` ｜ 6列 ｜ 外部キー3本 ｜ 索引1本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `project_id` | PK/FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `contract_version_id` | PK/FK | `TEXT` | 不可 | — | 契約版のID |
| `repository_id` | PK/FK | `TEXT` | 不可 | — | 対象リポジトリのID |
| `base_branch` | — | `TEXT` | 不可 | — | 基準ブランチ |
| `base_commit_sha` | — | `TEXT` | 可 | — | 比較の基準となるコミット |
| `scope_digest` | — | `TEXT` | 不可 | — | 作業範囲の照合値 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, contract_version_id` | [`contract_versions`](#contract_versions) `(project_id, contract_version_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, repository_id` | [`repositories`](#repositories) `(project_id, repository_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `contract_repositories_pkey` | 主キー | `project_id, contract_version_id, repository_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック3件、トリガー0件）</summary>

```sql
CONSTRAINT "contract_repositories_project_id_contract_version_id_fkey" FOREIGN KEY (project_id, contract_version_id) REFERENCES contract_versions(project_id, contract_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "contract_repositories_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "contract_repositories_project_id_repository_id_fkey" FOREIGN KEY (project_id, repository_id) REFERENCES repositories(project_id, repository_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "contract_repositories_base_branch_nonempty" CHECK (length(btrim(base_branch)) > 0)

CONSTRAINT "contract_repositories_base_commit_sha_nonempty" CHECK (base_commit_sha IS NULL OR length(btrim(base_commit_sha)) > 0)

CONSTRAINT "contract_repositories_scope_digest_nonempty" CHECK (length(btrim(scope_digest)) > 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### contract_roots

**契約の起点** ｜ 依頼と契約 ｜ [物理ER図 依頼と契約の承認](./README.md#物理er図-依頼と契約の承認)

依頼と、その後に作られる一連の契約版を結び付ける。

主キー `contract_root_id` ｜ 5列 ｜ 外部キー3本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `contract_root_id` | PK | `TEXT` | 不可 | — | 契約の起点のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `request_id` | FK | `TEXT` | 不可 | — | 依頼のID |
| `requester_user_id` | FK | `TEXT` | 不可 | — | 依頼者のID |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, request_id` | [`requests`](#requests) `(project_id, request_id)` | 1 | 0..1 | RESTRICT |
| `requester_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |

**参照元** [`contract_versions`](#contract_versions)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `contract_roots_pkey` | 主キー | `contract_root_id` | 全行 |
| `contract_roots_project_id_contract_root_id_key` | 一意 | `project_id, contract_root_id` | 全行 |
| `contract_roots_project_id_request_id_key` | 一意 | `project_id, request_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック0件、トリガー0件）</summary>

```sql
CONSTRAINT "contract_roots_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "contract_roots_project_id_request_id_fkey" FOREIGN KEY (project_id, request_id) REFERENCES requests(project_id, request_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "contract_roots_requester_user_id_fkey" FOREIGN KEY (requester_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### contract_versions

**契約版** ｜ 依頼と契約 ｜ [物理ER図 依頼と契約の承認](./README.md#物理er図-依頼と契約の承認)

合意の対象となる目的、許可範囲、受け入れ条件と検証方法を版ごとに保存する。

主キー `contract_version_id` ｜ 19列 ｜ 外部キー3本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `contract_version_id` | PK | `TEXT` | 不可 | — | 契約版のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `contract_root_id` | FK | `TEXT` | 不可 | — | 契約の起点のID |
| `version_number` | — | `INTEGER` | 不可 | — | 同じ対象の中での版番号 |
| `goal` | — | `TEXT` | 不可 | — | 達成すべき目的 |
| `acceptance_criteria` | — | `JSONB` | 不可 | — | 合否の判定条件 |
| `scope` | — | `JSONB` | 不可 | — | 対象とする作業範囲 |
| `forbidden_scope` | — | `JSONB` | 不可 | — | 変更を許可しない範囲 |
| `constraints` | — | `JSONB` | 不可 | — | 作業時の制約 |
| `non_goals` | — | `JSONB` | 不可 | — | 今回の対象外とする事柄 |
| `validation_requirements` | — | `JSONB` | 不可 | — | 実施すべき検証とその条件 |
| `known_risks` | — | `JSONB` | 不可 | — | 事前に把握したリスク |
| `human_gate_conditions` | — | `JSONB` | 不可 | — | 人の判断を求める条件 |
| `evidence_refs` | — | `JSONB` | 不可 | — | 根拠とする証跡への参照 |
| `content_digest` | — | `TEXT` | 不可 | — | 内容の同一性を調べる照合値 |
| `created_by_user_id` | FK | `TEXT` | 可 | — | 作成した利用者 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `repository_assessments` | — | `JSONB` | 可 | — | 各リポジトリの事前評価 |
| `impact_analysis` | — | `JSONB` | 可 | — | 契約作成時の影響解析結果 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `created_by_user_id` | [`users`](#users) `(user_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, contract_root_id` | [`contract_roots`](#contract_roots) `(project_id, contract_root_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |

**参照元** [`approvals`](#approvals)、[`contract_repositories`](#contract_repositories)、[`evidence`](#evidence)、[`executions`](#executions)、[`specification_intent_reviews`](#specification_intent_reviews)、[`task_groups`](#task_groups)、[`task_plans`](#task_plans)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `contract_versions_pkey` | 主キー | `contract_version_id` | 全行 |
| `contract_versions_project_id_contract_root_id_version_numbe_key` | 一意 | `project_id, contract_root_id, version_number` | 全行 |
| `contract_versions_project_id_contract_version_id_key` | 一意 | `project_id, contract_version_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック12件、トリガー0件）</summary>

```sql
CONSTRAINT "contract_versions_created_by_user_id_fkey" FOREIGN KEY (created_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "contract_versions_project_id_contract_root_id_fkey" FOREIGN KEY (project_id, contract_root_id) REFERENCES contract_roots(project_id, contract_root_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "contract_versions_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "contract_versions_acceptance_criteria_json_check" CHECK (jsonb_typeof(acceptance_criteria) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "contract_versions_constraints_json_check" CHECK (jsonb_typeof(constraints) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "contract_versions_content_digest_nonempty" CHECK (length(btrim(content_digest)) > 0)

CONSTRAINT "contract_versions_evidence_refs_array_check" CHECK (jsonb_typeof(evidence_refs) = 'array'::text)

CONSTRAINT "contract_versions_forbidden_scope_json_check" CHECK (jsonb_typeof(forbidden_scope) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "contract_versions_goal_nonempty" CHECK (length(btrim(goal)) > 0)

CONSTRAINT "contract_versions_human_gate_conditions_json_check" CHECK (jsonb_typeof(human_gate_conditions) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "contract_versions_known_risks_json_check" CHECK (jsonb_typeof(known_risks) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "contract_versions_non_goals_json_check" CHECK (jsonb_typeof(non_goals) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "contract_versions_scope_json_check" CHECK (jsonb_typeof(scope) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "contract_versions_validation_requirements_json_check" CHECK (jsonb_typeof(validation_requirements) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "contract_versions_version_number_positive" CHECK (version_number >= 1)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 20261007010000](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/20261007010000_repository_scope_assessments/migration.sql) ｜ [変更 20261008010000](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/20261008010000_saved_specification_impact/migration.sql)

### conversation_messages

**相談メッセージ** ｜ 依頼と契約 ｜ [物理ER図 依頼と相談の記録](./README.md#物理er図-依頼と相談の記録)

依頼を具体化する会話を依頼単位で保存する。

主キー `conversation_message_id` ｜ 8列 ｜ 外部キー3本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `conversation_message_id` | PK | `TEXT` | 不可 | — | 会話メッセージのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `request_id` | FK | `TEXT` | 不可 | — | 依頼のID |
| `author_user_id` | FK | `TEXT` | 不可 | — | 投稿者のID |
| `sequence` | — | `BIGINT` | 不可 | — | 記録または操作の順序 |
| `message_kind` | — | `TEXT` | 不可 | — | メッセージの種類 |
| `body` | — | `TEXT` | 不可 | — | 本文 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `author_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, request_id` | [`requests`](#requests) `(project_id, request_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `conversation_messages_pkey` | 主キー | `conversation_message_id` | 全行 |
| `conversation_messages_project_id_conversation_message_id_key` | 一意 | `project_id, conversation_message_id` | 全行 |
| `conversation_messages_project_id_request_id_sequence_key` | 一意 | `project_id, request_id, sequence` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック3件、トリガー0件）</summary>

```sql
CONSTRAINT "conversation_messages_author_user_id_fkey" FOREIGN KEY (author_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "conversation_messages_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "conversation_messages_project_id_request_id_fkey" FOREIGN KEY (project_id, request_id) REFERENCES requests(project_id, request_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "conversation_messages_body_nonempty" CHECK (length(btrim(body)) > 0)

CONSTRAINT "conversation_messages_kind_check" CHECK (message_kind = ANY (ARRAY['QUESTION'::text, 'ANSWER'::text]))

CONSTRAINT "conversation_messages_sequence_nonnegative" CHECK (sequence >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### evidence

**証跡** ｜ 検証と成果物 ｜ [物理ER図 判断の根拠と成果物](./README.md#物理er図-判断の根拠と成果物)

判断の根拠となる要約や成果物を、該当する契約や実行に結び付ける。

主キー `evidence_id` ｜ 16列 ｜ 外部キー8本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `evidence_id` | PK | `TEXT` | 不可 | — | 証跡のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 可 | — | 実行のID |
| `contract_version_id` | FK | `TEXT` | 可 | — | 契約版のID |
| `artifact_id` | FK | `TEXT` | 可 | — | 成果物のID |
| `map_version_id` | FK | `TEXT` | 可 | — | 構成マップ版のID |
| `evidence_kind` | — | `TEXT` | 不可 | — | 記録した根拠の種類 |
| `source_kind` | — | `TEXT` | 不可 | — | 参照元の区分 |
| `content_digest` | — | `TEXT` | 不可 | — | 内容の同一性を調べる照合値 |
| `safe_summary` | — | `JSONB` | 不可 | — | 記録できる範囲に絞った要約 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `created_by_user_id` | FK | `TEXT` | 可 | — | 作成した利用者 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `ownership_kind` | — | `TEXT` | 不可 | `'TASK'::text` | データの帰属区分 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `created_by_user_id` | [`users`](#users) `(user_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, artifact_id` | [`artifact_metadata`](#artifact_metadata) `(project_id, artifact_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, contract_version_id` | [`contract_versions`](#contract_versions) `(project_id, contract_version_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, map_version_id` | [`map_versions`](#map_versions) `(project_id, map_version_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 0..1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |

**参照元** [`cancel_revert_bindings`](#cancel_revert_bindings)、[`cancel_terminal_applications`](#cancel_terminal_applications)、[`map_edges`](#map_edges)、[`remote_cancel_target_bindings`](#remote_cancel_target_bindings)、[`task_impacts`](#task_impacts)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `evidence_pkey` | 主キー | `evidence_id` | 全行 |
| `evidence_project_id_evidence_id_key` | 一意 | `project_id, evidence_id` | 全行 |
| `evidence_project_id_ownership_kind_map_version_id_status_idx` | 通常 | `project_id, ownership_kind, map_version_id, status` | 全行 |
| `evidence_project_id_status_idx` | 通常 | `project_id, status` | 全行 |
| `evidence_project_id_task_id_evidence_kind_created_at_idx` | 通常 | `project_id, task_id, evidence_kind, created_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー8本、チェック8件、トリガー0件）</summary>

```sql
CONSTRAINT "evidence_created_by_user_id_fkey" FOREIGN KEY (created_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "evidence_project_id_artifact_id_fkey" FOREIGN KEY (project_id, artifact_id) REFERENCES artifact_metadata(project_id, artifact_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "evidence_project_id_contract_version_id_fkey" FOREIGN KEY (project_id, contract_version_id) REFERENCES contract_versions(project_id, contract_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "evidence_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "evidence_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "evidence_project_id_map_version_id_fkey" FOREIGN KEY (project_id, map_version_id) REFERENCES map_versions(project_id, map_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "evidence_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "evidence_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "evidence_content_digest_nonempty" CHECK (length(btrim(content_digest)) > 0)

CONSTRAINT "evidence_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "evidence_kind_check" CHECK (evidence_kind = ANY (ARRAY['VALIDATION'::text, 'VERIFIED_IMPACT'::text, 'INTEGRATION'::text, 'RECONCILIATION'::text, 'CONFLICT'::text, 'CHECKPOINT'::text, 'OTHER'::text]))

CONSTRAINT "evidence_ownership_kind_check" CHECK (ownership_kind = ANY (ARRAY['TASK'::text, 'PROJECT_INITIAL_ANALYSIS'::text]))

CONSTRAINT "evidence_ownership_scope_check" CHECK (ownership_kind = 'TASK'::text AND task_id IS NOT NULL OR ownership_kind = 'PROJECT_INITIAL_ANALYSIS'::text AND task_id IS NULL AND map_version_id IS NOT NULL AND evidence_kind = 'VALIDATION'::text AND execution_id IS NULL AND contract_version_id IS NULL AND artifact_id IS NULL AND status = 'CONFIRMED'::text AND (source_kind = 'RUNNER'::text OR (source_kind = 'HUMAN'::text AND created_by_user_id IS NOT NULL AND (safe_summary ->> 'kind'::text) = 'PROJECT_ADMIN_INITIAL_IMPACT_CONFIRMATION'::text AND (safe_summary ->> 'confirmingUserId'::text) = created_by_user_id AND jsonb_typeof(safe_summary -> 'featureIdentityKeys'::text) = 'array'::text AND jsonb_array_length(safe_summary -> 'featureIdentityKeys'::text) > 0 AND (safe_summary ->> 'relationCount'::text) ~ '^[1-9][0-9]*$'::text AND length(btrim(safe_summary ->> 'repositoryId'::text)) > 0 AND length(btrim(safe_summary ->> 'baselineCommitSha'::text)) > 0 AND length(btrim(safe_summary ->> 'codeGraphMapVersionId'::text)) > 0 AND length(btrim(safe_summary ->> 'codeGraphEvidenceId'::text)) > 0) IS TRUE))

CONSTRAINT "evidence_safe_summary_json_check" CHECK (jsonb_typeof(safe_summary) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "evidence_source_kind_check" CHECK (source_kind = ANY (ARRAY['SERVER'::text, 'RUNNER'::text, 'HUMAN'::text, 'PROVIDER'::text]))

CONSTRAINT "evidence_status_check" CHECK (status = ANY (ARRAY['DRAFT'::text, 'CONFIRMED'::text, 'REJECTED'::text, 'SUPERSEDED'::text]))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 52](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000052_awop_09_19_c24_taskless_baseline_evidence/migration.sql) ｜ [変更 20261008020000](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/20261008020000_initial_impact_confirmation_evidence/migration.sql)

### execution_events

**実行イベント** ｜ 実行と再開 ｜ [物理ER図 実行指示と再開地点](./README.md#物理er図-実行指示と再開地点)

進行中に発生した出来事を実行内の連番で記録する。

主キー `execution_event_id` ｜ 11列 ｜ 外部キー3本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `execution_event_id` | PK | `TEXT` | 不可 | — | 実行イベントのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `execution_id` | FK | `TEXT` | 不可 | — | 実行のID |
| `event_sequence` | — | `BIGINT` | 不可 | — | 実行内のイベント連番 |
| `event_kind` | — | `TEXT` | 不可 | — | 出来事の区分 |
| `operation_id` | — | `TEXT` | 可 | — | 再送をまたいで使う操作ID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `payload_digest` | — | `TEXT` | 不可 | — | 送受信した内容の照合値 |
| `safe_summary` | — | `JSONB` | 可 | — | 記録できる範囲に絞った要約 |
| `occurred_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 出来事が発生した時刻 |
| `received_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 受信した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `execution_events_pkey` | 主キー | `execution_event_id` | 全行 |
| `execution_events_project_id_execution_event_id_key` | 一意 | `project_id, execution_event_id` | 全行 |
| `execution_events_project_id_execution_id_event_sequence_key` | 一意 | `project_id, execution_id, event_sequence` | 全行 |
| `execution_events_project_id_event_kind_received_at_idx` | 通常 | `project_id, event_kind, received_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック5件、トリガー0件）</summary>

```sql
CONSTRAINT "execution_events_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "execution_events_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "execution_events_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "execution_events_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "execution_events_kind_check" CHECK (event_kind = ANY (ARRAY['STARTED'::text, 'PROGRESS'::text, 'CHECKPOINTED'::text, 'WAITING'::text, 'RESUMED'::text, 'SUCCEEDED'::text, 'FAILED'::text, 'INVALIDATED'::text, 'OTHER'::text]))

CONSTRAINT "execution_events_payload_digest_nonempty" CHECK (length(btrim(payload_digest)) > 0)

CONSTRAINT "execution_events_safe_summary_json_check" CHECK (safe_summary IS NULL OR (jsonb_typeof(safe_summary) = ANY (ARRAY['object'::text, 'array'::text])))

CONSTRAINT "execution_events_sequence_nonnegative" CHECK (event_sequence >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### execution_policy_snapshots

**実行時の利用許可** ｜ 実行と再開 ｜ [物理ER図 実行時に使った利用許可](./README.md#物理er図-実行時に使った利用許可)

実行時点で選択したAIの利用先と、双方の許可の版を保存する。

主キー `execution_policy_snapshot_id` ｜ 13列 ｜ 外部キー5本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `execution_policy_snapshot_id` | PK | `TEXT` | 不可 | — | 実行時の利用許可記録のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `execution_id` | FK | `TEXT` | 不可 | — | 実行のID |
| `runner_owner_user_id` | FK | `TEXT` | 不可 | — | Runnerを所有する利用者 |
| `provider_id` | — | `TEXT` | 不可 | — | 利用先サービスのID |
| `adapter_id` | — | `TEXT` | 不可 | — | 連携アダプターの識別子 |
| `account_id` | — | `TEXT` | 不可 | — | 利用先アカウントの識別子 |
| `project_provider_permission_id` | FK | `TEXT` | 不可 | — | プロジェクトによる利用許可のID |
| `runner_provider_account_permission_id` | FK | `TEXT` | 不可 | — | 所有者のアカウント利用許可ID |
| `policy_version` | — | `TEXT` | 不可 | — | 適用した利用方針の版 |
| `project_permission_version` | — | `INTEGER` | 不可 | — | プロジェクト側の許可の版 |
| `runner_owner_permission_version` | — | `INTEGER` | 不可 | — | Runner所有者側の許可の版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..1 | RESTRICT |
| `runner_owner_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id, runner_provider_account_permission_id` | [`runner_provider_account_permissions`](#runner_provider_account_permissions) `(project_id, runner_provider_account_permission_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, project_provider_permission_id` | [`project_provider_permissions`](#project_provider_permissions) `(project_id, project_provider_permission_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `execution_policy_snapshots_pkey` | 主キー | `execution_policy_snapshot_id` | 全行 |
| `execution_policy_snapshots_project_id_execution_id_key` | 一意 | `project_id, execution_id` | 全行 |
| `execution_policy_snapshots_project_id_policy_version_idx` | 通常 | `project_id, policy_version` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー5本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "execution_policy_snapshots_execution_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "execution_policy_snapshots_owner_fkey" FOREIGN KEY (runner_owner_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "execution_policy_snapshots_owner_permission_scope_fkey" FOREIGN KEY (project_id, runner_provider_account_permission_id) REFERENCES runner_provider_account_permissions(project_id, runner_provider_account_permission_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "execution_policy_snapshots_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "execution_policy_snapshots_project_permission_scope_fkey" FOREIGN KEY (project_id, project_provider_permission_id) REFERENCES project_provider_permissions(project_id, project_provider_permission_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "execution_policy_snapshots_owner_version_check" CHECK (runner_owner_permission_version >= 0)

CONSTRAINT "execution_policy_snapshots_project_version_check" CHECK (project_permission_version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 24](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000024_awop_09_06_policy_version_revocation_audit/migration.sql) ｜ [変更 25](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000025_awop_09_06_project_scoped_owner_permission_audit/migration.sql)

### execution_provider_audits

**利用先の監査** ｜ 実行と再開 ｜ [物理ER図 統合操作と利用先の監査](./README.md#物理er図-統合操作と利用先の監査)

実行ごとに利用先、Runner所有者、適用した設定の版を記録する。

主キー `execution_provider_audit_id` ｜ 8列 ｜ 外部キー3本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `execution_provider_audit_id` | PK | `TEXT` | 不可 | — | 利用先の監査記録ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `execution_id` | FK | `TEXT` | 不可 | — | 実行のID |
| `runner_owner_user_id` | FK | `TEXT` | 不可 | — | Runnerを所有する利用者 |
| `provider_id` | — | `TEXT` | 不可 | — | 利用先サービスのID |
| `adapter_id` | — | `TEXT` | 不可 | — | 連携アダプターの識別子 |
| `policy_version` | — | `TEXT` | 不可 | — | 適用した利用方針の版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..1 | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `runner_owner_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `execution_provider_audits_pkey` | 主キー | `execution_provider_audit_id` | 全行 |
| `execution_provider_audits_project_id_execution_id_key` | 一意 | `project_id, execution_id` | 全行 |
| `execution_provider_audits_project_id_provider_id_adapter_id_idx` | 通常 | `project_id, provider_id, adapter_id, created_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック1件、トリガー0件）</summary>

```sql
CONSTRAINT "execution_provider_audits_execution_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "execution_provider_audits_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "execution_provider_audits_runner_owner_user_id_fkey" FOREIGN KEY (runner_owner_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "execution_provider_audits_policy_version_check" CHECK (policy_version = 'PROJECT_PROVIDER_PERMISSION_NOT_REQUIRED_V1'::text)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 55](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000055_awop_09_21_c10_provider_execution_audit/migration.sql)

### executions

**実行** ｜ 実行と再開 ｜ [物理ER図 実行指示と再開地点](./README.md#物理er図-実行指示と再開地点)

同じ受領の中で行う試行を区別し、契約版と端末の接続を記録する。

主キー `execution_id` ｜ 14列 ｜ 外部キー8本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `execution_id` | PK | `TEXT` | 不可 | — | 実行のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `claim_id` | FK | `TEXT` | 不可 | — | チケット受領のID |
| `contract_version_id` | FK | `TEXT` | 不可 | — | 契約版のID |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `runner_session_id` | FK | `TEXT` | 不可 | — | Runnerの接続ID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `attempt_number` | — | `INTEGER` | 不可 | — | 同じ受領内での試行番号 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `internal_stage` | — | `TEXT` | 可 | — | システム内部の処理工程 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `started_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 開始した時刻 |
| `finished_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 終了した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, claim_id` | [`claims`](#claims) `(project_id, claim_id)` | 1 | 0..N | RESTRICT |
| `project_id, contract_version_id` | [`contract_versions`](#contract_versions) `(project_id, contract_version_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |
| `runner_id, runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_id, runner_session_id)` | 1 | 0..N | RESTRICT |
| `runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_session_id)` | 1 | 0..N | RESTRICT |

**参照元** [`artifact_metadata`](#artifact_metadata)、[`audit_events`](#audit_events)、[`blockers`](#blockers)、[`cancel_revert_bindings`](#cancel_revert_bindings)、[`cancel_reviews`](#cancel_reviews)、[`cancel_terminal_applications`](#cancel_terminal_applications)、[`checkpoint_metadata`](#checkpoint_metadata)、[`command_outbox`](#command_outbox)、[`evidence`](#evidence)、[`execution_events`](#execution_events)、[`execution_policy_snapshots`](#execution_policy_snapshots)、[`execution_provider_audits`](#execution_provider_audits)、[`human_gates`](#human_gates)、[`operation_results`](#operation_results)、[`remote_cancel_handoffs`](#remote_cancel_handoffs)、[`remote_cancel_target_bindings`](#remote_cancel_target_bindings)、[`runner_finalizer_commands`](#runner_finalizer_commands)、[`task_decision_answers`](#task_decision_answers)、[`task_dependency_notifications`](#task_dependency_notifications)、[`task_process_history`](#task_process_history)、[`task_state_history`](#task_state_history)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `executions_pkey` | 主キー | `execution_id` | 全行 |
| `executions_current_task_key` | 条件付き一意 | `project_id, task_id` | `status = ANY (ARRAY['STARTING'::text, 'RUNNING'::text])` |
| `executions_project_id_claim_id_attempt_number_key` | 一意 | `project_id, claim_id, attempt_number` | 全行 |
| `executions_project_id_execution_id_key` | 一意 | `project_id, execution_id` | 全行 |
| `executions_project_id_task_id_status_idx` | 通常 | `project_id, task_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー8本、チェック5件、トリガー0件）</summary>

```sql
CONSTRAINT "executions_project_id_claim_id_fkey" FOREIGN KEY (project_id, claim_id) REFERENCES claims(project_id, claim_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "executions_project_id_contract_version_id_fkey" FOREIGN KEY (project_id, contract_version_id) REFERENCES contract_versions(project_id, contract_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "executions_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "executions_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "executions_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "executions_runner_id_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "executions_runner_id_runner_session_id_fkey" FOREIGN KEY (runner_id, runner_session_id) REFERENCES runner_sessions(runner_id, runner_session_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "executions_runner_session_id_fkey" FOREIGN KEY (runner_session_id) REFERENCES runner_sessions(runner_session_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "executions_attempt_number_positive" CHECK (attempt_number >= 1)

CONSTRAINT "executions_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "executions_internal_stage_check" CHECK (internal_stage IS NULL OR (internal_stage = ANY (ARRAY['SUPERVISING'::text, 'EXPLORING'::text, 'IMPLEMENTING'::text, 'VERIFYING'::text, 'REVIEWING'::text, 'INTEGRATING'::text])))

CONSTRAINT "executions_status_check" CHECK (status = ANY (ARRAY['STARTING'::text, 'RUNNING'::text, 'WAITING'::text, 'SUCCEEDED'::text, 'FAILED'::text, 'CANCELED'::text, 'INVALIDATED'::text]))

CONSTRAINT "executions_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 20](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000020_awop_06_02_claim_reservation_transaction/migration.sql)

### human_gate_decisions

**判断の履歴** ｜ 人の判断と取消し ｜ [物理ER図 人の判断と回答履歴](./README.md#物理er図-人の判断と回答履歴)

確認事項に対する回答者、判断、判断の順序を記録する。

主キー `human_gate_decision_id` ｜ 8列 ｜ 外部キー3本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `human_gate_decision_id` | PK | `TEXT` | 不可 | — | 判断履歴のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `human_gate_id` | FK | `TEXT` | 不可 | — | 判断待ちのID |
| `decision_sequence` | — | `BIGINT` | 不可 | — | 判断の順序 |
| `decided_by_user_id` | FK | `TEXT` | 不可 | — | 判断した利用者 |
| `choice` | — | `TEXT` | 不可 | — | 確定した判断 |
| `comment` | — | `TEXT` | 可 | — | 判断に添えた説明 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `decided_by_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, human_gate_id` | [`human_gates`](#human_gates) `(project_id, human_gate_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `human_gate_decisions_pkey` | 主キー | `human_gate_decision_id` | 全行 |
| `human_gate_decisions_project_id_human_gate_decision_id_key` | 一意 | `project_id, human_gate_decision_id` | 全行 |
| `human_gate_decisions_project_id_human_gate_id_decision_sequ_key` | 一意 | `project_id, human_gate_id, decision_sequence` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "human_gate_decisions_decided_by_user_id_fkey" FOREIGN KEY (decided_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "human_gate_decisions_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "human_gate_decisions_project_id_human_gate_id_fkey" FOREIGN KEY (project_id, human_gate_id) REFERENCES human_gates(project_id, human_gate_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "human_gate_decisions_choice_check" CHECK (choice = ANY (ARRAY['APPROVE'::text, 'REJECT'::text, 'RETURN'::text, 'ESCALATE'::text, 'RESUBMIT'::text]))

CONSTRAINT "human_gate_decisions_sequence_nonnegative" CHECK (decision_sequence >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 47](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000047_awop_09_19_c4_human_gate_reassignment/migration.sql)

### human_gates

**判断待ち** ｜ 人の判断と取消し ｜ [物理ER図 人の判断と回答履歴](./README.md#物理er図-人の判断と回答履歴)

人に確認する事項を、対象チケットと実行に結び付ける。

主キー `human_gate_id` ｜ 10列 ｜ 外部キー3本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `human_gate_id` | PK | `TEXT` | 不可 | — | 判断待ちのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 可 | — | 実行のID |
| `gate_kind` | — | `TEXT` | 不可 | — | 判断を求める理由の区分 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `reason` | — | `JSONB` | 不可 | — | 判断または操作の理由 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `opened_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 判断の受付を開始した時刻 |
| `closed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 終了した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** [`human_gate_decisions`](#human_gate_decisions)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `human_gates_pkey` | 主キー | `human_gate_id` | 全行 |
| `human_gates_open_task_key` | 条件付き一意 | `project_id, task_id` | `status = 'OPEN'::text` |
| `human_gates_project_id_human_gate_id_key` | 一意 | `project_id, human_gate_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック5件、トリガー0件）</summary>

```sql
CONSTRAINT "human_gates_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "human_gates_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "human_gates_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "human_gates_closed_at_check" CHECK (status = 'OPEN'::text AND closed_at IS NULL OR status <> 'OPEN'::text AND closed_at IS NOT NULL)

CONSTRAINT "human_gates_kind_check" CHECK (gate_kind = ANY (ARRAY['REQUESTER_APPROVAL'::text, 'SCOPE_CHANGE'::text, 'CONFLICT_REVIEW'::text, 'INTEGRATION_CONFIRMATION'::text, 'OTHER'::text]))

CONSTRAINT "human_gates_reason_json_check" CHECK (jsonb_typeof(reason) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "human_gates_status_check" CHECK (status = ANY (ARRAY['OPEN'::text, 'APPROVED'::text, 'REJECTED'::text, 'CANCELED'::text, 'EXPIRED'::text]))

CONSTRAINT "human_gates_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### invites

**招待** ｜ プロジェクトと権限 ｜ [物理ER図 役割と操作権限](./README.md#物理er図-役割と操作権限)

招待先、参加時の役割、有効期限と招待の状態を管理する。

主キー `invite_id` ｜ 12列 ｜ 外部キー3本 ｜ 索引6本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `invite_id` | PK | `TEXT` | 不可 | — | 招待のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `recipient_email` | — | `TEXT` | 不可 | — | 招待の送付先 |
| `role_key` | FK | `TEXT` | 不可 | — | 役割の識別名 |
| `issued_by_user_id` | FK | `TEXT` | 不可 | — | 発行した利用者 |
| `token_hash` | — | `TEXT` | 不可 | — | 招待情報の照合用ハッシュ |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `issued_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 発行した時刻 |
| `expires_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 有効期限 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `issued_by_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, role_key` | [`project_roles`](#project_roles) `(project_id, role_key)` | 1 | 0..N | RESTRICT |

**参照元** [`confirmation_codes`](#confirmation_codes)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `invites_pkey` | 主キー | `invite_id` | 全行 |
| `invites_project_id_invite_id_key` | 一意 | `project_id, invite_id` | 全行 |
| `invites_token_hash_key` | 一意 | `token_hash` | 全行 |
| `invites_issued_by_user_id_status_idx` | 通常 | `issued_by_user_id, status` | 全行 |
| `invites_project_id_recipient_email_status_idx` | 通常 | `project_id, recipient_email, status` | 全行 |
| `invites_project_id_status_expires_at_idx` | 通常 | `project_id, status, expires_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック5件、トリガー0件）</summary>

```sql
CONSTRAINT "invites_issued_by_user_id_fkey" FOREIGN KEY (issued_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "invites_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "invites_project_id_role_key_fkey" FOREIGN KEY (project_id, role_key) REFERENCES project_roles(project_id, role_key) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "invites_expiry_exactly_seven_days" CHECK (expires_at = (issued_at + '7 days'::interval))

CONSTRAINT "invites_recipient_email_check" CHECK (length(recipient_email) >= 3 AND length(recipient_email) <= 320 AND recipient_email = lower(recipient_email) AND recipient_email !~ '[[:space:]]'::text AND recipient_email !~ '[[:cntrl:]]'::text AND recipient_email ~ '^[^@[:space:]]+@[^@[:space:]]+$'::text)

CONSTRAINT "invites_role_key_check" CHECK (role_key = ANY (ARRAY['PROJECT_ADMIN'::text, 'MEMBER'::text, 'VIEWER'::text]))

CONSTRAINT "invites_status_check" CHECK (status = ANY (ARRAY['PENDING'::text, 'ACCEPTED'::text, 'DECLINED'::text, 'REVOKED'::text, 'EXPIRED'::text]))

CONSTRAINT "invites_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 7](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000007_awop_02_05_invite_persistence/migration.sql)

### leases

**実行枠の使用権** ｜ 待ち順と受領 ｜ [物理ER図 実行枠と変更範囲の予約](./README.md#物理er図-実行枠と変更範囲の予約)

Runnerの接続に対して確保した実行枠の期限、更新、解放を管理する。

主キー `lease_id` ｜ 13列 ｜ 外部キー7本 ｜ 索引6本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `lease_id` | PK | `TEXT` | 不可 | — | 実行枠の使用権ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `claim_id` | FK | `TEXT` | 不可 | — | チケット受領のID |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `runner_session_id` | FK | `TEXT` | 不可 | — | Runnerの接続ID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `acquired_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 使用権の取得時刻 |
| `renewed_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 使用権を更新した時刻 |
| `expires_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 有効期限 |
| `released_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 占有を解放した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, claim_id` | [`claims`](#claims) `(project_id, claim_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |
| `runner_id, runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_id, runner_session_id)` | 1 | 0..N | RESTRICT |
| `runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_session_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `leases_pkey` | 主キー | `lease_id` | 全行 |
| `leases_active_task_key` | 条件付き一意 | `project_id, task_id` | `released_at IS NULL` |
| `leases_held_runner_key` | 条件付き一意 | `runner_id` | `status = 'HELD'::text` |
| `leases_held_task_key` | 条件付き一意 | `project_id, task_id` | `status = 'HELD'::text` |
| `leases_project_id_lease_id_key` | 一意 | `project_id, lease_id` | 全行 |
| `leases_project_id_task_id_status_released_at_idx` | 通常 | `project_id, task_id, status, released_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー7本、チェック4件、トリガー0件）</summary>

```sql
CONSTRAINT "leases_project_id_claim_id_fkey" FOREIGN KEY (project_id, claim_id) REFERENCES claims(project_id, claim_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "leases_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "leases_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "leases_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "leases_runner_id_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "leases_runner_id_runner_session_id_fkey" FOREIGN KEY (runner_id, runner_session_id) REFERENCES runner_sessions(runner_id, runner_session_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "leases_runner_session_id_fkey" FOREIGN KEY (runner_session_id) REFERENCES runner_sessions(runner_session_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "leases_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "leases_released_at_check" CHECK (status = 'HELD'::text AND released_at IS NULL OR status <> 'HELD'::text AND released_at IS NOT NULL)

CONSTRAINT "leases_status_check" CHECK (status = ANY (ARRAY['HELD'::text, 'RELEASED'::text, 'EXPIRED'::text, 'INVALIDATED'::text]))

CONSTRAINT "leases_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 20](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000020_awop_06_02_claim_reservation_transaction/migration.sql)

### map_change_sets

**マップ変更の記録** ｜ 構成マップと影響範囲 ｜ [物理ER図 構成マップの変更と影響範囲](./README.md#物理er図-構成マップの変更と影響範囲)

対象のチケットと、構成マップの変更内容を対応付ける。

主キー `map_change_set_id` ｜ 8列 ｜ 外部キー3本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `map_change_set_id` | PK | `TEXT` | 不可 | — | マップ変更のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `base_map_version_id` | FK | `TEXT` | 不可 | — | 基準の構成マップ版 |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `proposal` | — | `JSONB` | 不可 | — | 確認時に提示した提案 |
| `apply_status` | — | `TEXT` | 不可 | — | 反映の進行状態 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, base_map_version_id` | [`map_versions`](#map_versions) `(project_id, map_version_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `map_change_sets_pkey` | 主キー | `map_change_set_id` | 全行 |
| `map_change_sets_project_id_map_change_set_id_key` | 一意 | `project_id, map_change_set_id` | 全行 |
| `map_change_sets_project_id_base_map_version_id_idx` | 通常 | `project_id, base_map_version_id` | 全行 |
| `map_change_sets_project_id_task_id_idx` | 通常 | `project_id, task_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック3件、トリガー0件）</summary>

```sql
CONSTRAINT "map_change_sets_project_id_base_map_version_id_fkey" FOREIGN KEY (project_id, base_map_version_id) REFERENCES map_versions(project_id, map_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_change_sets_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_change_sets_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_change_sets_apply_status_nonempty" CHECK (length(btrim(apply_status)) > 0)

CONSTRAINT "map_change_sets_id_nonempty" CHECK (length(btrim(map_change_set_id)) > 0)

CONSTRAINT "map_change_sets_proposal_json_check" CHECK (jsonb_typeof(proposal) = ANY (ARRAY['object'::text, 'array'::text]))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 3](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000003_awop_08_01_map_schema/migration.sql)

### map_edges

**要素間の関係** ｜ 構成マップと影響範囲 ｜ [物理ER図 構成要素とその版の関係](./README.md#物理er図-構成要素とその版の関係)

同じマップの版に属する始点と終点を結び付ける。

主キー `map_edge_id` ｜ 10列 ｜ 外部キー5本 ｜ 索引6本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `map_edge_id` | PK | `TEXT` | 不可 | — | 要素間の関係のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `map_version_id` | FK | `TEXT` | 不可 | — | 構成マップ版のID |
| `source_node_id` | FK | `TEXT` | 不可 | — | 関係の始点となる要素 |
| `target_node_id` | FK | `TEXT` | 不可 | — | 関係の終点となる要素 |
| `relation_kind` | — | `TEXT` | 不可 | — | 要素間のつながりの種別 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `evidence_id` | FK | `TEXT` | 可 | — | 証跡のID |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, evidence_id` | [`evidence`](#evidence) `(project_id, evidence_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, map_version_id` | [`map_versions`](#map_versions) `(project_id, map_version_id)` | 1 | 0..N | RESTRICT |
| `project_id, map_version_id, source_node_id` | [`map_version_nodes`](#map_version_nodes) `(project_id, map_version_id, map_node_id)` | 1 | 0..N | RESTRICT |
| `project_id, map_version_id, target_node_id` | [`map_version_nodes`](#map_version_nodes) `(project_id, map_version_id, map_node_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `map_edges_pkey` | 主キー | `map_edge_id` | 全行 |
| `map_edges_project_id_map_edge_id_key` | 一意 | `project_id, map_edge_id` | 全行 |
| `map_edges_project_id_map_version_id_source_node_id_target_n_key` | 一意 | `project_id, map_version_id, source_node_id, target_node_id, relation_kind` | 全行 |
| `map_edges_project_id_map_version_id_status_idx` | 通常 | `project_id, map_version_id, status` | 全行 |
| `map_edges_project_id_source_node_id_idx` | 通常 | `project_id, source_node_id` | 全行 |
| `map_edges_project_id_target_node_id_idx` | 通常 | `project_id, target_node_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー5本、チェック4件、トリガー0件）</summary>

```sql
CONSTRAINT "map_edges_project_id_evidence_id_fkey" FOREIGN KEY (project_id, evidence_id) REFERENCES evidence(project_id, evidence_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_edges_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_edges_project_id_map_version_id_fkey" FOREIGN KEY (project_id, map_version_id) REFERENCES map_versions(project_id, map_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_edges_project_id_map_version_id_source_node_id_fkey" FOREIGN KEY (project_id, map_version_id, source_node_id) REFERENCES map_version_nodes(project_id, map_version_id, map_node_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_edges_project_id_map_version_id_target_node_id_fkey" FOREIGN KEY (project_id, map_version_id, target_node_id) REFERENCES map_version_nodes(project_id, map_version_id, map_node_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_edges_id_nonempty" CHECK (length(btrim(map_edge_id)) > 0)

CONSTRAINT "map_edges_not_self" CHECK (source_node_id <> target_node_id OR (relation_kind = ANY (ARRAY['CALLS'::text, 'IMPORTS'::text])))

CONSTRAINT "map_edges_relation_kind_nonempty" CHECK (length(btrim(relation_kind)) > 0)

CONSTRAINT "map_edges_status_nonempty" CHECK (length(btrim(status)) > 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 3](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000003_awop_08_01_map_schema/migration.sql) ｜ [変更 20261007000000](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/20261007000000_code_graph_recursive_edges/migration.sql)

### map_nodes

**構成要素** ｜ 構成マップと影響範囲 ｜ [物理ER図 構成マップの管理単位と版](./README.md#物理er図-構成マップの管理単位と版)

版をまたいで構成要素を追跡するための識別情報を保持する。

主キー `map_node_id` ｜ 8列 ｜ 外部キー2本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `map_node_id` | PK | `TEXT` | 不可 | — | 構成要素のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `map_kind` | — | `TEXT` | 不可 | — | マップの種別 |
| `node_kind` | — | `TEXT` | 不可 | — | 構成要素の種別 |
| `identity_key` | — | `TEXT` | 不可 | — | 要素を版間で識別するキー |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 最後に更新した時刻 |
| `repository_id` | FK | `TEXT` | 可 | — | 対象リポジトリのID |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, repository_id` | [`repositories`](#repositories) `(project_id, repository_id)` | 0..1 | 0..N | RESTRICT |

**参照元** [`map_version_nodes`](#map_version_nodes)、[`task_impacts`](#task_impacts)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `map_nodes_pkey` | 主キー | `map_node_id` | 全行 |
| `map_nodes_project_id_map_kind_identity_key_null_repository_key` | 条件付き一意 | `project_id, map_kind, identity_key` | `repository_id IS NULL` |
| `map_nodes_project_id_map_node_id_key` | 一意 | `project_id, map_node_id` | 全行 |
| `map_nodes_project_id_repository_id_map_kind_identity_key_key` | 条件付き一意 | `project_id, repository_id, map_kind, identity_key` | `repository_id IS NOT NULL` |
| `map_nodes_project_id_map_kind_node_kind_idx` | 通常 | `project_id, map_kind, node_kind` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック6件、トリガー0件）</summary>

```sql
CONSTRAINT "map_nodes_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_nodes_project_id_repository_id_fkey" FOREIGN KEY (project_id, repository_id) REFERENCES repositories(project_id, repository_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_nodes_id_nonempty" CHECK (length(btrim(map_node_id)) > 0)

CONSTRAINT "map_nodes_identity_key_nonempty" CHECK (length(btrim(identity_key)) > 0)

CONSTRAINT "map_nodes_kind_check" CHECK (map_kind = ANY (ARRAY['REPOSITORY_CODE_GRAPH'::text, 'IMPACT'::text]))

CONSTRAINT "map_nodes_node_kind_nonempty" CHECK (length(btrim(node_kind)) > 0)

CONSTRAINT "map_nodes_repository_id_nonempty" CHECK (repository_id IS NULL OR length(btrim(repository_id)) > 0)

CONSTRAINT "map_nodes_repository_scope_check" CHECK (map_kind = 'REPOSITORY_CODE_GRAPH'::text AND repository_id IS NOT NULL OR map_kind = 'IMPACT'::text AND repository_id IS NULL)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 3](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000003_awop_08_01_map_schema/migration.sql) ｜ [変更 18](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000018_awop_08_04_repository_scoped_map_nodes/migration.sql) ｜ [変更 19](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000019_awop_08_04_map_node_identity_integrity/migration.sql)

### map_roots

**マップの管理単位** ｜ 構成マップと影響範囲 ｜ [物理ER図 構成マップの管理単位と版](./README.md#物理er図-構成マップの管理単位と版)

プロジェクト内の構成マップの管理状態と版番号を記録する。

主キー `map_root_id` ｜ 6列 ｜ 外部キー1本 ｜ 索引2本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `map_root_id` | PK | `TEXT` | 不可 | — | マップ管理単位のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `version_number` | — | `INTEGER` | 不可 | `0` | 同じ対象の中での版番号 |
| `status` | — | `TEXT` | 不可 | `'CURRENT'::text` | 処理の現在の状態 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..1 | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `map_roots_pkey` | 主キー | `map_root_id` | 全行 |
| `map_roots_project_id_key` | 一意 | `project_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー1本、チェック3件、トリガー0件）</summary>

```sql
CONSTRAINT "map_roots_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_roots_id_nonempty" CHECK (length(btrim(map_root_id)) > 0)

CONSTRAINT "map_roots_status_check" CHECK (status = 'CURRENT'::text)

CONSTRAINT "map_roots_version_nonnegative" CHECK (version_number >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 3](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000003_awop_08_01_map_schema/migration.sql) ｜ [変更 13](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000013_awop_08_04_review_corrections/migration.sql)

### map_version_nodes

**版ごとの構成要素** ｜ 構成マップと影響範囲 ｜ [物理ER図 構成要素とその版の関係](./README.md#物理er図-構成要素とその版の関係)

その版での表示名や親子関係、統合先を記録する。

主キー `map_version_node_id` ｜ 11列 ｜ 外部キー5本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `map_version_node_id` | PK | `TEXT` | 不可 | — | 版ごとの構成要素のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `map_version_id` | FK | `TEXT` | 不可 | — | 構成マップ版のID |
| `map_node_id` | FK | `TEXT` | 不可 | — | 構成要素のID |
| `display_name` | — | `TEXT` | 可 | — | 画面での表示名 |
| `responsibility` | — | `TEXT` | 可 | — | 構成要素の責務 |
| `parent_node_id` | FK | `TEXT` | 可 | — | 親となる構成要素 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `merge_target_node_id` | FK | `TEXT` | 可 | — | 統合先の要素 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, map_node_id` | [`map_nodes`](#map_nodes) `(project_id, map_node_id)` | 1 | 0..N | RESTRICT |
| `project_id, map_version_id` | [`map_versions`](#map_versions) `(project_id, map_version_id)` | 1 | 0..N | RESTRICT |
| `project_id, map_version_id, merge_target_node_id` | [`map_version_nodes`](#map_version_nodes) `(project_id, map_version_id, map_node_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, map_version_id, parent_node_id` | [`map_version_nodes`](#map_version_nodes) `(project_id, map_version_id, map_node_id)` | 0..1 | 0..N | RESTRICT |

**参照元** [`map_edges`](#map_edges)、[`map_version_nodes`](#map_version_nodes)、[`task_impacts`](#task_impacts)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `map_version_nodes_pkey` | 主キー | `map_version_node_id` | 全行 |
| `map_version_nodes_project_id_map_version_id_map_node_id_key` | 一意 | `project_id, map_version_id, map_node_id` | 全行 |
| `map_version_nodes_project_id_map_version_node_id_key` | 一意 | `project_id, map_version_node_id` | 全行 |
| `map_version_nodes_project_id_map_version_id_status_idx` | 通常 | `project_id, map_version_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー5本、チェック7件、トリガー0件）</summary>

```sql
CONSTRAINT "map_version_nodes_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_version_nodes_project_id_map_node_id_fkey" FOREIGN KEY (project_id, map_node_id) REFERENCES map_nodes(project_id, map_node_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_version_nodes_project_id_map_version_id_fkey" FOREIGN KEY (project_id, map_version_id) REFERENCES map_versions(project_id, map_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_version_nodes_project_id_map_version_id_merge_target_n_fkey" FOREIGN KEY (project_id, map_version_id, merge_target_node_id) REFERENCES map_version_nodes(project_id, map_version_id, map_node_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_version_nodes_project_id_map_version_id_parent_node_id_fkey" FOREIGN KEY (project_id, map_version_id, parent_node_id) REFERENCES map_version_nodes(project_id, map_version_id, map_node_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_version_nodes_display_name_nonempty" CHECK (display_name IS NULL OR length(btrim(display_name)) > 0)

CONSTRAINT "map_version_nodes_id_nonempty" CHECK (length(btrim(map_version_node_id)) > 0)

CONSTRAINT "map_version_nodes_merge_target_not_self" CHECK (merge_target_node_id IS NULL OR merge_target_node_id <> map_node_id)

CONSTRAINT "map_version_nodes_merged_target_required" CHECK (status <> 'MERGED'::text OR merge_target_node_id IS NOT NULL)

CONSTRAINT "map_version_nodes_parent_not_self" CHECK (parent_node_id IS NULL OR parent_node_id <> map_node_id)

CONSTRAINT "map_version_nodes_responsibility_nonempty" CHECK (responsibility IS NULL OR length(btrim(responsibility)) > 0)

CONSTRAINT "map_version_nodes_status_check" CHECK (status = ANY (ARRAY['PROPOSED'::text, 'ACTIVE'::text, 'RETIRED'::text, 'MERGED'::text]))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 3](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000003_awop_08_01_map_schema/migration.sql)

### map_versions

**構成マップの版** ｜ 構成マップと影響範囲 ｜ [物理ER図 構成マップの管理単位と版](./README.md#物理er図-構成マップの管理単位と版)

基準のコミットや解析元と、確定したマップの版を対応付ける。

主キー `map_version_id` ｜ 13列 ｜ 外部キー4本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `map_version_id` | PK | `TEXT` | 不可 | — | 構成マップ版のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `repository_id` | FK | `TEXT` | 不可 | — | 対象リポジトリのID |
| `version_number` | — | `INTEGER` | 不可 | — | 同じ対象の中での版番号 |
| `map_kind` | — | `TEXT` | 不可 | — | マップの種別 |
| `base_commit_sha` | — | `TEXT` | 不可 | — | 比較の基準となるコミット |
| `source_digest` | — | `TEXT` | 不可 | — | 解析元の内容の照合値 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `created_by_runner_id` | FK | `TEXT` | 可 | — | 作成したRunner |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `created_by_runner_id` | [`runners`](#runners) `(runner_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, repository_id` | [`repositories`](#repositories) `(project_id, repository_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |

**参照元** [`analysis_bindings`](#analysis_bindings)、[`baseline_drafts`](#baseline_drafts)、[`evidence`](#evidence)、[`map_change_sets`](#map_change_sets)、[`map_edges`](#map_edges)、[`map_version_nodes`](#map_version_nodes)、[`specification_intent_reviews`](#specification_intent_reviews)、[`task_impacts`](#task_impacts)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `map_versions_pkey` | 主キー | `map_version_id` | 全行 |
| `map_versions_current_key` | 条件付き一意 | `project_id, repository_id, map_kind` | `status = 'CURRENT'::text` |
| `map_versions_project_id_map_version_id_key` | 一意 | `project_id, map_version_id` | 全行 |
| `map_versions_project_id_repository_id_version_number_map_ki_key` | 一意 | `project_id, repository_id, version_number, map_kind` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー4本、チェック7件、トリガー0件）</summary>

```sql
CONSTRAINT "map_versions_created_by_runner_id_fkey" FOREIGN KEY (created_by_runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_versions_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_versions_project_id_repository_id_fkey" FOREIGN KEY (project_id, repository_id) REFERENCES repositories(project_id, repository_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_versions_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "map_versions_base_commit_sha_nonempty" CHECK (length(btrim(base_commit_sha)) > 0)

CONSTRAINT "map_versions_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "map_versions_kind_check" CHECK (map_kind = ANY (ARRAY['REPOSITORY_CODE_GRAPH'::text, 'IMPACT'::text]))

CONSTRAINT "map_versions_source_digest_nonempty" CHECK (length(btrim(source_digest)) > 0)

CONSTRAINT "map_versions_status_check" CHECK (status = ANY (ARRAY['DRAFT'::text, 'CURRENT'::text, 'SUPERSEDED'::text, 'STALE'::text, 'INVALIDATED'::text]))

CONSTRAINT "map_versions_version_nonnegative" CHECK (version >= 0)

CONSTRAINT "map_versions_version_number_nonnegative" CHECK (version_number >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### membership_additional_roles

**追加の役割** ｜ プロジェクトと権限 ｜ [物理ER図 利用者の所属と追加の役割](./README.md#物理er図-利用者の所属と追加の役割)

所属する利用者の基本の役割に追加する役割を記録する。

主キー `project_id, user_id, role_key` ｜ 8列 ｜ 外部キー3本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `project_id` | PK/FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `user_id` | PK/FK | `TEXT` | 不可 | — | 対象利用者のID |
| `role_key` | PK | `TEXT` | 不可 | — | 役割の識別名 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `assigned_by_user_id` | FK | `TEXT` | 可 | — | 割当を行った利用者 |
| `assigned_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 割当を確定した時刻 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `assigned_by_user_id` | [`users`](#users) `(user_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, user_id` | [`memberships`](#memberships) `(project_id, user_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `membership_additional_roles_pkey` | 主キー | `project_id, user_id, role_key` | 全行 |
| `membership_additional_roles_project_id_role_key_idx` | 通常 | `project_id, role_key` | 全行 |
| `membership_additional_roles_user_id_project_id_idx` | 通常 | `user_id, project_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "membership_additional_roles_assigned_by_user_id_fkey" FOREIGN KEY (assigned_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "membership_additional_roles_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "membership_additional_roles_project_id_user_id_fkey" FOREIGN KEY (project_id, user_id) REFERENCES memberships(project_id, user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "membership_additional_roles_role_key_check" CHECK (role_key = 'REQUEST_CREATOR'::text)

CONSTRAINT "membership_additional_roles_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 54](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000054_awop_09_21_c1_fixed_roles/migration.sql) ｜ [変更 59](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000059_awop_02_10_c1_remove_task_planner/migration.sql)

### memberships

**所属** ｜ プロジェクトと権限 ｜ [物理ER図 利用者の所属と追加の役割](./README.md#物理er図-利用者の所属と追加の役割)

利用者がどのプロジェクトにどの権限で参加しているかを記録する。

主キー `project_id, user_id` ｜ 10列 ｜ 外部キー4本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `project_id` | PK/FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `user_id` | PK/FK | `TEXT` | 不可 | — | 対象利用者のID |
| `role_key` | FK | `TEXT` | 不可 | — | 役割の識別名 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `joined_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 参加した時刻 |
| `left_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 参加を終了した時刻 |
| `changed_by_user_id` | FK | `TEXT` | 可 | — | 設定を変更した利用者 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `changed_by_user_id` | [`users`](#users) `(user_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, role_key` | [`project_roles`](#project_roles) `(project_id, role_key)` | 1 | 0..N | RESTRICT |
| `user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |

**参照元** [`membership_additional_roles`](#membership_additional_roles)、[`tasks`](#tasks)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `memberships_pkey` | 主キー | `project_id, user_id` | 全行 |
| `memberships_project_id_status_idx` | 通常 | `project_id, status` | 全行 |
| `memberships_user_id_status_project_id_idx` | 通常 | `user_id, status, project_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー4本、チェック4件、トリガー0件）</summary>

```sql
CONSTRAINT "memberships_changed_by_user_id_fkey" FOREIGN KEY (changed_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "memberships_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "memberships_project_id_role_key_fkey" FOREIGN KEY (project_id, role_key) REFERENCES project_roles(project_id, role_key) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "memberships_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "memberships_left_at_check" CHECK (status = 'ACTIVE'::text AND left_at IS NULL OR status <> 'ACTIVE'::text AND left_at IS NOT NULL)

CONSTRAINT "memberships_role_key_check" CHECK (role_key = ANY (ARRAY['PROJECT_ADMIN'::text, 'MEMBER'::text, 'VIEWER'::text]))

CONSTRAINT "memberships_status_check" CHECK (status = ANY (ARRAY['ACTIVE'::text, 'LEFT'::text, 'REVOKED'::text]))

CONSTRAINT "memberships_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 4](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000004_awop_02_03_role_permissions/migration.sql)

### oauth_states

**OAuth認証の状態** ｜ 認証とセッション ｜ [物理ER図 認証とログインの復元世代](./README.md#物理er図-認証とログインの復元世代)

ログインを始めたブラウザと戻り先を照合し、同じ認証状態の再利用を防ぐ。

主キー `oauth_state_id` ｜ 17列 ｜ 外部キー1本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `oauth_state_id` | PK | `TEXT` | 不可 | — | 認証開始時の状態ID |
| `material_digest` | — | `TEXT` | 不可 | — | 提示値との照合に使う値 |
| `hmac_environment` | — | `TEXT` | 不可 | — | 照合値を区別する環境 |
| `hmac_purpose` | — | `TEXT` | 不可 | — | 照合値を区別する用途 |
| `digest_version` | — | `INTEGER` | 不可 | — | 照合方式の版 |
| `provider_id` | — | `TEXT` | 不可 | — | 利用先サービスのID |
| `callback_route_id` | — | `TEXT` | 不可 | — | 認証後の戻り先の識別子 |
| `transaction_binding` | — | `TEXT` | 不可 | — | 認証の開始と戻りを結ぶ値 |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `issued_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 発行した時刻 |
| `expires_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 有効期限 |
| `consumed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 一度限りの情報を使用した時刻 |
| `revoked_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 失効させた時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `oauth_states_pkey` | 主キー | `oauth_state_id` | 全行 |
| `oauth_states_hmac_environment_hmac_purpose_digest_version_m_key` | 一意 | `hmac_environment, hmac_purpose, digest_version, material_digest` | 全行 |
| `oauth_states_restore_generation_status_idx` | 通常 | `restore_generation, status` | 全行 |
| `oauth_states_status_expires_at_idx` | 通常 | `status, expires_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー1本、チェック0件、トリガー0件）</summary>

```sql
CONSTRAINT "oauth_states_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT
```

</details>

[索引へ](#テーブル索引) ｜ [作成 2](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000002_auth_session_boundaries/migration.sql)

### operation_results

**操作結果** ｜ 実行と再開 ｜ [物理ER図 指示に対する操作結果](./README.md#物理er図-指示に対する操作結果)

指示に対して届いた結果と順序を照合する。

主キー `result_id` ｜ 13列 ｜ 外部キー5本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `result_id` | PK | `TEXT` | 不可 | — | 処理結果のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `command_id` | FK | `TEXT` | 不可 | — | 処理指示のID |
| `operation_id` | — | `TEXT` | 不可 | — | 再送をまたいで使う操作ID |
| `execution_id` | FK | `TEXT` | 不可 | — | 実行のID |
| `runner_session_id` | FK | `TEXT` | 不可 | — | Runnerの接続ID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `payload_digest` | — | `TEXT` | 不可 | — | 送受信した内容の照合値 |
| `result_status` | — | `TEXT` | 不可 | — | 処理結果の状態 |
| `result_sequence` | — | `BIGINT` | 不可 | — | 結果を受け取る順序 |
| `safe_summary` | — | `JSONB` | 可 | — | 記録できる範囲に絞った要約 |
| `received_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 受信した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, command_id` | [`command_outbox`](#command_outbox) `(project_id, command_id)` | 1 | 0..N | RESTRICT |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_session_id)` | 1 | 0..N | RESTRICT |

**参照元** [`remote_cancel_target_bindings`](#remote_cancel_target_bindings)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `operation_results_pkey` | 主キー | `result_id` | 全行 |
| `operation_results_project_id_command_id_result_sequence_key` | 一意 | `project_id, command_id, result_sequence` | 全行 |
| `operation_results_project_id_result_id_key` | 一意 | `project_id, result_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー5本、チェック6件、トリガー0件）</summary>

```sql
CONSTRAINT "operation_results_project_id_command_id_fkey" FOREIGN KEY (project_id, command_id) REFERENCES command_outbox(project_id, command_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "operation_results_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "operation_results_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "operation_results_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "operation_results_runner_session_id_fkey" FOREIGN KEY (runner_session_id) REFERENCES runner_sessions(runner_session_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "operation_results_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "operation_results_payload_digest_nonempty" CHECK (length(btrim(payload_digest)) > 0)

CONSTRAINT "operation_results_safe_summary_json_check" CHECK (safe_summary IS NULL OR (jsonb_typeof(safe_summary) = ANY (ARRAY['object'::text, 'array'::text])))

CONSTRAINT "operation_results_sequence_nonnegative" CHECK (result_sequence >= 0)

CONSTRAINT "operation_results_status_check" CHECK (result_status = ANY (ARRAY['SUCCEEDED'::text, 'FAILED'::text, 'UNKNOWN'::text, 'REJECTED'::text]))

CONSTRAINT "operation_results_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### pairing_codes

**ペアリングコード** ｜ リポジトリとRunner ｜ [物理ER図 Runnerの登録と所有者](./README.md#物理er図-runnerの登録と所有者)

Runnerの登録要求と登録結果を照合し、コードの再使用を防ぐ。

主キー `pairing_code_id` ｜ 15列 ｜ 外部キー3本 ｜ 索引6本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `pairing_code_id` | PK | `TEXT` | 不可 | — | ペアリングコードのID |
| `material_digest` | — | `TEXT` | 不可 | — | 提示値との照合に使う値 |
| `digest_purpose` | — | `TEXT` | 不可 | — | 照合値の用途 |
| `digest_version` | — | `INTEGER` | 不可 | — | 照合方式の版 |
| `owner_user_id` | FK | `TEXT` | 不可 | — | 所有者のID |
| `canonical_origin` | — | `TEXT` | 不可 | — | 正規化した接続元 |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `issued_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 発行した時刻 |
| `expires_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 有効期限 |
| `consumed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 一度限りの情報を使用した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `registered_runner_id` | FK | `TEXT` | 可 | — | 登録が完了したRunner |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `owner_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `registered_runner_id` | [`runners`](#runners) `(runner_id)` | 0..1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `pairing_codes_pkey` | 主キー | `pairing_code_id` | 全行 |
| `pairing_codes_digest_purpose_digest_version_material_digest_key` | 一意 | `digest_purpose, digest_version, material_digest` | 全行 |
| `pairing_codes_owner_user_id_status_idx` | 通常 | `owner_user_id, status` | 全行 |
| `pairing_codes_registered_runner_id_status_idx` | 通常 | `registered_runner_id, status` | 全行 |
| `pairing_codes_restore_generation_status_idx` | 通常 | `restore_generation, status` | 全行 |
| `pairing_codes_status_expires_at_idx` | 通常 | `status, expires_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック8件、トリガー0件）</summary>

```sql
CONSTRAINT "pairing_codes_owner_user_id_fkey" FOREIGN KEY (owner_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "pairing_codes_registered_runner_id_fkey" FOREIGN KEY (registered_runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "pairing_codes_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "pairing_codes_consumed_at_state_check" CHECK ((status = 'CONSUMED'::text) = (consumed_at IS NOT NULL))

CONSTRAINT "pairing_codes_digest_purpose_check" CHECK (digest_purpose = 'pairing-code'::text)

CONSTRAINT "pairing_codes_digest_version_positive" CHECK (digest_version >= 1)

CONSTRAINT "pairing_codes_expiry_after_issue" CHECK (expires_at > issued_at)

CONSTRAINT "pairing_codes_material_digest_check" CHECK (material_digest ~ '^[0-9a-f]{64}$'::text)

CONSTRAINT "pairing_codes_registered_runner_status_check" CHECK (registered_runner_id IS NULL OR (status = ANY (ARRAY['PENDING'::text, 'CONSUMED'::text])))

CONSTRAINT "pairing_codes_status_check" CHECK (status = ANY (ARRAY['PENDING'::text, 'CONSUMED'::text, 'EXPIRED'::text, 'REVOKED'::text]))

CONSTRAINT "pairing_codes_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 5](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000005_awop_05_02_pairing/migration.sql) ｜ [変更 6](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000006_awop_05_02_atomic_registration/migration.sql) ｜ [変更 43](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000043_awop_07_12_r6_runner_reauthentication/migration.sql)

### project_automation_settings

**自動操作の設定** ｜ プロジェクトと権限 ｜ [物理ER図 自動操作の設定と利用許可](./README.md#物理er図-自動操作の設定と利用許可)

コミット、Push、ドラフトPR作成を自動で行うかをプロジェクト単位で管理する。

主キー `project_id` ｜ 8列 ｜ 外部キー1本 ｜ 索引1本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `project_id` | PK/FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `project_kind` | — | `TEXT` | 不可 | `'STANDARD'::text` | プロジェクトの種別 |
| `automatic_commit` | — | `BOOLEAN` | 不可 | `false` | 自動コミットの有効化 |
| `automatic_push` | — | `BOOLEAN` | 不可 | `false` | 自動Pushの有効化 |
| `automatic_draft_pr` | — | `BOOLEAN` | 不可 | `false` | ドラフトPR自動作成の有効化 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..1 | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `project_automation_settings_pkey` | 主キー | `project_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー1本、チェック0件、トリガー0件）</summary>

```sql
CONSTRAINT "project_automation_settings_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT
```

</details>

[索引へ](#テーブル索引) ｜ [作成 46](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000046_awop_09_19_c5_automation_settings/migration.sql)

### project_deletion_recovery

**プロジェクト削除の再開** ｜ バックアップと復元 ｜ [物理ER図 プロジェクトの削除と復元](./README.md#物理er図-プロジェクトの削除と復元)

削除要求時の対象と処理状態を保存し、失敗した操作を再開できるようにする。

主キー `project_id` ｜ 12列 ｜ 外部キー1本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `project_id` | PK/FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `expected_project_name` | — | `TEXT` | 不可 | — | 削除前に照合するプロジェクト名 |
| `expected_project_version` | — | `INTEGER` | 不可 | — | 削除前に照合するプロジェクトの版 |
| `actor_id` | — | `TEXT` | 不可 | — | 操作主体の識別子 |
| `operation_id` | — | `TEXT` | 不可 | — | 再送をまたいで使う操作ID |
| `operation_state` | — | `TEXT` | 不可 | — | 操作の進行状態 |
| `lease_expires_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 処理の占有期限 |
| `last_attempt_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に処理を試みた時刻 |
| `failure_reason` | — | `TEXT` | 可 | — | 失敗した理由 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..1 | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `project_deletion_recovery_pkey` | 主キー | `project_id` | 全行 |
| `project_deletion_recovery_operation_id_key` | 一意 | `operation_id` | 全行 |
| `project_deletion_recovery_operation_state_lease_expires_at_idx` | 通常 | `operation_state, lease_expires_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー1本、チェック3件、トリガー0件）</summary>

```sql
CONSTRAINT "project_deletion_recovery_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "project_deletion_recovery_expected_version_check" CHECK (expected_project_version >= 0)

CONSTRAINT "project_deletion_recovery_state_check" CHECK ((operation_state = ANY (ARRAY['PREPARED'::text, 'DELETING'::text])) AND failure_reason IS NULL OR operation_state = 'FAILED'::text AND failure_reason IS NOT NULL AND length(btrim(failure_reason)) > 0)

CONSTRAINT "project_deletion_recovery_version_check" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 59](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000059_awop_09_24_c2_project_deletion/migration.sql)

### project_provider_permissions

**プロジェクトの利用許可** ｜ リポジトリとRunner ｜ [物理ER図 自動操作の設定と利用許可](./README.md#物理er図-自動操作の設定と利用許可)

AIプロバイダーとアダプターの利用を許可した人と許可状態を記録する。

主キー `project_provider_permission_id` ｜ 10列 ｜ 外部キー2本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `project_provider_permission_id` | PK | `TEXT` | 不可 | — | プロジェクトによる利用許可のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `provider_id` | — | `TEXT` | 不可 | — | 利用先サービスのID |
| `adapter_id` | — | `TEXT` | 不可 | — | 連携アダプターの識別子 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `authorized_by_user_id` | FK | `TEXT` | 不可 | — | 許可した利用者 |
| `authorized_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 許可を与えた時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `authorized_by_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | CASCADE |

**参照元** [`execution_policy_snapshots`](#execution_policy_snapshots)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `project_provider_permissions_pkey` | 主キー | `project_provider_permission_id` | 全行 |
| `project_provider_permissions_project_id_project_provider_pe_key` | 一意 | `project_id, project_provider_permission_id` | 全行 |
| `project_provider_permissions_project_id_provider_id_adapter_key` | 一意 | `project_id, provider_id, adapter_id` | 全行 |
| `project_provider_permissions_project_id_status_idx` | 通常 | `project_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "project_provider_permissions_authorized_by_user_id_fkey" FOREIGN KEY (authorized_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "project_provider_permissions_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE CASCADE

CONSTRAINT "project_provider_permissions_status_check" CHECK (status = ANY (ARRAY['ALLOWED'::text, 'REVOKED'::text]))

CONSTRAINT "project_provider_permissions_version_check" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 23](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000023_awop_09_06_provider_permissions/migration.sql)

### project_role_permissions

**操作権限** ｜ プロジェクトと権限 ｜ [物理ER図 役割と操作権限](./README.md#物理er図-役割と操作権限)

役割ごとに対象操作を許可するかを記録する。

主キー `project_id, role_key, operation_key` ｜ 7列 ｜ 外部キー2本 ｜ 索引2本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `project_id` | PK/FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `role_key` | PK/FK | `TEXT` | 不可 | — | 役割の識別名 |
| `operation_key` | PK | `TEXT` | 不可 | — | 権限を判定する操作名 |
| `enabled` | — | `BOOLEAN` | 不可 | — | 設定が有効かどうか |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, role_key` | [`project_roles`](#project_roles) `(project_id, role_key)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `project_role_permissions_pkey` | 主キー | `project_id, role_key, operation_key` | 全行 |
| `project_role_permissions_project_id_operation_key_enabled_idx` | 通常 | `project_id, operation_key, enabled` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック3件、トリガー0件）</summary>

```sql
CONSTRAINT "project_role_permissions_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "project_role_permissions_project_id_role_key_fkey" FOREIGN KEY (project_id, role_key) REFERENCES project_roles(project_id, role_key) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "project_role_permissions_operation_key_check" CHECK (operation_key = ANY (ARRAY['PROJECT_VIEW'::text, 'PROJECT_SETTINGS_MANAGE'::text, 'MEMBERSHIP_MANAGE'::text, 'ROLE_PERMISSION_MANAGE'::text, 'REQUEST_CREATE'::text, 'TASK_PLAN_REVIEW'::text, 'TASK_VIEW'::text, 'TASK_RECEIVE'::text, 'TASK_EXECUTE'::text]))

CONSTRAINT "project_role_permissions_role_key_check" CHECK (role_key = ANY (ARRAY['PROJECT_ADMIN'::text, 'MEMBER'::text, 'VIEWER'::text]))

CONSTRAINT "project_role_permissions_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 4](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000004_awop_02_03_role_permissions/migration.sql) ｜ [変更 54](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000054_awop_09_21_c1_fixed_roles/migration.sql)

### project_roles

**プロジェクト内の役割** ｜ プロジェクトと権限 ｜ [物理ER図 役割と操作権限](./README.md#物理er図-役割と操作権限)

プロジェクト内で使える役割を識別する。

主キー `project_id, role_key` ｜ 5列 ｜ 外部キー1本 ｜ 索引2本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `project_id` | PK/FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `role_key` | PK | `TEXT` | 不可 | — | 役割の識別名 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |

**参照元** [`invites`](#invites)、[`memberships`](#memberships)、[`project_role_permissions`](#project_role_permissions)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `project_roles_pkey` | 主キー | `project_id, role_key` | 全行 |
| `project_roles_project_id_idx` | 通常 | `project_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー1本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "project_roles_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "project_roles_role_key_check" CHECK (role_key = ANY (ARRAY['PROJECT_ADMIN'::text, 'MEMBER'::text, 'VIEWER'::text]))

CONSTRAINT "project_roles_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 4](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000004_awop_02_03_role_permissions/migration.sql)

### projects

**プロジェクト** ｜ プロジェクトと権限 ｜ [物理ER図 利用者の所属と追加の役割](./README.md#物理er図-利用者の所属と追加の役割)

業務データ、所属、リポジトリを分離する単位。名称と作成者を記録する。

主キー `project_id` ｜ 6列 ｜ 外部キー1本 ｜ 索引2本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `project_id` | PK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `name` | — | `TEXT` | 不可 | — | プロジェクト名 |
| `created_by_user_id` | FK | `TEXT` | 不可 | — | 作成した利用者 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `created_by_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |

**参照元** [`analysis_bindings`](#analysis_bindings)、[`approvals`](#approvals)、[`artifact_cleanup_recovery`](#artifact_cleanup_recovery)、[`artifact_metadata`](#artifact_metadata)、[`audit_events`](#audit_events)、[`backup_generations`](#backup_generations)、[`baseline_draft_history`](#baseline_draft_history)、[`baseline_drafts`](#baseline_drafts)、[`blockers`](#blockers)、[`cancel_revert_bindings`](#cancel_revert_bindings)、[`cancel_reviews`](#cancel_reviews)、[`cancel_terminal_applications`](#cancel_terminal_applications)、[`change_reservations`](#change_reservations)、[`checkpoint_metadata`](#checkpoint_metadata)、[`claims`](#claims)、[`command_outbox`](#command_outbox)、[`confirmation_codes`](#confirmation_codes)、[`conflict_decisions`](#conflict_decisions)、[`contract_repositories`](#contract_repositories)、[`contract_roots`](#contract_roots)、[`contract_versions`](#contract_versions)、[`conversation_messages`](#conversation_messages)、[`evidence`](#evidence)、[`execution_events`](#execution_events)、[`execution_policy_snapshots`](#execution_policy_snapshots)、[`execution_provider_audits`](#execution_provider_audits)、[`executions`](#executions)、[`human_gate_decisions`](#human_gate_decisions)、[`human_gates`](#human_gates)、[`invites`](#invites)、[`leases`](#leases)、[`map_change_sets`](#map_change_sets)、[`map_edges`](#map_edges)、[`map_nodes`](#map_nodes)、[`map_roots`](#map_roots)、[`map_version_nodes`](#map_version_nodes)、[`map_versions`](#map_versions)、[`membership_additional_roles`](#membership_additional_roles)、[`memberships`](#memberships)、[`operation_results`](#operation_results)、[`project_automation_settings`](#project_automation_settings)、[`project_deletion_recovery`](#project_deletion_recovery)、[`project_provider_permissions`](#project_provider_permissions)、[`project_role_permissions`](#project_role_permissions)、[`project_roles`](#project_roles)、[`remote_cancel_handoffs`](#remote_cancel_handoffs)、[`remote_cancel_target_bindings`](#remote_cancel_target_bindings)、[`repositories`](#repositories)、[`repository_runner_bindings`](#repository_runner_bindings)、[`request_conversation_commands`](#request_conversation_commands)、[`request_conversation_results`](#request_conversation_results)、[`requests`](#requests)、[`runner_bindings`](#runner_bindings)、[`runner_finalizer_commands`](#runner_finalizer_commands)、[`runner_provider_account_permissions`](#runner_provider_account_permissions)、[`specification_intent_reviews`](#specification_intent_reviews)、[`task_comments`](#task_comments)、[`task_decision_answers`](#task_decision_answers)、[`task_dependencies`](#task_dependencies)、[`task_dependency_notifications`](#task_dependency_notifications)、[`task_group_dashboard_display_bindings`](#task_group_dashboard_display_bindings)、[`task_groups`](#task_groups)、[`task_impacts`](#task_impacts)、[`task_plans`](#task_plans)、[`task_queue_entries`](#task_queue_entries)、[`task_repositories`](#task_repositories)、[`tasks`](#tasks)、[`verification_snapshots`](#verification_snapshots)、[`worker_task_proposal_reservations`](#worker_task_proposal_reservations)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `projects_pkey` | 主キー | `project_id` | 全行 |
| `projects_created_by_user_id_created_at_idx` | 通常 | `created_by_user_id, created_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー1本、チェック2件、トリガー2件）</summary>

```sql
CONSTRAINT "projects_created_by_user_id_fkey" FOREIGN KEY (created_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "projects_name_nonempty" CHECK (length(btrim(name)) > 0)

CONSTRAINT "projects_version_nonnegative" CHECK (version >= 0)

CREATE TRIGGER awop_backup_project_deleted AFTER DELETE ON projects FOR EACH ROW EXECUTE FUNCTION awop_record_backup_project_deletion()

CREATE TRIGGER projects_automation_settings_after_insert AFTER INSERT ON projects FOR EACH ROW EXECUTE FUNCTION awop_project_automation_settings_defaults()
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### remote_cancel_handoffs

**取消し操作の引き継ぎ** ｜ 人の判断と取消し ｜ [物理ER図 取消しの確認とリモート操作](./README.md#物理er図-取消しの確認とリモート操作)

取消しに必要なリモート操作の依存順、送達と応答を記録する。

主キー `handoff_id` ｜ 38列 ｜ 外部キー6本 ｜ 索引6本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `handoff_version` | — | `INTEGER` | 不可 | `1` | 引き継ぎの形式の版 |
| `handoff_id` | PK | `TEXT` | 不可 | — | 引き継ぎのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `cancel_review_id` | FK | `TEXT` | 不可 | — | 取消し確認のID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 不可 | — | 実行のID |
| `snapshot_id` | FK | `TEXT` | 不可 | — | 検証時点の記録ID |
| `binding_id` | FK | `TEXT` | 不可 | — | 対象との対応付けのID |
| `operation_id` | — | `TEXT` | 不可 | — | 再送をまたいで使う操作ID |
| `remote_action` | — | `TEXT` | 不可 | — | リモートに対して行う操作 |
| `sequence` | — | `INTEGER` | 不可 | `0` | 記録または操作の順序 |
| `depends_on_operation_id` | — | `TEXT` | 可 | — | 先に完了すべき操作 |
| `expected_task_version` | — | `INTEGER` | 不可 | — | 前提とするチケットの版 |
| `expected_review_version` | — | `INTEGER` | 不可 | — | 前提とする取消し確認の版 |
| `expected_snapshot_version` | — | `INTEGER` | 不可 | — | 前提とする検証記録の版 |
| `expected_binding_version` | — | `INTEGER` | 不可 | — | 前提とする対応付けの版 |
| `payload_digest` | — | `TEXT` | 不可 | — | 送受信した内容の照合値 |
| `safe_parameters` | — | `JSONB` | 不可 | — | 操作に必要な保存可能な引数 |
| `status` | — | `TEXT` | 不可 | `'PENDING'::text` | 処理の現在の状態 |
| `sent_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 送信した時刻 |
| `acknowledged_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 受領確認を受けた時刻 |
| `result_id` | — | `TEXT` | 可 | — | 処理結果のID |
| `result_status` | — | `TEXT` | 可 | — | 処理結果の状態 |
| `result_sequence` | — | `INTEGER` | 可 | — | 結果を受け取る順序 |
| `result_payload_digest` | — | `TEXT` | 可 | — | 結果データの照合値 |
| `evidence_id` | — | `TEXT` | 可 | — | 証跡のID |
| `evidence_digest` | — | `TEXT` | 可 | — | 証跡の照合値 |
| `last_error_code` | — | `TEXT` | 可 | — | 直近のエラー区分 |
| `completed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 処理を完了した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `dispatch_attempt_id` | — | `TEXT` | 可 | — | 送信の試行を識別するID |
| `claimed_runner_id` | — | `TEXT` | 可 | — | 引き受けたRunner |
| `claimed_runner_session_id` | — | `TEXT` | 可 | — | 引受時のRunner接続 |
| `claimed_restore_generation` | — | `BIGINT` | 可 | — | 引受時の復元世代 |
| `claimed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 処理を引き受けた時刻 |
| `claim_expires_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 処理の占有期限 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, binding_id` | [`remote_cancel_target_bindings`](#remote_cancel_target_bindings) `(project_id, binding_id)` | 1 | 0..N | RESTRICT |
| `project_id, cancel_review_id` | [`cancel_reviews`](#cancel_reviews) `(project_id, cancel_review_id)` | 1 | 0..N | RESTRICT |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, snapshot_id` | [`verification_snapshots`](#verification_snapshots) `(project_id, snapshot_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `remote_cancel_handoffs_pkey` | 主キー | `handoff_id` | 全行 |
| `remote_cancel_handoffs_project_handoff_key` | 一意 | `project_id, handoff_id` | 全行 |
| `remote_cancel_handoffs_project_operation_key` | 一意 | `project_id, operation_id` | 全行 |
| `remote_cancel_handoffs_claim_idx` | 通常 | `claimed_runner_id, claimed_runner_session_id, claim_expires_at` | 全行 |
| `remote_cancel_handoffs_recovery_order_idx` | 通常 | `project_id, status, created_at, sequence, handoff_id` | 全行 |
| `remote_cancel_handoffs_task_snapshot_status_idx` | 通常 | `project_id, task_id, snapshot_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー6本、チェック6件、トリガー0件）</summary>

```sql
CONSTRAINT "remote_cancel_handoffs_project_binding_fkey" FOREIGN KEY (project_id, binding_id) REFERENCES remote_cancel_target_bindings(project_id, binding_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_handoffs_project_cancel_review_fkey" FOREIGN KEY (project_id, cancel_review_id) REFERENCES cancel_reviews(project_id, cancel_review_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_handoffs_project_execution_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_handoffs_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_handoffs_project_snapshot_fkey" FOREIGN KEY (project_id, snapshot_id) REFERENCES verification_snapshots(project_id, snapshot_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_handoffs_project_task_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_handoffs_claim_state_check" CHECK ((dispatch_attempt_id IS NULL) = (claimed_runner_id IS NULL) AND (dispatch_attempt_id IS NULL) = (claimed_runner_session_id IS NULL) AND (dispatch_attempt_id IS NULL) = (claimed_restore_generation IS NULL) AND (dispatch_attempt_id IS NULL) = (claimed_at IS NULL) AND (dispatch_attempt_id IS NULL) = (claim_expires_at IS NULL) AND (claim_expires_at IS NULL OR claim_expires_at > claimed_at))

CONSTRAINT "remote_cancel_handoffs_digest_check" CHECK (payload_digest ~ '^sha256:[0-9a-f]{64}$'::text AND (result_payload_digest IS NULL OR result_payload_digest ~ '^sha256:[0-9a-f]{64}$'::text) AND (evidence_digest IS NULL OR evidence_digest ~ '^sha256:[0-9a-f]{64}$'::text))

CONSTRAINT "remote_cancel_handoffs_identity_check" CHECK (length(btrim(handoff_id)) > 0 AND length(btrim(project_id)) > 0 AND length(btrim(cancel_review_id)) > 0 AND length(btrim(task_id)) > 0 AND length(btrim(execution_id)) > 0 AND length(btrim(snapshot_id)) > 0 AND length(btrim(binding_id)) > 0 AND length(btrim(operation_id)) > 0 AND length(btrim(payload_digest)) > 0 AND (depends_on_operation_id IS NULL OR length(btrim(depends_on_operation_id)) > 0) AND (result_id IS NULL OR length(btrim(result_id)) > 0) AND (evidence_id IS NULL OR length(btrim(evidence_id)) > 0) AND (last_error_code IS NULL OR length(btrim(last_error_code)) > 0))

CONSTRAINT "remote_cancel_handoffs_no_control_characters_check" CHECK (handoff_id !~ '[[:space:][:cntrl:]\\/]'::text AND project_id !~ '[[:space:][:cntrl:]\\/]'::text AND cancel_review_id !~ '[[:space:][:cntrl:]\\/]'::text AND task_id !~ '[[:space:][:cntrl:]\\/]'::text AND execution_id !~ '[[:space:][:cntrl:]\\/]'::text AND snapshot_id !~ '[[:space:][:cntrl:]\\/]'::text AND binding_id !~ '[[:space:][:cntrl:]\\/]'::text AND operation_id !~ '[[:space:][:cntrl:]\\/]'::text AND remote_action !~ '[[:space:][:cntrl:]]'::text AND (depends_on_operation_id IS NULL OR depends_on_operation_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (result_id IS NULL OR result_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (evidence_id IS NULL OR evidence_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (last_error_code IS NULL OR last_error_code !~ '[[:space:][:cntrl:]]'::text) AND safe_parameters::text !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text)

CONSTRAINT "remote_cancel_handoffs_safe_parameters_check" CHECK (jsonb_typeof(safe_parameters) = 'object'::text)

CONSTRAINT "remote_cancel_handoffs_state_check" CHECK (handoff_version = 1 AND sequence >= 0 AND expected_task_version >= 0 AND expected_review_version >= 0 AND expected_snapshot_version >= 0 AND expected_binding_version = 1 AND version >= 0 AND (remote_action = ANY (ARRAY['CLOSE_PULL_REQUEST'::text, 'DELETE_REMOTE_BRANCH'::text, 'CREATE_REVERT_REQUEST'::text])) AND (status = ANY (ARRAY['PENDING'::text, 'SENT'::text, 'ACKNOWLEDGED'::text, 'RESULT_RECEIVED'::text, 'RECONCILIATION_REQUIRED'::text, 'FAILED'::text])) AND (result_status IS NULL OR (result_status = ANY (ARRAY['SUCCEEDED'::text, 'FAILED'::text, 'UNKNOWN'::text, 'REJECTED'::text]))) AND (result_sequence IS NULL OR result_sequence >= 0) AND (status = 'PENDING'::text OR sent_at IS NOT NULL OR status = 'RECONCILIATION_REQUIRED'::text) AND (acknowledged_at IS NULL OR sent_at IS NOT NULL) AND (completed_at IS NULL OR completed_at >= created_at))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 39](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000039_awop_07_12_r1_remote_cancel_handoff/migration.sql) ｜ [変更 42](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000042_awop_07_12_r6_runner_transport/migration.sql)

### remote_cancel_target_bindings

**取消し対象の特定** ｜ 人の判断と取消し ｜ [物理ER図 取消しの確認とリモート操作](./README.md#物理er図-取消しの確認とリモート操作)

取消しの対象になるリモートの変更と、その特定に用いた根拠を保存する。

主キー `binding_id` ｜ 22列 ｜ 外部キー7本 ｜ 索引7本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `binding_version` | — | `INTEGER` | 不可 | `1` | 対応付けの版 |
| `binding_id` | PK | `TEXT` | 不可 | — | 対象との対応付けのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 不可 | — | 実行のID |
| `snapshot_id` | FK | `TEXT` | 不可 | — | 検証時点の記録ID |
| `repository_id` | FK | `TEXT` | 不可 | — | 対象リポジトリのID |
| `operation_id` | — | `TEXT` | 不可 | — | 再送をまたいで使う操作ID |
| `finalizer_result_id` | FK | `TEXT` | 不可 | — | 統合処理の結果ID |
| `remote_evidence_id` | FK | `TEXT` | 不可 | — | リモート操作の証跡ID |
| `target_kind` | — | `TEXT` | 不可 | — | 操作対象の区分 |
| `base_branch` | — | `TEXT` | 不可 | — | 基準ブランチ |
| `base_commit_sha` | — | `TEXT` | 不可 | — | 比較の基準となるコミット |
| `content_identifier` | — | `TEXT` | 不可 | — | 検証対象の内容の識別子 |
| `pull_request_number` | — | `INTEGER` | 可 | — | 対象のプルリクエスト番号 |
| `remote_branch_name` | — | `TEXT` | 可 | — | リモートのブランチ名 |
| `integrated_commit_sha` | — | `TEXT` | 可 | — | 統合後のコミット |
| `remote_commit_sha` | — | `TEXT` | 可 | — | リモートで確認したコミット |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `assigned_runner_id` | — | `TEXT` | 可 | — | 割り当てたRunner |
| `repository_runner_binding_id` | — | `TEXT` | 可 | — | Runnerとリポジトリの対応ID |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, remote_evidence_id` | [`evidence`](#evidence) `(project_id, evidence_id)` | 1 | 0..N | RESTRICT |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, repository_id` | [`repositories`](#repositories) `(project_id, repository_id)` | 1 | 0..N | RESTRICT |
| `project_id, finalizer_result_id` | [`operation_results`](#operation_results) `(project_id, result_id)` | 1 | 0..N | RESTRICT |
| `project_id, snapshot_id` | [`verification_snapshots`](#verification_snapshots) `(project_id, snapshot_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** [`cancel_revert_bindings`](#cancel_revert_bindings)、[`remote_cancel_handoffs`](#remote_cancel_handoffs)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `remote_cancel_target_bindings_pkey` | 主キー | `binding_id` | 全行 |
| `remote_cancel_target_bindings_project_id_binding_id_key` | 一意 | `project_id, binding_id` | 全行 |
| `remote_cancel_target_bindings_project_id_operation_id_key` | 一意 | `project_id, operation_id` | 全行 |
| `remote_cancel_target_bindings_project_id_task_id_snapshot_i_key` | 一意 | `project_id, task_id, snapshot_id, repository_id` | 全行 |
| `remote_cancel_target_bindings_assigned_runner_id_repository_idx` | 通常 | `assigned_runner_id, repository_runner_binding_id` | 全行 |
| `remote_cancel_target_bindings_project_id_remote_evidence_id_idx` | 通常 | `project_id, remote_evidence_id` | 全行 |
| `remote_cancel_target_bindings_project_id_task_id_snapshot_i_idx` | 通常 | `project_id, task_id, snapshot_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー7本、チェック4件、トリガー1件）</summary>

```sql
CONSTRAINT "remote_cancel_target_bindings_project_evidence_fkey" FOREIGN KEY (project_id, remote_evidence_id) REFERENCES evidence(project_id, evidence_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_target_bindings_project_execution_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_target_bindings_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_target_bindings_project_repository_fkey" FOREIGN KEY (project_id, repository_id) REFERENCES repositories(project_id, repository_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_target_bindings_project_result_fkey" FOREIGN KEY (project_id, finalizer_result_id) REFERENCES operation_results(project_id, result_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_target_bindings_project_snapshot_fkey" FOREIGN KEY (project_id, snapshot_id) REFERENCES verification_snapshots(project_id, snapshot_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_target_bindings_project_task_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "remote_cancel_target_bindings_identity_check" CHECK (length(btrim(binding_id)) > 0 AND length(btrim(project_id)) > 0 AND length(btrim(task_id)) > 0 AND length(btrim(execution_id)) > 0 AND length(btrim(snapshot_id)) > 0 AND length(btrim(repository_id)) > 0 AND length(btrim(operation_id)) > 0 AND length(btrim(finalizer_result_id)) > 0 AND length(btrim(remote_evidence_id)) > 0 AND length(btrim(base_branch)) > 0 AND length(btrim(base_commit_sha)) > 0 AND length(btrim(content_identifier)) > 0)

CONSTRAINT "remote_cancel_target_bindings_no_control_characters_check" CHECK (binding_id !~ '[[:space:][:cntrl:]\\/]'::text AND project_id !~ '[[:space:][:cntrl:]\\/]'::text AND task_id !~ '[[:space:][:cntrl:]\\/]'::text AND execution_id !~ '[[:space:][:cntrl:]\\/]'::text AND snapshot_id !~ '[[:space:][:cntrl:]\\/]'::text AND repository_id !~ '[[:space:][:cntrl:]\\/]'::text AND operation_id !~ '[[:space:][:cntrl:]\\/]'::text AND finalizer_result_id !~ '[[:space:][:cntrl:]\\/]'::text AND remote_evidence_id !~ '[[:space:][:cntrl:]\\/]'::text AND base_branch !~ '[[:space:][:cntrl:]]'::text AND base_commit_sha !~ '[[:space:][:cntrl:]\\/]'::text AND content_identifier !~ '[[:space:][:cntrl:]\\/]'::text AND (remote_branch_name IS NULL OR remote_branch_name !~ '[[:space:][:cntrl:]]'::text) AND (integrated_commit_sha IS NULL OR integrated_commit_sha !~ '[[:space:][:cntrl:]\\/]'::text) AND (remote_commit_sha IS NULL OR remote_commit_sha !~ '[[:space:][:cntrl:]\\/]'::text))

CONSTRAINT "remote_cancel_target_bindings_safe_target_values_check" CHECK (length(base_branch) >= 1 AND length(base_branch) <= 512 AND base_branch ~ '^[A-Za-z0-9][A-Za-z0-9._/-]*$'::text AND base_branch !~ '[.][.]'::text AND base_branch !~ '//'::text AND base_branch !~ '/$'::text AND base_branch !~ '[.]$'::text AND base_branch !~ '[.]lock$'::text AND (remote_branch_name IS NULL OR length(remote_branch_name) >= 1 AND length(remote_branch_name) <= 512 AND remote_branch_name ~ '^[A-Za-z0-9][A-Za-z0-9._/-]*$'::text AND remote_branch_name !~ '[.][.]'::text AND remote_branch_name !~ '//'::text AND remote_branch_name !~ '/$'::text AND remote_branch_name !~ '[.]$'::text AND remote_branch_name !~ '[.]lock$'::text) AND binding_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND project_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND task_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND execution_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND snapshot_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND repository_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND operation_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND finalizer_result_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND remote_evidence_id !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND base_branch !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND base_commit_sha !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND content_identifier !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text AND (remote_branch_name IS NULL OR remote_branch_name !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text) AND (integrated_commit_sha IS NULL OR integrated_commit_sha !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text) AND (remote_commit_sha IS NULL OR remote_commit_sha !~* '(-----BEGIN|gh[pousr]_|github_pat_|AKIA[0-9A-Z]{16}|(^|[^A-Za-z0-9_-])sk-[A-Za-z0-9_-]{16,}|(^|[[:space:]])(password|passwd|secret|token|api[_-]?key)[[:space:]]*[:=])'::text))

CONSTRAINT "remote_cancel_target_bindings_target_check" CHECK ((target_kind = ANY (ARRAY['UNINTEGRATED'::text, 'INTEGRATED'::text])) AND binding_version = 1 AND version = 0 AND (pull_request_number IS NULL OR pull_request_number > 0) AND (target_kind = 'UNINTEGRATED'::text AND pull_request_number IS NOT NULL AND remote_branch_name IS NOT NULL AND integrated_commit_sha IS NULL OR target_kind = 'INTEGRATED'::text AND integrated_commit_sha IS NOT NULL AND remote_branch_name IS NULL))

CREATE TRIGGER remote_cancel_target_bindings_immutable_update_guard BEFORE UPDATE ON remote_cancel_target_bindings FOR EACH ROW EXECUTE FUNCTION awop_remote_cancel_target_bindings_update_guard()
```

</details>

[索引へ](#テーブル索引) ｜ [作成 38](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000038_awop_07_12_r2_remote_target_binding/migration.sql) ｜ [変更 42](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000042_awop_07_12_r6_runner_transport/migration.sql)

### repositories

**リポジトリ** ｜ リポジトリとRunner ｜ [物理ER図 リポジトリごとの実行許可](./README.md#物理er図-リポジトリごとの実行許可)

プロジェクトが使うリポジトリを正規化した識別子で管理する。

主キー `repository_id` ｜ 12列 ｜ 外部キー2本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `repository_id` | PK | `TEXT` | 不可 | — | 対象リポジトリのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `normalized_identifier` | — | `TEXT` | 不可 | — | 正規化したリポジトリ識別子 |
| `base_branch` | — | `TEXT` | 不可 | — | 基準ブランチ |
| `current_commit_sha` | — | `TEXT` | 可 | — | 現在のコミット |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `created_by_user_id` | FK | `TEXT` | 不可 | — | 作成した利用者 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `disabled_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 無効にした時刻 |
| `initial_analysis_requested` | — | `BOOLEAN` | 不可 | `true` | 初回解析の依頼状況 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `created_by_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |

**参照元** [`analysis_bindings`](#analysis_bindings)、[`baseline_drafts`](#baseline_drafts)、[`cancel_revert_bindings`](#cancel_revert_bindings)、[`change_reservations`](#change_reservations)、[`checkpoint_metadata`](#checkpoint_metadata)、[`contract_repositories`](#contract_repositories)、[`map_nodes`](#map_nodes)、[`map_versions`](#map_versions)、[`remote_cancel_target_bindings`](#remote_cancel_target_bindings)、[`repository_runner_bindings`](#repository_runner_bindings)、[`runner_finalizer_commands`](#runner_finalizer_commands)、[`task_repositories`](#task_repositories)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `repositories_pkey` | 主キー | `repository_id` | 全行 |
| `repositories_active_normalized_identifier_key` | 条件付き一意 | `normalized_identifier` | `status = 'ACTIVE'::text` |
| `repositories_project_id_repository_id_key` | 一意 | `project_id, repository_id` | 全行 |
| `repositories_initial_analysis_requested_status_repository_i_idx` | 通常 | `initial_analysis_requested, status, repository_id` | 全行 |
| `repositories_project_id_status_updated_at_idx` | 通常 | `project_id, status, updated_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック5件、トリガー0件）</summary>

```sql
CONSTRAINT "repositories_created_by_user_id_fkey" FOREIGN KEY (created_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "repositories_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "repositories_base_branch_nonempty" CHECK (length(btrim(base_branch)) > 0)

CONSTRAINT "repositories_current_commit_sha_nonempty" CHECK (current_commit_sha IS NULL OR length(btrim(current_commit_sha)) > 0)

CONSTRAINT "repositories_identifier_nonempty" CHECK (length(btrim(normalized_identifier)) > 0)

CONSTRAINT "repositories_status_check" CHECK (status = ANY (ARRAY['ACTIVE'::text, 'DISABLED'::text]))

CONSTRAINT "repositories_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 20261008020000](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/20261008020000_automatic_initial_analysis/migration.sql)

### repository_runner_bindings

**リポジトリの実行許可** ｜ リポジトリとRunner ｜ [物理ER図 リポジトリごとの実行許可](./README.md#物理er図-リポジトリごとの実行許可)

特定のRunnerが対象リポジトリで作業するための対応付けを保持する。

主キー `repository_runner_binding_id` ｜ 16列 ｜ 外部キー4本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `repository_runner_binding_id` | PK | `TEXT` | 不可 | — | Runnerとリポジトリの対応ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `repository_id` | FK | `TEXT` | 不可 | — | 対象リポジトリのID |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `authorized_by_user_id` | FK | `TEXT` | 不可 | — | 許可した利用者 |
| `authorized_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 許可を与えた時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `request_preparation_credential_id` | — | `TEXT` | 可 | — | 準備確認に用いた認証情報のID |
| `request_preparation_session_id` | — | `TEXT` | 可 | — | 準備確認に用いた接続のID |
| `request_preparation_runner_version` | — | `INTEGER` | 可 | — | 準備確認時のRunnerの版 |
| `request_preparation_project_binding_version` | — | `INTEGER` | 可 | — | 準備確認時のプロジェクト接続の版 |
| `request_preparation_grant_version` | — | `INTEGER` | 可 | — | 準備確認時の許可の版 |
| `request_preparation_checked_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 依頼の準備状況を確認した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `authorized_by_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, repository_id` | [`repositories`](#repositories) `(project_id, repository_id)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |

**参照元** [`analysis_bindings`](#analysis_bindings)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `repository_runner_bindings_pkey` | 主キー | `repository_runner_binding_id` | 全行 |
| `repository_runner_bindings_project_id_repository_id_runner__key` | 一意 | `project_id, repository_id, runner_id` | 全行 |
| `repository_runner_bindings_project_id_repository_runner_bin_key` | 一意 | `project_id, repository_runner_binding_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー4本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "repository_runner_bindings_authorized_by_user_id_fkey" FOREIGN KEY (authorized_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "repository_runner_bindings_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "repository_runner_bindings_project_id_repository_id_fkey" FOREIGN KEY (project_id, repository_id) REFERENCES repositories(project_id, repository_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "repository_runner_bindings_runner_id_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "repository_runner_bindings_status_check" CHECK (status = ANY (ARRAY['ALLOWED'::text, 'REVOKED'::text]))

CONSTRAINT "repository_runner_bindings_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 20261206010000](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/20261206010000_runner_request_preparation/migration.sql)

### request_conversation_commands

**相談の処理指示** ｜ 依頼と契約 ｜ [物理ER図 相談の指示と処理結果](./README.md#物理er図-相談の指示と処理結果)

依頼の相談でRunnerに依頼した処理を識別し、送信先と処理状況を記録する。

主キー `command_id` ｜ 16列 ｜ 外部キー6本 ｜ 索引6本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `command_id` | PK | `TEXT` | 不可 | — | 処理指示のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `request_id` | FK | `TEXT` | 不可 | — | 依頼のID |
| `requester_user_id` | FK | `TEXT` | 不可 | — | 依頼者のID |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `runner_session_id` | FK | `TEXT` | 不可 | — | Runnerの接続ID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `operation_id` | — | `TEXT` | 不可 | — | 再送をまたいで使う操作ID |
| `idempotency_key` | — | `TEXT` | 不可 | — | 再送を同じ操作として識別するキー |
| `command` | — | `JSONB` | 不可 | — | Runnerへの指示内容 |
| `command_digest` | — | `TEXT` | 不可 | — | 指示内容の照合値 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `claimed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 処理を引き受けた時刻 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, request_id` | [`requests`](#requests) `(project_id, request_id)` | 1 | 0..N | RESTRICT |
| `requester_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |
| `runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_session_id)` | 1 | 0..N | RESTRICT |

**参照元** [`request_conversation_results`](#request_conversation_results)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `request_conversation_commands_pkey` | 主キー | `command_id` | 全行 |
| `request_conversation_commands_project_id_command_id_key` | 一意 | `project_id, command_id` | 全行 |
| `request_conversation_commands_project_id_idempotency_key_key` | 一意 | `project_id, idempotency_key` | 全行 |
| `request_conversation_commands_project_id_operation_id_key` | 一意 | `project_id, operation_id` | 全行 |
| `request_conversation_commands_project_id_request_id_created_idx` | 通常 | `project_id, request_id, created_at` | 全行 |
| `request_conversation_commands_runner_id_runner_session_id_r_idx` | 通常 | `runner_id, runner_session_id, restore_generation, status, created_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー6本、チェック4件、トリガー0件）</summary>

```sql
CONSTRAINT "request_conversation_commands_project_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "request_conversation_commands_request_fkey" FOREIGN KEY (project_id, request_id) REFERENCES requests(project_id, request_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "request_conversation_commands_requester_fkey" FOREIGN KEY (requester_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "request_conversation_commands_restore_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "request_conversation_commands_runner_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "request_conversation_commands_session_fkey" FOREIGN KEY (runner_session_id) REFERENCES runner_sessions(runner_session_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "request_conversation_commands_command_json_check" CHECK (jsonb_typeof(command) = 'object'::text)

CONSTRAINT "request_conversation_commands_digest_check" CHECK (command_digest ~ '^[0-9a-f]{64}$'::text)

CONSTRAINT "request_conversation_commands_generation_check" CHECK (restore_generation >= 0)

CONSTRAINT "request_conversation_commands_status_check" CHECK (status = ANY (ARRAY['PENDING'::text, 'CLAIMED'::text]))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 56](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000056_awop_09_21_c14_request_conversation_store/migration.sql)

### request_conversation_results

**相談の処理結果** ｜ 依頼と契約 ｜ [物理ER図 相談の指示と処理結果](./README.md#物理er図-相談の指示と処理結果)

処理指示に対応するRunnerの応答を識別する。

主キー `result_id` ｜ 18列 ｜ 外部キー5本 ｜ 索引6本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `result_id` | PK | `TEXT` | 不可 | — | 処理結果のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `command_id` | FK | `TEXT` | 不可 | — | 処理指示のID |
| `operation_id` | — | `TEXT` | 不可 | — | 再送をまたいで使う操作ID |
| `idempotency_key` | — | `TEXT` | 不可 | — | 再送を同じ操作として識別するキー |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `runner_session_id` | FK | `TEXT` | 不可 | — | Runnerの接続ID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `result` | — | `JSONB` | 不可 | — | 処理結果の内容 |
| `result_digest` | — | `TEXT` | 不可 | — | 処理結果の照合値 |
| `processing_status` | — | `TEXT` | 不可 | — | 結果の処理状態 |
| `processing_token` | — | `TEXT` | 可 | — | 処理の引き受けを識別する値 |
| `processing_expires_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 結果処理の占有期限 |
| `applied_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 反映した時刻 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `application_notice` | — | `TEXT` | 可 | — | 結果を反映した際の通知内容 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, command_id` | [`request_conversation_commands`](#request_conversation_commands) `(project_id, command_id)` | 1 | 0..1 | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |
| `runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_session_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `request_conversation_results_pkey` | 主キー | `result_id` | 全行 |
| `request_conversation_results_project_id_command_id_key` | 一意 | `project_id, command_id` | 全行 |
| `request_conversation_results_project_id_idempotency_key_key` | 一意 | `project_id, idempotency_key` | 全行 |
| `request_conversation_results_project_id_result_id_key` | 一意 | `project_id, result_id` | 全行 |
| `request_conversation_results_project_id_processing_status_p_idx` | 通常 | `project_id, processing_status, processing_expires_at` | 全行 |
| `request_conversation_results_runner_id_runner_session_id_re_idx` | 通常 | `runner_id, runner_session_id, restore_generation` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー5本、チェック6件、トリガー0件）</summary>

```sql
CONSTRAINT "request_conversation_results_command_fkey" FOREIGN KEY (project_id, command_id) REFERENCES request_conversation_commands(project_id, command_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "request_conversation_results_project_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "request_conversation_results_restore_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "request_conversation_results_runner_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "request_conversation_results_session_fkey" FOREIGN KEY (runner_session_id) REFERENCES runner_sessions(runner_session_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "request_conversation_results_application_notice_check" CHECK (application_notice IS NULL OR (application_notice = ANY (ARRAY['UNANSWERED_QUESTIONS'::text, 'SPECIFICATION_INVALID'::text])))

CONSTRAINT "request_conversation_results_digest_check" CHECK (result_digest ~ '^[0-9a-f]{64}$'::text)

CONSTRAINT "request_conversation_results_generation_check" CHECK (restore_generation >= 0)

CONSTRAINT "request_conversation_results_processing_fields_check" CHECK (processing_status = 'PROCESSING'::text AND processing_token IS NOT NULL AND processing_expires_at IS NOT NULL AND applied_at IS NULL OR processing_status = 'APPLIED'::text AND processing_token IS NULL AND processing_expires_at IS NULL AND applied_at IS NOT NULL OR processing_status = 'FAILED'::text AND processing_token IS NULL AND processing_expires_at IS NULL AND applied_at IS NULL)

CONSTRAINT "request_conversation_results_processing_status_check" CHECK (processing_status = ANY (ARRAY['PROCESSING'::text, 'APPLIED'::text, 'FAILED'::text]))

CONSTRAINT "request_conversation_results_result_json_check" CHECK (jsonb_typeof(result) = 'object'::text)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 56](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000056_awop_09_21_c14_request_conversation_store/migration.sql) ｜ [変更 20261005150000](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/20261005150000_conversation_application_notice/migration.sql)

### requests

**依頼** ｜ 依頼と契約 ｜ [物理ER図 依頼と契約の承認](./README.md#物理er図-依頼と契約の承認)

依頼者、進行状況、変更時の版を持つ相談の起点。

主キー `request_id` ｜ 8列 ｜ 外部キー2本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `request_id` | PK | `TEXT` | 不可 | — | 依頼のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `requester_user_id` | FK | `TEXT` | 不可 | — | 依頼者のID |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `withdrawn_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 依頼を取り下げた時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `requester_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |

**参照元** [`clarifying_questions`](#clarifying_questions)、[`contract_drafts`](#contract_drafts)、[`contract_roots`](#contract_roots)、[`conversation_messages`](#conversation_messages)、[`request_conversation_commands`](#request_conversation_commands)、[`specification_intent_reviews`](#specification_intent_reviews)、[`task_plans`](#task_plans)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `requests_pkey` | 主キー | `request_id` | 全行 |
| `requests_project_id_request_id_key` | 一意 | `project_id, request_id` | 全行 |
| `requests_project_id_requester_user_id_created_at_idx` | 通常 | `project_id, requester_user_id, created_at` | 全行 |
| `requests_project_id_status_created_at_idx` | 通常 | `project_id, status, created_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "requests_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "requests_requester_user_id_fkey" FOREIGN KEY (requester_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "requests_status_check" CHECK (status = ANY (ARRAY['REQUEST_INTAKE'::text, 'CLARIFYING'::text, 'CONTRACT_DRAFT'::text, 'AWAITING_REQUESTER_APPROVAL'::text, 'APPROVED'::text]))

CONSTRAINT "requests_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### restore_generations

**復元世代** ｜ バックアップと復元 ｜ [物理ER図 バックアップと復元世代](./README.md#物理er図-バックアップと復元世代)

復元前の接続・指示・結果を現在の処理から区別する世代を管理する。

主キー `generation` ｜ 5列 ｜ 外部キー1本 ｜ 索引2本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `generation` | PK | `BIGINT` | 不可 | — | 復元世代の番号 |
| `is_current` | — | `BOOLEAN` | 不可 | `false` | 現在の世代を示す値 |
| `activated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | この世代を有効にした時刻 |
| `activated_by_user_id` | FK | `TEXT` | 可 | — | 世代を有効にした利用者 |
| `reason_code` | — | `TEXT` | 不可 | — | 理由の区分 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `activated_by_user_id` | [`users`](#users) `(user_id)` | 0..1 | 0..N | RESTRICT |

**参照元** [`application_sessions`](#application_sessions)、[`artifact_cleanup_recovery`](#artifact_cleanup_recovery)、[`artifact_metadata`](#artifact_metadata)、[`audit_events`](#audit_events)、[`backup_generations`](#backup_generations)、[`checkpoint_metadata`](#checkpoint_metadata)、[`claims`](#claims)、[`command_outbox`](#command_outbox)、[`confirmation_codes`](#confirmation_codes)、[`conflict_decisions`](#conflict_decisions)、[`evidence`](#evidence)、[`execution_events`](#execution_events)、[`executions`](#executions)、[`leases`](#leases)、[`map_versions`](#map_versions)、[`oauth_states`](#oauth_states)、[`operation_results`](#operation_results)、[`pairing_codes`](#pairing_codes)、[`request_conversation_commands`](#request_conversation_commands)、[`request_conversation_results`](#request_conversation_results)、[`runner_cli_availability`](#runner_cli_availability)、[`runner_finalizer_commands`](#runner_finalizer_commands)、[`runner_sessions`](#runner_sessions)、[`specification_intent_reviews`](#specification_intent_reviews)、[`task_decision_answers`](#task_decision_answers)、[`task_queue_entries`](#task_queue_entries)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `restore_generations_pkey` | 主キー | `generation` | 全行 |
| `restore_generations_current_key` | 条件付き一意 | `is_current` | `is_current = true` |

<details>
<summary>制約名とSQL定義（外部キー1本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "restore_generations_activated_by_user_id_fkey" FOREIGN KEY (activated_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "restore_generations_generation_nonnegative" CHECK (generation >= 0)

CONSTRAINT "restore_generations_reason_code_nonempty" CHECK (length(btrim(reason_code)) > 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### runner_bindings

**プロジェクトへの接続** ｜ リポジトリとRunner ｜ [物理ER図 プロジェクトとRunnerの対応](./README.md#物理er図-プロジェクトとrunnerの対応)

Runnerとプロジェクトの対応、接続状態、設定を変更した利用者を記録する。

主キー `runner_binding_id` ｜ 8列 ｜ 外部キー3本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `runner_binding_id` | PK | `TEXT` | 不可 | — | プロジェクトとRunnerの接続ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `changed_by_user_id` | FK | `TEXT` | 可 | — | 設定を変更した利用者 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `changed_by_user_id` | [`users`](#users) `(user_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |

**参照元** [`task_decision_answers`](#task_decision_answers)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `runner_bindings_pkey` | 主キー | `runner_binding_id` | 全行 |
| `runner_bindings_project_id_runner_binding_id_key` | 一意 | `project_id, runner_binding_id` | 全行 |
| `runner_bindings_project_id_runner_id_key` | 一意 | `project_id, runner_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "runner_bindings_changed_by_user_id_fkey" FOREIGN KEY (changed_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_bindings_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_bindings_runner_id_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_bindings_status_check" CHECK (status = ANY (ARRAY['ACTIVE'::text, 'REVOKED'::text]))

CONSTRAINT "runner_bindings_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### runner_cli_availability

**CLIの利用状況** ｜ リポジトリとRunner ｜ [物理ER図 Runnerの接続と利用可能なCLI](./README.md#物理er図-runnerの接続と利用可能なcli)

Runnerから届くCLIの利用可否を接続と復元世代に紐づける。

主キー `runner_id` ｜ 8列 ｜ 外部キー3本 ｜ 索引2本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `runner_id` | PK/FK | `TEXT` | 不可 | — | RunnerのID |
| `runner_session_id` | FK | `TEXT` | 不可 | — | Runnerの接続ID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `report` | — | `JSONB` | 不可 | — | 端末から受け取った報告 |
| `report_digest` | — | `TEXT` | 不可 | — | 報告内容の照合値 |
| `received_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 受信した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..1 | CASCADE |
| `runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_session_id)` | 1 | 0..N | CASCADE |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `runner_cli_availability_pkey` | 主キー | `runner_id` | 全行 |
| `runner_cli_availability_runner_session_id_restore_generatio_idx` | 通常 | `runner_session_id, restore_generation` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック4件、トリガー0件）</summary>

```sql
CONSTRAINT "runner_cli_availability_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_cli_availability_runner_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE CASCADE

CONSTRAINT "runner_cli_availability_session_fkey" FOREIGN KEY (runner_session_id) REFERENCES runner_sessions(runner_session_id) ON UPDATE CASCADE ON DELETE CASCADE

CONSTRAINT "runner_cli_availability_generation_check" CHECK (restore_generation >= 0)

CONSTRAINT "runner_cli_availability_report_check" CHECK (jsonb_typeof(report) = 'object'::text)

CONSTRAINT "runner_cli_availability_report_digest_check" CHECK (report_digest ~ '^sha256:[0-9a-f]{64}$'::text)

CONSTRAINT "runner_cli_availability_version_check" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 58](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000058_awop_09_21_c12_d2_cli_availability/migration.sql)

### runner_device_credentials

**端末の認証情報** ｜ リポジトリとRunner ｜ [物理ER図 Runnerの登録と所有者](./README.md#物理er図-runnerの登録と所有者)

Runnerの認証情報の照合、更新、失効に必要な情報を保持する。

主キー `credential_id` ｜ 11列 ｜ 外部キー1本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `credential_id` | PK | `TEXT` | 不可 | — | 認証情報のID |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `control_server_origin` | — | `TEXT` | 不可 | — | 接続先Control Serverのオリジン |
| `digest_version` | — | `INTEGER` | 不可 | — | 照合方式の版 |
| `credential_digest` | — | `TEXT` | 不可 | — | 認証情報の照合値 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `rotation_handle` | — | `TEXT` | 可 | — | 認証情報の更新を識別する値 |
| `issued_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 発行した時刻 |
| `expires_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 有効期限 |
| `revoked_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 失効させた時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `runner_device_credentials_pkey` | 主キー | `credential_id` | 全行 |
| `runner_device_credentials_digest_version_credential_digest_key` | 一意 | `digest_version, credential_digest` | 全行 |
| `runner_device_credentials_runner_id_rotation_handle_idx` | 通常 | `runner_id, rotation_handle` | 全行 |
| `runner_device_credentials_runner_id_status_expires_at_idx` | 通常 | `runner_id, status, expires_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー1本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "runner_device_credentials_runner_id_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_device_credentials_safe_value_check" CHECK (credential_id !~ '[[:space:][:cntrl:]\\/]'::text AND runner_id !~ '[[:space:][:cntrl:]\\/]'::text AND (rotation_handle IS NULL OR rotation_handle !~ '[[:space:][:cntrl:]\\/]'::text))

CONSTRAINT "runner_device_credentials_state_check" CHECK (digest_version > 0 AND credential_digest ~ '^[0-9a-f]{64}$'::text AND (status = ANY (ARRAY['ACTIVE'::text, 'PREPARED'::text, 'REVOKED'::text, 'EXPIRED'::text, 'ABORTED'::text])) AND expires_at > issued_at AND version >= 0 AND (status <> 'PREPARED'::text OR rotation_handle IS NOT NULL) AND (status = ANY (ARRAY['REVOKED'::text, 'EXPIRED'::text, 'ABORTED'::text])) = (revoked_at IS NOT NULL))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 42](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000042_awop_07_12_r6_runner_transport/migration.sql)

### runner_finalizer_commands

**統合処理の指示** ｜ 実行と再開 ｜ [物理ER図 統合操作と利用先の監査](./README.md#物理er図-統合操作と利用先の監査)

統合に必要なRunnerの操作、届いた結果、その後の処理を対応付ける。

主キー `command_id` ｜ 26列 ｜ 外部キー7本 ｜ 索引7本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `command_id` | PK | `TEXT` | 不可 | — | 処理指示のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `repository_id` | FK | `TEXT` | 不可 | — | 対象リポジトリのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 不可 | — | 実行のID |
| `operation_id` | — | `TEXT` | 不可 | — | 再送をまたいで使う操作ID |
| `snapshot_id` | — | `TEXT` | 不可 | — | 検証時点の記録ID |
| `operation` | — | `TEXT` | 不可 | — | 操作の内容 |
| `command_payload` | — | `JSONB` | 不可 | — | 指示として渡すデータ |
| `payload_digest` | — | `TEXT` | 不可 | — | 送受信した内容の照合値 |
| `continuation_payload` | — | `JSONB` | 可 | — | 後続処理へ渡すデータ |
| `continuation_digest` | — | `TEXT` | 可 | — | 後続処理の照合値 |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `runner_id` | FK | `TEXT` | 可 | — | RunnerのID |
| `runner_session_id` | FK | `TEXT` | 可 | — | Runnerの接続ID |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `claim_expires_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 処理の占有期限 |
| `claimed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 処理を引き受けた時刻 |
| `result_id` | — | `TEXT` | 可 | — | 処理結果のID |
| `result_payload` | — | `JSONB` | 可 | — | 結果として返されたデータ |
| `result_digest` | — | `TEXT` | 可 | — | 処理結果の照合値 |
| `delivered_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 相手に届けた時刻 |
| `continuation_handled_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 後続処理を扱った時刻 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, repository_id` | [`repositories`](#repositories) `(project_id, repository_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 0..1 | 0..N | RESTRICT |
| `runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_session_id)` | 0..1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `runner_finalizer_commands_pkey` | 主キー | `command_id` | 全行 |
| `runner_finalizer_commands_project_id_command_id_key` | 一意 | `project_id, command_id` | 全行 |
| `runner_finalizer_commands_project_id_operation_id_key` | 一意 | `project_id, operation_id` | 全行 |
| `runner_finalizer_commands_runner_id_status_claim_expires_at_idx` | 通常 | `runner_id, status, claim_expires_at` | 全行 |
| `runner_finalizer_commands_runner_session_id_status_idx` | 通常 | `runner_session_id, status` | 全行 |
| `runner_finalizer_commands_status_continuation_handled_at_co_idx` | 通常 | `status, continuation_handled_at, continuation_digest` | 全行 |
| `runner_finalizer_commands_status_restore_generation_created_idx` | 通常 | `status, restore_generation, created_at, command_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー7本、チェック1件、トリガー0件）</summary>

```sql
CONSTRAINT "runner_finalizer_commands_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_finalizer_commands_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_finalizer_commands_project_id_repository_id_fkey" FOREIGN KEY (project_id, repository_id) REFERENCES repositories(project_id, repository_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_finalizer_commands_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_finalizer_commands_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_finalizer_commands_runner_id_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_finalizer_commands_runner_session_id_fkey" FOREIGN KEY (runner_session_id) REFERENCES runner_sessions(runner_session_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_finalizer_commands_state_check" CHECK (length(btrim(command_id)) > 0 AND length(btrim(project_id)) > 0 AND length(btrim(repository_id)) > 0 AND length(btrim(task_id)) > 0 AND length(btrim(execution_id)) > 0 AND length(btrim(operation_id)) > 0 AND length(btrim(snapshot_id)) > 0 AND (operation = ANY (ARRAY['COMMIT'::text, 'PUSH'::text, 'DRAFT_PR'::text])) AND (status = ANY (ARRAY['PENDING'::text, 'CLAIMED'::text, 'DELIVERED'::text, 'SAFE_STOPPED'::text])) AND restore_generation >= 0 AND version >= 0 AND command_id !~ '[[:space:][:cntrl:]\\/]'::text AND project_id !~ '[[:space:][:cntrl:]\\/]'::text AND repository_id !~ '[[:space:][:cntrl:]\\/]'::text AND task_id !~ '[[:space:][:cntrl:]\\/]'::text AND execution_id !~ '[[:space:][:cntrl:]\\/]'::text AND operation_id !~ '[[:space:][:cntrl:]\\/]'::text AND snapshot_id !~ '[[:space:][:cntrl:]\\/]'::text AND payload_digest ~ '^sha256:[0-9a-f]{64}$'::text AND (continuation_payload IS NULL OR continuation_digest ~ '^sha256:[0-9a-f]{64}$'::text) AND (continuation_payload IS NULL OR continuation_digest IS NOT NULL) AND (continuation_digest IS NULL OR continuation_payload IS NOT NULL) AND (continuation_handled_at IS NULL OR status = 'DELIVERED'::text AND continuation_payload IS NOT NULL) AND (runner_id IS NULL OR runner_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (runner_session_id IS NULL OR runner_session_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (result_id IS NULL OR result_id !~ '[[:space:][:cntrl:]\\/]'::text) AND (result_digest IS NULL OR result_digest ~ '^sha256:[0-9a-f]{64}$'::text) AND (status = 'PENDING'::text AND claimed_at IS NULL AND claim_expires_at IS NULL AND runner_id IS NULL AND runner_session_id IS NULL AND result_id IS NULL AND result_payload IS NULL AND result_digest IS NULL AND delivered_at IS NULL OR status = 'CLAIMED'::text AND claimed_at IS NOT NULL AND claim_expires_at IS NOT NULL AND claim_expires_at > claimed_at AND runner_id IS NOT NULL AND runner_session_id IS NOT NULL AND result_id IS NULL AND result_payload IS NULL AND result_digest IS NULL AND delivered_at IS NULL OR (status = ANY (ARRAY['DELIVERED'::text, 'SAFE_STOPPED'::text])) AND claimed_at IS NOT NULL AND claim_expires_at IS NOT NULL AND runner_id IS NOT NULL AND runner_session_id IS NOT NULL AND result_id IS NOT NULL AND result_payload IS NOT NULL AND result_digest IS NOT NULL AND delivered_at IS NOT NULL))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 49](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000049_awop_09_19_c11_finalizer_command_queue/migration.sql)

### runner_provider_account_permissions

**所有者の利用許可** ｜ リポジトリとRunner ｜ [物理ER図 自動操作の設定と利用許可](./README.md#物理er図-自動操作の設定と利用許可)

Runner所有者が対象プロジェクトで利用を許可したアカウントを記録する。

主キー `runner_provider_account_permission_id` ｜ 10列 ｜ 外部キー2本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `runner_provider_account_permission_id` | PK | `TEXT` | 不可 | — | 所有者のアカウント利用許可ID |
| `owner_user_id` | FK | `TEXT` | 不可 | — | 所有者のID |
| `provider_id` | — | `TEXT` | 不可 | — | 利用先サービスのID |
| `account_id` | — | `TEXT` | 不可 | — | 利用先アカウントの識別子 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `authorized_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 許可を与えた時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `owner_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | CASCADE |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | CASCADE |

**参照元** [`execution_policy_snapshots`](#execution_policy_snapshots)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `runner_provider_account_permissions_pkey` | 主キー | `runner_provider_account_permission_id` | 全行 |
| `runner_provider_account_permissions_project_id_owner_user_i_key` | 一意 | `project_id, owner_user_id, provider_id, account_id` | 全行 |
| `runner_provider_account_permissions_project_id_runner_provi_key` | 一意 | `project_id, runner_provider_account_permission_id` | 全行 |
| `runner_provider_account_permissions_project_id_owner_user_i_idx` | 通常 | `project_id, owner_user_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "runner_provider_account_permissions_owner_user_id_fkey" FOREIGN KEY (owner_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE CASCADE

CONSTRAINT "runner_provider_account_permissions_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE CASCADE

CONSTRAINT "runner_provider_account_permissions_status_check" CHECK (status = ANY (ARRAY['ALLOWED'::text, 'REVOKED'::text]))

CONSTRAINT "runner_provider_account_permissions_version_check" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 23](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000023_awop_09_06_provider_permissions/migration.sql) ｜ [変更 25](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000025_awop_09_06_project_scoped_owner_permission_audit/migration.sql)

### runner_sessions

**Runnerの接続** ｜ リポジトリとRunner ｜ [物理ER図 Runnerの接続と利用可能なCLI](./README.md#物理er図-runnerの接続と利用可能なcli)

端末が接続したときのセッションと復元世代を識別する。

主キー `runner_session_id` ｜ 8列 ｜ 外部キー2本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `runner_session_id` | PK | `TEXT` | 不可 | — | Runnerの接続ID |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `connected_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | Runnerが接続した時刻 |
| `last_heartbeat_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に生存通知を受けた時刻 |
| `closed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 終了した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |

**参照元** [`checkpoint_metadata`](#checkpoint_metadata)、[`command_outbox`](#command_outbox)、[`executions`](#executions)、[`leases`](#leases)、[`operation_results`](#operation_results)、[`request_conversation_commands`](#request_conversation_commands)、[`request_conversation_results`](#request_conversation_results)、[`runner_cli_availability`](#runner_cli_availability)、[`runner_finalizer_commands`](#runner_finalizer_commands)、[`specification_intent_reviews`](#specification_intent_reviews)、[`task_decision_answers`](#task_decision_answers)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `runner_sessions_pkey` | 主キー | `runner_session_id` | 全行 |
| `runner_sessions_active_key` | 条件付き一意 | `runner_id` | `status = ANY (ARRAY['CONNECTED'::text, 'OFFLINE'::text])` |
| `runner_sessions_runner_id_runner_session_id_key` | 一意制約 | `runner_id, runner_session_id` | 全行 |
| `runner_sessions_restore_generation_status_idx` | 通常 | `restore_generation, status` | 全行 |
| `runner_sessions_runner_id_status_idx` | 通常 | `runner_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック3件、トリガー0件）</summary>

```sql
CONSTRAINT "runner_sessions_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_sessions_runner_id_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runner_sessions_closed_at_check" CHECK ((status = ANY (ARRAY['CONNECTED'::text, 'OFFLINE'::text])) AND closed_at IS NULL OR (status = ANY (ARRAY['CLOSED'::text, 'INVALIDATED'::text])) AND closed_at IS NOT NULL)

CONSTRAINT "runner_sessions_status_check" CHECK (status = ANY (ARRAY['CONNECTED'::text, 'OFFLINE'::text, 'CLOSED'::text, 'INVALIDATED'::text]))

CONSTRAINT "runner_sessions_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 20](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000020_awop_06_02_claim_reservation_transaction/migration.sql)

### runners

**Runner** ｜ リポジトリとRunner ｜ [物理ER図 Runnerの登録と所有者](./README.md#物理er図-runnerの登録と所有者)

登録した端末の所有者と利用状態を記録する。

主キー `runner_id` ｜ 10列 ｜ 外部キー1本 ｜ 索引2本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `runner_id` | PK | `TEXT` | 不可 | — | RunnerのID |
| `owner_user_id` | FK | `TEXT` | 不可 | — | 所有者のID |
| `display_name` | — | `TEXT` | 不可 | — | 画面での表示名 |
| `platform` | — | `TEXT` | 不可 | — | Runnerの動作環境 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `receipt_intent` | — | `TEXT` | 不可 | `'UNCONFIGURED'::text` | チケット受領の意思設定 |
| `setup_completed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 初期設定を完了した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `owner_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |

**参照元** [`analysis_bindings`](#analysis_bindings)、[`checkpoint_metadata`](#checkpoint_metadata)、[`claims`](#claims)、[`executions`](#executions)、[`leases`](#leases)、[`map_versions`](#map_versions)、[`pairing_codes`](#pairing_codes)、[`repository_runner_bindings`](#repository_runner_bindings)、[`request_conversation_commands`](#request_conversation_commands)、[`request_conversation_results`](#request_conversation_results)、[`runner_bindings`](#runner_bindings)、[`runner_cli_availability`](#runner_cli_availability)、[`runner_device_credentials`](#runner_device_credentials)、[`runner_finalizer_commands`](#runner_finalizer_commands)、[`runner_sessions`](#runner_sessions)、[`specification_intent_reviews`](#specification_intent_reviews)、[`task_decision_answers`](#task_decision_answers)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `runners_pkey` | 主キー | `runner_id` | 全行 |
| `runners_owner_user_id_status_idx` | 通常 | `owner_user_id, status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー1本、チェック5件、トリガー0件）</summary>

```sql
CONSTRAINT "runners_owner_user_id_fkey" FOREIGN KEY (owner_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "runners_display_name_nonempty" CHECK (length(btrim(display_name)) > 0)

CONSTRAINT "runners_platform_check" CHECK (platform = 'MACOS'::text)

CONSTRAINT "runners_receipt_intent_check" CHECK (receipt_intent = ANY (ARRAY['UNCONFIGURED'::text, 'ENABLED'::text, 'MANUALLY_PAUSED'::text]))

CONSTRAINT "runners_status_check" CHECK (status = ANY (ARRAY['PAUSED'::text, 'AVAILABLE'::text, 'OFFLINE'::text, 'REVOKED'::text]))

CONSTRAINT "runners_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 61](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000061_awop_05_10_r35_receipt_intent/migration.sql)

### specification_intent_reviews

**仕様意図の確認** ｜ 依頼と契約 ｜ [物理ER図 契約版の対象と仕様の確認](./README.md#物理er図-契約版の対象と仕様の確認)

依頼・契約版・構成マップをもとに確認した内容と判断の根拠を記録する。

主キー `review_id` ｜ 26列 ｜ 外部キー8本 ｜ 索引8本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `review_id` | PK | `TEXT` | 不可 | — | 仕様意図の確認ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `request_id` | FK | `TEXT` | 不可 | — | 依頼のID |
| `operation_id` | — | `TEXT` | 不可 | — | 再送をまたいで使う操作ID |
| `idempotency_key` | — | `TEXT` | 不可 | — | 再送を同じ操作として識別するキー |
| `result_id` | — | `TEXT` | 不可 | — | 処理結果のID |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `runner_session_id` | FK | `TEXT` | 不可 | — | Runnerの接続ID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `requester_user_id` | FK | `TEXT` | 不可 | — | 依頼者のID |
| `request_version` | — | `INTEGER` | 不可 | — | 依頼の版 |
| `contract_version_id` | FK | `TEXT` | 可 | — | 契約版のID |
| `contract_version_number` | — | `INTEGER` | 可 | — | 対象となる契約の版番号 |
| `map_version_id` | FK | `TEXT` | 可 | — | 構成マップ版のID |
| `decision` | — | `TEXT` | 不可 | — | 判断の内容 |
| `action` | — | `TEXT` | 不可 | — | 実行した操作 |
| `question_id` | — | `TEXT` | 可 | — | 質問のID |
| `result` | — | `JSONB` | 不可 | — | 処理結果の内容 |
| `evidence` | — | `JSONB` | 不可 | — | 判断に用いた根拠 |
| `proposal` | — | `JSONB` | 不可 | — | 確認時に提示した提案 |
| `basis` | — | `JSONB` | 不可 | — | 判断の根拠 |
| `content_digest` | — | `TEXT` | 不可 | — | 内容の同一性を調べる照合値 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, contract_version_id` | [`contract_versions`](#contract_versions) `(project_id, contract_version_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, map_version_id` | [`map_versions`](#map_versions) `(project_id, map_version_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, request_id` | [`requests`](#requests) `(project_id, request_id)` | 1 | 0..N | RESTRICT |
| `requester_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |
| `runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_session_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `specification_intent_reviews_pkey` | 主キー | `review_id` | 全行 |
| `specification_intent_reviews_project_id_idempotency_key_key` | 一意 | `project_id, idempotency_key` | 全行 |
| `specification_intent_reviews_project_id_operation_id_key` | 一意 | `project_id, operation_id` | 全行 |
| `specification_intent_reviews_project_id_result_id_key` | 一意 | `project_id, result_id` | 全行 |
| `specification_intent_reviews_project_id_review_id_key` | 一意 | `project_id, review_id` | 全行 |
| `specification_intent_reviews_project_id_contract_version_id_idx` | 通常 | `project_id, contract_version_id, map_version_id` | 全行 |
| `specification_intent_reviews_project_id_decision_created_at_idx` | 通常 | `project_id, decision, created_at` | 全行 |
| `specification_intent_reviews_project_id_request_id_created__idx` | 通常 | `project_id, request_id, created_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー8本、チェック6件、トリガー0件）</summary>

```sql
CONSTRAINT "specification_intent_reviews_contract_fkey" FOREIGN KEY (project_id, contract_version_id) REFERENCES contract_versions(project_id, contract_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "specification_intent_reviews_map_fkey" FOREIGN KEY (project_id, map_version_id) REFERENCES map_versions(project_id, map_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "specification_intent_reviews_project_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "specification_intent_reviews_request_fkey" FOREIGN KEY (project_id, request_id) REFERENCES requests(project_id, request_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "specification_intent_reviews_requester_fkey" FOREIGN KEY (requester_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "specification_intent_reviews_restore_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "specification_intent_reviews_runner_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "specification_intent_reviews_session_fkey" FOREIGN KEY (runner_session_id) REFERENCES runner_sessions(runner_session_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "specification_intent_reviews_contract_version_check" CHECK (contract_version_id IS NULL AND contract_version_number IS NULL OR contract_version_id IS NOT NULL AND contract_version_number IS NOT NULL AND contract_version_number > 0)

CONSTRAINT "specification_intent_reviews_digest_check" CHECK (content_digest ~ '^sha256:[0-9a-f]{64}$'::text)

CONSTRAINT "specification_intent_reviews_generation_check" CHECK (restore_generation >= 0)

CONSTRAINT "specification_intent_reviews_json_check" CHECK (jsonb_typeof(result) = 'object'::text AND jsonb_typeof(evidence) = 'object'::text AND jsonb_typeof(proposal) = 'object'::text AND jsonb_typeof(basis) = 'array'::text)

CONSTRAINT "specification_intent_reviews_request_version_check" CHECK (request_version >= 0)

CONSTRAINT "specification_intent_reviews_status_check" CHECK (status = ANY (ARRAY['SUCCEEDED'::text, 'DUPLICATE'::text]))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 57](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000057_awop_09_21_c13_d1_specification_intent_review/migration.sql)

### task_comments

**コメント** ｜ 計画とチケット ｜ [物理ER図 チケットの対象と追加提案](./README.md#物理er図-チケットの対象と追加提案)

チケットに対して利用者が記載した内容を保持する。

主キー `task_comment_id` ｜ 7列 ｜ 外部キー3本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `task_comment_id` | PK | `TEXT` | 不可 | — | コメントのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `author_user_id` | FK | `TEXT` | 不可 | — | 投稿者のID |
| `sequence` | — | `BIGINT` | 不可 | — | 記録または操作の順序 |
| `body` | — | `TEXT` | 不可 | — | 本文 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `author_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `task_comments_pkey` | 主キー | `task_comment_id` | 全行 |
| `task_comments_project_id_task_comment_id_key` | 一意 | `project_id, task_comment_id` | 全行 |
| `task_comments_project_id_task_id_sequence_key` | 一意 | `project_id, task_id, sequence` | 全行 |
| `task_comments_project_id_task_id_sequence_idx` | 通常 | `project_id, task_id, sequence` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック1件、トリガー0件）</summary>

```sql
CONSTRAINT "task_comments_author_user_id_fkey" FOREIGN KEY (author_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_comments_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_comments_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_comments_value_check" CHECK (length(btrim(task_comment_id)) > 0 AND length(btrim(project_id)) > 0 AND length(btrim(task_id)) > 0 AND length(btrim(author_user_id)) > 0 AND sequence >= 0 AND char_length(btrim(body)) >= 1 AND char_length(btrim(body)) <= 4000 AND task_comment_id !~ '[[:space:][:cntrl:]\\/]'::text AND project_id !~ '[[:space:][:cntrl:]\\/]'::text AND task_id !~ '[[:space:][:cntrl:]\\/]'::text AND author_user_id !~ '[[:space:][:cntrl:]\\/]'::text)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 45](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000045_awop_09_14_task_comment_store/migration.sql)

### task_decision_answers

**操作への回答** ｜ 人の判断と取消し ｜ [物理ER図 プロジェクトとRunnerの対応](./README.md#物理er図-プロジェクトとrunnerの対応)

担当者への判断依頼と、画面やRunnerから届いた回答を対応付ける。

主キー `decision_answer_id` ｜ 22列 ｜ 外部キー8本 ｜ 索引6本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `decision_answer_id` | PK | `TEXT` | 不可 | — | 判断への回答ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 不可 | — | 実行のID |
| `decision_operation_id` | — | `TEXT` | 不可 | — | 判断を求めた操作のID |
| `notification_id` | — | `TEXT` | 不可 | — | 通知のID |
| `user_id` | FK | `TEXT` | 不可 | — | 対象利用者のID |
| `runner_id` | FK | `TEXT` | 不可 | — | RunnerのID |
| `runner_binding_id` | FK | `TEXT` | 不可 | — | プロジェクトとRunnerの接続ID |
| `runner_session_id` | FK | `TEXT` | 不可 | — | Runnerの接続ID |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |
| `client` | — | `TEXT` | 不可 | — | 利用したクライアント |
| `decision_kind` | — | `TEXT` | 不可 | — | 判断の区分 |
| `choices` | — | `JSONB` | 不可 | — | 提示した選択肢 |
| `answer_operation_id` | — | `TEXT` | 可 | — | 回答操作の識別子 |
| `selected_choice` | — | `TEXT` | 可 | — | 回答で選んだ選択肢 |
| `answer_status` | — | `TEXT` | 不可 | `'PENDING'::text` | 回答の処理状態 |
| `answered_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 回答を確定した時刻 |
| `resumed_execution_id` | — | `TEXT` | 可 | — | 回答後に再開した実行 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |
| `project_id, runner_binding_id` | [`runner_bindings`](#runner_bindings) `(project_id, runner_binding_id)` | 1 | 0..N | RESTRICT |
| `runner_id` | [`runners`](#runners) `(runner_id)` | 1 | 0..N | RESTRICT |
| `runner_session_id` | [`runner_sessions`](#runner_sessions) `(runner_session_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `task_decision_answers_pkey` | 主キー | `decision_answer_id` | 全行 |
| `task_decision_answers_project_id_answer_operation_id_key` | 一意 | `project_id, answer_operation_id` | 全行 |
| `task_decision_answers_project_id_decision_operation_id_key` | 一意 | `project_id, decision_operation_id` | 全行 |
| `task_decision_answers_project_id_notification_id_key` | 一意 | `project_id, notification_id` | 全行 |
| `task_decision_answers_project_id_task_id_execution_id_answe_idx` | 通常 | `project_id, task_id, execution_id, answer_status` | 全行 |
| `task_decision_answers_runner_session_id_restore_generation__idx` | 通常 | `runner_session_id, restore_generation, answer_status` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー8本、チェック5件、トリガー0件）</summary>

```sql
CONSTRAINT "task_decision_answers_execution_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_decision_answers_project_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_decision_answers_restore_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_decision_answers_runner_binding_fkey" FOREIGN KEY (project_id, runner_binding_id) REFERENCES runner_bindings(project_id, runner_binding_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_decision_answers_runner_fkey" FOREIGN KEY (runner_id) REFERENCES runners(runner_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_decision_answers_session_fkey" FOREIGN KEY (runner_session_id) REFERENCES runner_sessions(runner_session_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_decision_answers_task_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_decision_answers_user_fkey" FOREIGN KEY (user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_decision_answers_answer_fields_check" CHECK (answer_status = 'PENDING'::text AND answer_operation_id IS NULL AND selected_choice IS NULL AND answered_at IS NULL OR answer_status = 'ANSWERED'::text AND answer_operation_id IS NOT NULL AND selected_choice IS NOT NULL AND answered_at IS NOT NULL)

CONSTRAINT "task_decision_answers_choices_check" CHECK (jsonb_typeof(choices) = 'array'::text AND jsonb_array_length(choices) > 0)

CONSTRAINT "task_decision_answers_generation_check" CHECK (restore_generation >= 0)

CONSTRAINT "task_decision_answers_status_check" CHECK (answer_status = ANY (ARRAY['PENDING'::text, 'ANSWERED'::text]))

CONSTRAINT "task_decision_answers_version_check" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 60](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000060_awop_09_22_c5_d1_task_decision_answer/migration.sql)

### task_dependencies

**チケットの依存関係** ｜ 計画とチケット ｜ [物理ER図 計画とチケットの依存関係](./README.md#物理er図-計画とチケットの依存関係)

待つ側と先行側のチケットを方向付きで結び付ける。

主キー `project_id, task_id, depends_on_task_id` ｜ 6列 ｜ 外部キー4本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `project_id` | PK/FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | PK/FK | `TEXT` | 不可 | — | 対象チケットのID |
| `depends_on_task_id` | PK/FK | `TEXT` | 不可 | — | 先行チケットのID |
| `dependency_kind` | — | `TEXT` | 不可 | — | チケット間の依存区分 |
| `created_by_user_id` | FK | `TEXT` | 不可 | — | 作成した利用者 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `created_by_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id, depends_on_task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `task_dependencies_pkey` | 主キー | `project_id, task_id, depends_on_task_id` | 全行 |
| `task_dependencies_project_id_depends_on_task_id_idx` | 通常 | `project_id, depends_on_task_id` | 全行 |
| `task_dependencies_project_id_task_id_idx` | 通常 | `project_id, task_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー4本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "task_dependencies_created_by_user_id_fkey" FOREIGN KEY (created_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_dependencies_project_id_depends_on_task_id_fkey" FOREIGN KEY (project_id, depends_on_task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_dependencies_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_dependencies_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_dependencies_kind_check" CHECK (dependency_kind = 'FINISH_TO_START'::text)

CONSTRAINT "task_dependencies_not_self" CHECK (task_id <> depends_on_task_id)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### task_dependency_notifications

**依存先の通知** ｜ 計画とチケット ｜ [物理ER図 工程と状態の履歴](./README.md#物理er図-工程と状態の履歴)

先行チケットの終了に伴う通知を、受け取る側のチケットごとに管理する。

主キー `notification_id` ｜ 15列 ｜ 外部キー5本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `notification_version` | — | `INTEGER` | 不可 | `1` | 通知の形式の版 |
| `notification_id` | PK | `TEXT` | 不可 | — | 通知のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `source_task_id` | FK | `TEXT` | 不可 | — | 先行チケットのID |
| `dependent_task_id` | FK | `TEXT` | 不可 | — | 先行側の完了を待つチケット |
| `terminal_application_id` | FK | `TEXT` | 不可 | — | 取消し確定記録のID |
| `terminal_operation_id` | — | `TEXT` | 不可 | — | 終了を確定する操作ID |
| `source_execution_id` | FK | `TEXT` | 不可 | — | 先行側の実行ID |
| `terminal_kind` | — | `TEXT` | 不可 | — | 確定した終了の種別 |
| `notification_kind` | — | `TEXT` | 不可 | `'DEPENDENCY_CANCELED'::text` | 通知の区分 |
| `status` | — | `TEXT` | 不可 | `'PENDING'::text` | 処理の現在の状態 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `delivered_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 相手に届けた時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, dependent_task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `project_id, source_execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, source_task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `project_id, terminal_application_id` | [`cancel_terminal_applications`](#cancel_terminal_applications) `(project_id, terminal_application_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `task_dependency_notifications_pkey` | 主キー | `notification_id` | 全行 |
| `task_dependency_notifications_project_notification_key` | 一意 | `project_id, notification_id` | 全行 |
| `task_dependency_notifications_project_operation_task_key` | 一意 | `project_id, terminal_operation_id, dependent_task_id` | 全行 |
| `task_dependency_notifications_delivery_idx` | 通常 | `project_id, dependent_task_id, status, created_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー5本、チェック3件、トリガー1件）</summary>

```sql
CONSTRAINT "task_dependency_notifications_project_dependent_task_fkey" FOREIGN KEY (project_id, dependent_task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_dependency_notifications_project_execution_fkey" FOREIGN KEY (project_id, source_execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_dependency_notifications_project_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_dependency_notifications_project_source_task_fkey" FOREIGN KEY (project_id, source_task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_dependency_notifications_project_terminal_application_fkey" FOREIGN KEY (project_id, terminal_application_id) REFERENCES cancel_terminal_applications(project_id, terminal_application_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_dependency_notifications_identity_check" CHECK (length(btrim(notification_id)) > 0 AND length(btrim(project_id)) > 0 AND length(btrim(source_task_id)) > 0 AND length(btrim(dependent_task_id)) > 0 AND length(btrim(terminal_application_id)) > 0 AND length(btrim(terminal_operation_id)) > 0 AND length(btrim(source_execution_id)) > 0 AND length(btrim(terminal_kind)) > 0 AND length(btrim(notification_kind)) > 0 AND length(btrim(status)) > 0)

CONSTRAINT "task_dependency_notifications_safe_value_check" CHECK (notification_id !~ '[[:space:][:cntrl:]\\/]'::text AND project_id !~ '[[:space:][:cntrl:]\\/]'::text AND source_task_id !~ '[[:space:][:cntrl:]\\/]'::text AND dependent_task_id !~ '[[:space:][:cntrl:]\\/]'::text AND terminal_application_id !~ '[[:space:][:cntrl:]\\/]'::text AND terminal_operation_id !~ '[[:space:][:cntrl:]\\/]'::text AND source_execution_id !~ '[[:space:][:cntrl:]\\/]'::text AND terminal_kind !~ '[[:space:][:cntrl:]\\/]'::text AND notification_kind !~ '[[:space:][:cntrl:]\\/]'::text AND status !~ '[[:space:][:cntrl:]\\/]'::text)

CONSTRAINT "task_dependency_notifications_state_check" CHECK (notification_version = 1 AND (terminal_kind = ANY (ARRAY['REMOTE_CLOSE_DELETE'::text, 'INTEGRATED_REVERT'::text])) AND notification_kind = 'DEPENDENCY_CANCELED'::text AND (status = ANY (ARRAY['PENDING'::text, 'DELIVERED'::text, 'FAILED'::text])) AND version >= 0 AND updated_at >= created_at AND (status = 'PENDING'::text AND delivered_at IS NULL OR status = 'DELIVERED'::text AND delivered_at IS NOT NULL OR status = 'FAILED'::text))

CREATE TRIGGER task_dependency_notifications_update_guard BEFORE UPDATE ON task_dependency_notifications FOR EACH ROW EXECUTE FUNCTION awop_task_dependency_notifications_update_guard()
```

</details>

[索引へ](#テーブル索引) ｜ [作成 41](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000041_awop_07_12_r4_atomic_cancel_terminal/migration.sql)

### task_group_dashboard_display_bindings

**グループの表示** ｜ 計画とチケット ｜ [物理ER図 計画とチケットグループ](./README.md#物理er図-計画とチケットグループ)

グループの表示名と、表示のもとになった版を対応付ける。

主キー `binding_id` ｜ 10列 ｜ 外部キー2本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `binding_version` | — | `INTEGER` | 不可 | `1` | 対応付けの版 |
| `binding_id` | PK | `TEXT` | 不可 | — | 対象との対応付けのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_group_id` | FK | `TEXT` | 不可 | — | チケットグループのID |
| `display_name` | — | `TEXT` | 不可 | — | 画面での表示名 |
| `source_version` | — | `INTEGER` | 不可 | — | 参照元の版 |
| `source_created_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 参照元を作成した時刻 |
| `source_updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 参照元を更新した時刻 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_group_id` | [`task_groups`](#task_groups) `(project_id, task_group_id)` | 1 | 0..1 | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `task_group_dashboard_display_bindings_pkey` | 主キー | `binding_id` | 全行 |
| `task_group_dashboard_display_bindings_project_id_binding_id_key` | 一意 | `project_id, binding_id` | 全行 |
| `task_group_dashboard_display_bindings_project_id_task_group_key` | 一意 | `project_id, task_group_id` | 全行 |
| `task_group_dashboard_display_bindings_project_id_source_ver_idx` | 通常 | `project_id, source_version` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック3件、トリガー0件）</summary>

```sql
CONSTRAINT "task_group_dashboard_display_bindings_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_group_dashboard_display_bindings_project_id_task_group_id_" FOREIGN KEY (project_id, task_group_id) REFERENCES task_groups(project_id, task_group_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_group_dashboard_display_bindings_identity_check" CHECK (length(btrim(binding_id)) > 0 AND length(btrim(project_id)) > 0 AND length(btrim(task_group_id)) > 0 AND length(btrim(display_name)) > 0)

CONSTRAINT "task_group_dashboard_display_bindings_safe_text_check" CHECK (binding_id !~ '[[:space:][:cntrl:]\\/]'::text AND project_id !~ '[[:space:][:cntrl:]\\/]'::text AND task_group_id !~ '[[:space:][:cntrl:]\\/]'::text AND display_name !~ '[[:cntrl:]]'::text)

CONSTRAINT "task_group_dashboard_display_bindings_version_check" CHECK (binding_version = 1 AND source_version >= 0 AND source_updated_at >= source_created_at)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 39](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000039_awop_09_03_c0_i2_task_group_display_binding/migration.sql)

### task_groups

**チケットグループ** ｜ 計画とチケット ｜ [物理ER図 計画とチケットグループ](./README.md#物理er図-計画とチケットグループ)

同じ計画に属するチケットをひとまとまりにする。

主キー `task_group_id` ｜ 8列 ｜ 外部キー3本 ｜ 索引2本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `task_group_id` | PK | `TEXT` | 不可 | — | チケットグループのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_plan_id` | FK | `TEXT` | 不可 | — | 実行計画のID |
| `contract_version_id` | FK | `TEXT` | 不可 | — | 契約版のID |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, contract_version_id` | [`contract_versions`](#contract_versions) `(project_id, contract_version_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_plan_id` | [`task_plans`](#task_plans) `(project_id, task_plan_id)` | 1 | 0..N | RESTRICT |

**参照元** [`task_group_dashboard_display_bindings`](#task_group_dashboard_display_bindings)、[`tasks`](#tasks)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `task_groups_pkey` | 主キー | `task_group_id` | 全行 |
| `task_groups_project_id_task_group_id_key` | 一意 | `project_id, task_group_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック2件、トリガー0件）</summary>

```sql
CONSTRAINT "task_groups_project_id_contract_version_id_fkey" FOREIGN KEY (project_id, contract_version_id) REFERENCES contract_versions(project_id, contract_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_groups_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_groups_project_id_task_plan_id_fkey" FOREIGN KEY (project_id, task_plan_id) REFERENCES task_plans(project_id, task_plan_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_groups_status_check" CHECK (status = ANY (ARRAY['PLANNED'::text, 'READY'::text, 'CANCELED'::text, 'COMPLETED'::text]))

CONSTRAINT "task_groups_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### task_impacts

**チケットの影響範囲** ｜ 構成マップと影響範囲 ｜ [物理ER図 構成マップの変更と影響範囲](./README.md#物理er図-構成マップの変更と影響範囲)

チケットの影響を受ける構成要素、アクセス区分、状態の変化とその根拠を記録する。

主キー `task_impact_id` ｜ 14列 ｜ 外部キー7本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `task_impact_id` | PK | `TEXT` | 不可 | — | 影響範囲の記録ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `map_version_id` | FK | `TEXT` | 不可 | — | 構成マップ版のID |
| `map_node_id` | FK | `TEXT` | 不可 | — | 構成要素のID |
| `access_mode` | — | `TEXT` | 不可 | — | 構成要素へのアクセス区分 |
| `operation` | — | `TEXT` | 不可 | — | 操作の内容 |
| `before_state` | — | `JSONB` | 不可 | — | 遷移前の状態 |
| `after_state` | — | `JSONB` | 不可 | — | 遷移後の状態 |
| `phase` | — | `TEXT` | 不可 | — | 現在の処理段階 |
| `evidence_id` | FK | `TEXT` | 可 | — | 証跡のID |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 最後に更新した時刻 |
| `validation_evidence_id` | FK | `TEXT` | 可 | — | 検証に用いた証跡ID |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, evidence_id` | [`evidence`](#evidence) `(project_id, evidence_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, map_node_id` | [`map_nodes`](#map_nodes) `(project_id, map_node_id)` | 1 | 0..N | RESTRICT |
| `project_id, map_version_id` | [`map_versions`](#map_versions) `(project_id, map_version_id)` | 1 | 0..N | RESTRICT |
| `project_id, map_version_id, map_node_id` | [`map_version_nodes`](#map_version_nodes) `(project_id, map_version_id, map_node_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `project_id, validation_evidence_id` | [`evidence`](#evidence) `(project_id, evidence_id)` | 0..1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `task_impacts_pkey` | 主キー | `task_impact_id` | 全行 |
| `task_impacts_project_id_task_impact_id_key` | 一意 | `project_id, task_impact_id` | 全行 |
| `task_impacts_project_id_map_node_id_phase_idx` | 通常 | `project_id, map_node_id, phase` | 全行 |
| `task_impacts_project_id_task_id_map_version_id_idx` | 通常 | `project_id, task_id, map_version_id` | 全行 |
| `task_impacts_project_id_validation_evidence_id_idx` | 通常 | `project_id, validation_evidence_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー7本、チェック6件、トリガー0件）</summary>

```sql
CONSTRAINT "task_impacts_project_id_evidence_id_fkey" FOREIGN KEY (project_id, evidence_id) REFERENCES evidence(project_id, evidence_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_impacts_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_impacts_project_id_map_node_id_fkey" FOREIGN KEY (project_id, map_node_id) REFERENCES map_nodes(project_id, map_node_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_impacts_project_id_map_version_id_fkey" FOREIGN KEY (project_id, map_version_id) REFERENCES map_versions(project_id, map_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_impacts_project_id_map_version_id_map_node_id_fkey" FOREIGN KEY (project_id, map_version_id, map_node_id) REFERENCES map_version_nodes(project_id, map_version_id, map_node_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_impacts_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_impacts_project_id_validation_evidence_id_fkey" FOREIGN KEY (project_id, validation_evidence_id) REFERENCES evidence(project_id, evidence_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_impacts_access_mode_check" CHECK (access_mode = ANY (ARRAY['READ'::text, 'WRITE'::text]))

CONSTRAINT "task_impacts_after_state_json_check" CHECK (jsonb_typeof(after_state) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "task_impacts_before_state_json_check" CHECK (jsonb_typeof(before_state) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "task_impacts_id_nonempty" CHECK (length(btrim(task_impact_id)) > 0)

CONSTRAINT "task_impacts_operation_nonempty" CHECK (length(btrim(operation)) > 0)

CONSTRAINT "task_impacts_phase_check" CHECK (phase = ANY (ARRAY['PLANNED'::text, 'VERIFIED'::text, 'BASELINE'::text]))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 3](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000003_awop_08_01_map_schema/migration.sql) ｜ [変更 36](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000036_awop_08_06_task_impact_validation_evidence/migration.sql)

### task_plans

**計画** ｜ 計画とチケット ｜ [物理ER図 計画とチケットの依存関係](./README.md#物理er図-計画とチケットの依存関係)

承認された契約版をどのように分割するか、依頼ごとに計画の版を管理する。

主キー `task_plan_id` ｜ 11列 ｜ 外部キー4本 ｜ 索引3本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `task_plan_id` | PK | `TEXT` | 不可 | — | 実行計画のID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `request_id` | FK | `TEXT` | 不可 | — | 依頼のID |
| `approved_contract_version_id` | FK | `TEXT` | 不可 | — | 承認済みの契約版 |
| `revision_number` | — | `INTEGER` | 不可 | — | 計画の改訂番号 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `scope` | — | `JSONB` | 不可 | — | 対象とする作業範囲 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_by_user_id` | FK | `TEXT` | 可 | — | 作成した利用者 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `created_by_user_id` | [`users`](#users) `(user_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, approved_contract_version_id` | [`contract_versions`](#contract_versions) `(project_id, contract_version_id)` | 1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, request_id` | [`requests`](#requests) `(project_id, request_id)` | 1 | 0..N | RESTRICT |

**参照元** [`task_groups`](#task_groups)、[`tasks`](#tasks)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `task_plans_pkey` | 主キー | `task_plan_id` | 全行 |
| `task_plans_project_id_request_id_revision_number_key` | 一意 | `project_id, request_id, revision_number` | 全行 |
| `task_plans_project_id_task_plan_id_key` | 一意 | `project_id, task_plan_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー4本、チェック4件、トリガー0件）</summary>

```sql
CONSTRAINT "task_plans_created_by_user_id_fkey" FOREIGN KEY (created_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_plans_project_id_approved_contract_version_id_fkey" FOREIGN KEY (project_id, approved_contract_version_id) REFERENCES contract_versions(project_id, contract_version_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_plans_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_plans_project_id_request_id_fkey" FOREIGN KEY (project_id, request_id) REFERENCES requests(project_id, request_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_plans_revision_number_positive" CHECK (revision_number >= 1)

CONSTRAINT "task_plans_scope_json_check" CHECK (jsonb_typeof(scope) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "task_plans_status_check" CHECK (status = ANY (ARRAY['PLANNING'::text, 'READY'::text, 'SUPERSEDED'::text]))

CONSTRAINT "task_plans_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### task_process_history

**工程履歴** ｜ 計画とチケット ｜ [物理ER図 工程と状態の履歴](./README.md#物理er図-工程と状態の履歴)

チケット内の工程の変化を実行と対応付けて残す。

主キー `task_process_history_id` ｜ 9列 ｜ 外部キー2本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `task_process_history_id` | PK | `TEXT` | 不可 | — | 工程変更の履歴ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 可 | — | 実行のID |
| `from_internal_stage` | — | `TEXT` | 可 | — | 変更前の内部工程 |
| `to_internal_stage` | — | `TEXT` | 可 | — | 変更後の内部工程 |
| `task_version` | — | `INTEGER` | 不可 | — | 対象チケットの版 |
| `sequence` | — | `BIGINT` | 不可 | — | 記録または操作の順序 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `task_process_history_pkey` | 主キー | `task_process_history_id` | 全行 |
| `task_process_history_project_id_task_id_sequence_key` | 一意 | `project_id, task_id, sequence` | 全行 |
| `task_process_history_project_id_task_id_task_version_key` | 一意 | `project_id, task_id, task_version` | 全行 |
| `task_process_history_project_id_task_process_history_id_key` | 一意 | `project_id, task_process_history_id` | 全行 |
| `task_process_history_project_id_task_id_created_at_idx` | 通常 | `project_id, task_id, created_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック9件、トリガー0件）</summary>

```sql
CONSTRAINT "task_process_history_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_process_history_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_process_history_changes_stage_check" CHECK (from_internal_stage IS DISTINCT FROM to_internal_stage)

CONSTRAINT "task_process_history_execution_id_nonempty" CHECK (execution_id IS NULL OR length(btrim(execution_id)) > 0)

CONSTRAINT "task_process_history_from_internal_stage_check" CHECK (from_internal_stage IS NULL OR (from_internal_stage = ANY (ARRAY['SUPERVISING'::text, 'EXPLORING'::text, 'IMPLEMENTING'::text, 'VERIFYING'::text, 'REVIEWING'::text, 'INTEGRATING'::text])))

CONSTRAINT "task_process_history_id_nonempty" CHECK (length(btrim(task_process_history_id)) > 0)

CONSTRAINT "task_process_history_project_id_nonempty" CHECK (length(btrim(project_id)) > 0)

CONSTRAINT "task_process_history_sequence_nonnegative" CHECK (sequence >= 0)

CONSTRAINT "task_process_history_task_id_nonempty" CHECK (length(btrim(task_id)) > 0)

CONSTRAINT "task_process_history_task_version_nonnegative" CHECK (task_version >= 0)

CONSTRAINT "task_process_history_to_internal_stage_check" CHECK (to_internal_stage IS NULL OR (to_internal_stage = ANY (ARRAY['SUPERVISING'::text, 'EXPLORING'::text, 'IMPLEMENTING'::text, 'VERIFYING'::text, 'REVIEWING'::text, 'INTEGRATING'::text])))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 28](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000028_awop_04_01_task_state_process_contract/migration.sql)

### task_queue_entries

**待ち行列** ｜ 待ち順と受領 ｜ [物理ER図 待ち順と競合の判定](./README.md#物理er図-待ち順と競合の判定)

チケットの待ち順と受領可能な時点を管理する。

主キー `queue_entry_id` ｜ 10列 ｜ 外部キー3本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `queue_entry_id` | PK | `TEXT` | 不可 | — | 待ち行列の項目ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `queue_sequence` | — | `BIGINT` | 不可 | — | 待ち行列内の順序 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `eligible_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 実行可能になる時刻 |
| `enqueued_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 待ち行列に入れた時刻 |
| `dequeued_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 待ち行列から外した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `restore_generation` | FK | `BIGINT` | 不可 | — | 処理が属する復元世代 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |
| `restore_generation` | [`restore_generations`](#restore_generations) `(generation)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `task_queue_entries_pkey` | 主キー | `queue_entry_id` | 全行 |
| `task_queue_entries_project_id_queue_entry_id_key` | 一意 | `project_id, queue_entry_id` | 全行 |
| `task_queue_entries_project_id_queue_sequence_key` | 一意 | `project_id, queue_sequence` | 全行 |
| `task_queue_entries_queued_task_key` | 条件付き一意 | `project_id, task_id` | `status = 'QUEUED'::text` |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック5件、トリガー0件）</summary>

```sql
CONSTRAINT "task_queue_entries_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_queue_entries_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_queue_entries_restore_generation_fkey" FOREIGN KEY (restore_generation) REFERENCES restore_generations(generation) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_queue_entries_dequeued_at_check" CHECK (status = 'QUEUED'::text AND dequeued_at IS NULL OR status <> 'QUEUED'::text AND dequeued_at IS NOT NULL)

CONSTRAINT "task_queue_entries_generation_nonnegative" CHECK (restore_generation >= 0)

CONSTRAINT "task_queue_entries_sequence_nonnegative" CHECK (queue_sequence >= 0)

CONSTRAINT "task_queue_entries_status_check" CHECK (status = ANY (ARRAY['QUEUED'::text, 'DEQUEUED'::text, 'REMOVED'::text, 'INVALIDATED'::text]))

CONSTRAINT "task_queue_entries_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### task_repositories

**作業対象リポジトリ** ｜ 計画とチケット ｜ [物理ER図 チケットの対象と追加提案](./README.md#物理er図-チケットの対象と追加提案)

チケットごとに対象リポジトリ、基準ブランチ、基準コミットと作業範囲を管理する。

主キー `project_id, task_id, repository_id` ｜ 7列 ｜ 外部キー3本 ｜ 索引1本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `project_id` | PK/FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | PK/FK | `TEXT` | 不可 | — | 対象チケットのID |
| `repository_id` | PK/FK | `TEXT` | 不可 | — | 対象リポジトリのID |
| `base_branch` | — | `TEXT` | 不可 | — | 基準ブランチ |
| `base_commit_sha` | — | `TEXT` | 可 | — | 比較の基準となるコミット |
| `scope` | — | `JSONB` | 不可 | — | 対象とする作業範囲 |
| `scope_digest` | — | `TEXT` | 不可 | — | 作業範囲の照合値 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, repository_id` | [`repositories`](#repositories) `(project_id, repository_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `task_repositories_pkey` | 主キー | `project_id, task_id, repository_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー3本、チェック4件、トリガー0件）</summary>

```sql
CONSTRAINT "task_repositories_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_repositories_project_id_repository_id_fkey" FOREIGN KEY (project_id, repository_id) REFERENCES repositories(project_id, repository_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_repositories_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_repositories_base_branch_nonempty" CHECK (length(btrim(base_branch)) > 0)

CONSTRAINT "task_repositories_base_commit_sha_nonempty" CHECK (base_commit_sha IS NULL OR length(btrim(base_commit_sha)) > 0)

CONSTRAINT "task_repositories_scope_digest_nonempty" CHECK (length(btrim(scope_digest)) > 0)

CONSTRAINT "task_repositories_scope_json_check" CHECK (jsonb_typeof(scope) = ANY (ARRAY['object'::text, 'array'::text]))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### task_state_history

**状態の履歴** ｜ 計画とチケット ｜ [物理ER図 工程と状態の履歴](./README.md#物理er図-工程と状態の履歴)

チケットの状態がいつ、どの状態から変わったかを追跡する。

主キー `task_state_history_id` ｜ 9列 ｜ 外部キー2本 ｜ 索引5本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `task_state_history_id` | PK | `TEXT` | 不可 | — | 状態変更の履歴ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | FK | `TEXT` | 不可 | — | 対象チケットのID |
| `execution_id` | FK | `TEXT` | 可 | — | 実行のID |
| `from_display_state` | — | `TEXT` | 可 | — | 変更前の表示状態 |
| `to_display_state` | — | `TEXT` | 不可 | — | 変更後の表示状態 |
| `task_version` | — | `INTEGER` | 不可 | — | 対象チケットの版 |
| `sequence` | — | `BIGINT` | 不可 | — | 記録または操作の順序 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id, execution_id` | [`executions`](#executions) `(project_id, execution_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `task_state_history_pkey` | 主キー | `task_state_history_id` | 全行 |
| `task_state_history_project_id_task_id_sequence_key` | 一意 | `project_id, task_id, sequence` | 全行 |
| `task_state_history_project_id_task_id_task_version_key` | 一意 | `project_id, task_id, task_version` | 全行 |
| `task_state_history_project_id_task_state_history_id_key` | 一意 | `project_id, task_state_history_id` | 全行 |
| `task_state_history_project_id_task_id_created_at_idx` | 通常 | `project_id, task_id, created_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック9件、トリガー0件）</summary>

```sql
CONSTRAINT "task_state_history_project_id_execution_id_fkey" FOREIGN KEY (project_id, execution_id) REFERENCES executions(project_id, execution_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_state_history_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "task_state_history_changes_state_check" CHECK (from_display_state IS DISTINCT FROM to_display_state)

CONSTRAINT "task_state_history_execution_id_nonempty" CHECK (execution_id IS NULL OR length(btrim(execution_id)) > 0)

CONSTRAINT "task_state_history_from_display_state_check" CHECK (from_display_state IS NULL OR (from_display_state = ANY (ARRAY['READY'::text, 'IN_PROGRESS'::text, 'WAITING'::text, 'REVIEW'::text, 'CANCELING'::text, 'DONE'::text, 'CANCELED'::text])))

CONSTRAINT "task_state_history_id_nonempty" CHECK (length(btrim(task_state_history_id)) > 0)

CONSTRAINT "task_state_history_project_id_nonempty" CHECK (length(btrim(project_id)) > 0)

CONSTRAINT "task_state_history_sequence_nonnegative" CHECK (sequence >= 0)

CONSTRAINT "task_state_history_task_id_nonempty" CHECK (length(btrim(task_id)) > 0)

CONSTRAINT "task_state_history_task_version_nonnegative" CHECK (task_version >= 0)

CONSTRAINT "task_state_history_to_display_state_check" CHECK (to_display_state = ANY (ARRAY['READY'::text, 'IN_PROGRESS'::text, 'WAITING'::text, 'REVIEW'::text, 'CANCELING'::text, 'DONE'::text, 'CANCELED'::text]))
```

</details>

[索引へ](#テーブル索引) ｜ [作成 28](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000028_awop_04_01_task_state_process_contract/migration.sql)

### tasks

**チケット** ｜ 計画とチケット ｜ [物理ER図 計画とチケットの依存関係](./README.md#物理er図-計画とチケットの依存関係)

実行の単位。担当者、作業範囲、表示状態、内部工程、完了条件を管理する。

主キー `task_id` ｜ 19列 ｜ 外部キー6本 ｜ 索引4本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `task_id` | PK | `TEXT` | 不可 | — | 対象チケットのID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_plan_id` | FK | `TEXT` | 不可 | — | 実行計画のID |
| `task_group_id` | FK | `TEXT` | 可 | — | チケットグループのID |
| `title` | — | `TEXT` | 不可 | — | チケットの件名 |
| `task_kind` | — | `TEXT` | 不可 | — | チケットの種別 |
| `display_state` | — | `TEXT` | 不可 | — | 利用者向けの状態 |
| `internal_stage` | — | `TEXT` | 可 | — | システム内部の処理工程 |
| `scope` | — | `JSONB` | 不可 | — | 対象とする作業範囲 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_by_user_id` | FK | `TEXT` | 不可 | — | 作成した利用者 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `completed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 処理を完了した時刻 |
| `assignee_user_id` | FK | `TEXT` | 可 | — | 作業の担当者 |
| `waiting_info` | — | `JSONB` | 可 | — | 待機理由と再開に必要な情報 |
| `done_conditions` | — | `JSONB` | 可 | — | 完了とするための条件 |
| `required_artifacts` | — | `JSONB` | 不可 | `'[]'::jsonb` | 完了時に必要な成果物 |
| `overview` | — | `TEXT` | 可 | — | 作業の概要 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `assignee_user_id` | [`users`](#users) `(user_id)` | 0..1 | 0..N | RESTRICT |
| `created_by_user_id` | [`users`](#users) `(user_id)` | 1 | 0..N | RESTRICT |
| `project_id, assignee_user_id` | [`memberships`](#memberships) `(project_id, user_id)` | 0..1 | 0..N | RESTRICT |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_group_id` | [`task_groups`](#task_groups) `(project_id, task_group_id)` | 0..1 | 0..N | RESTRICT |
| `project_id, task_plan_id` | [`task_plans`](#task_plans) `(project_id, task_plan_id)` | 1 | 0..N | RESTRICT |

**参照元** [`analysis_bindings`](#analysis_bindings)、[`artifact_metadata`](#artifact_metadata)、[`audit_events`](#audit_events)、[`blockers`](#blockers)、[`cancel_revert_bindings`](#cancel_revert_bindings)、[`cancel_reviews`](#cancel_reviews)、[`cancel_terminal_applications`](#cancel_terminal_applications)、[`change_reservations`](#change_reservations)、[`checkpoint_metadata`](#checkpoint_metadata)、[`claims`](#claims)、[`command_outbox`](#command_outbox)、[`conflict_decisions`](#conflict_decisions)、[`evidence`](#evidence)、[`executions`](#executions)、[`human_gates`](#human_gates)、[`leases`](#leases)、[`map_change_sets`](#map_change_sets)、[`remote_cancel_handoffs`](#remote_cancel_handoffs)、[`remote_cancel_target_bindings`](#remote_cancel_target_bindings)、[`runner_finalizer_commands`](#runner_finalizer_commands)、[`task_comments`](#task_comments)、[`task_decision_answers`](#task_decision_answers)、[`task_dependencies`](#task_dependencies)、[`task_dependency_notifications`](#task_dependency_notifications)、[`task_impacts`](#task_impacts)、[`task_process_history`](#task_process_history)、[`task_queue_entries`](#task_queue_entries)、[`task_repositories`](#task_repositories)、[`task_state_history`](#task_state_history)、[`worker_task_proposal_reservations`](#worker_task_proposal_reservations)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `tasks_pkey` | 主キー | `task_id` | 全行 |
| `tasks_project_id_task_id_key` | 一意 | `project_id, task_id` | 全行 |
| `tasks_project_id_display_state_created_at_idx` | 通常 | `project_id, display_state, created_at` | 全行 |
| `tasks_project_id_task_plan_id_display_state_idx` | 通常 | `project_id, task_plan_id, display_state` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー6本、チェック10件、トリガー0件）</summary>

```sql
CONSTRAINT "tasks_assignee_user_id_fkey" FOREIGN KEY (assignee_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "tasks_created_by_user_id_fkey" FOREIGN KEY (created_by_user_id) REFERENCES users(user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "tasks_project_id_assignee_user_id_fkey" FOREIGN KEY (project_id, assignee_user_id) REFERENCES memberships(project_id, user_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "tasks_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "tasks_project_id_task_group_id_fkey" FOREIGN KEY (project_id, task_group_id) REFERENCES task_groups(project_id, task_group_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "tasks_project_id_task_plan_id_fkey" FOREIGN KEY (project_id, task_plan_id) REFERENCES task_plans(project_id, task_plan_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "tasks_display_state_check" CHECK (display_state = ANY (ARRAY['READY'::text, 'IN_PROGRESS'::text, 'WAITING'::text, 'REVIEW'::text, 'CANCELING'::text, 'DONE'::text, 'CANCELED'::text]))

CONSTRAINT "tasks_done_conditions_json_object_check" CHECK (done_conditions IS NULL OR jsonb_typeof(done_conditions) = 'object'::text)

CONSTRAINT "tasks_internal_stage_check" CHECK (internal_stage IS NULL OR (internal_stage = ANY (ARRAY['SUPERVISING'::text, 'EXPLORING'::text, 'IMPLEMENTING'::text, 'VERIFYING'::text, 'REVIEWING'::text, 'INTEGRATING'::text])))

CONSTRAINT "tasks_required_artifacts_array_check" CHECK (jsonb_typeof(required_artifacts) = 'array'::text)

CONSTRAINT "tasks_scope_json_check" CHECK (jsonb_typeof(scope) = ANY (ARRAY['object'::text, 'array'::text]))

CONSTRAINT "tasks_task_kind_check" CHECK (task_kind = ANY (ARRAY['EXPLORE'::text, 'IMPLEMENT'::text, 'VERIFY'::text, 'EVALUATE'::text, 'FINALIZE'::text]))

CONSTRAINT "tasks_title_nonempty" CHECK (length(btrim(title)) > 0)

CONSTRAINT "tasks_version_nonnegative" CHECK (version >= 0)

CONSTRAINT "tasks_waiting_info_json_object_check" CHECK (waiting_info IS NULL OR jsonb_typeof(waiting_info) = 'object'::text)

CONSTRAINT "tasks_waiting_info_state_consistency_check" CHECK (display_state = 'WAITING'::text AND waiting_info IS NOT NULL OR display_state <> 'WAITING'::text AND waiting_info IS NULL)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql) ｜ [変更 23](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000023_awop_06_04_task_assignee/migration.sql) ｜ [変更 31](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000031_awop_04_01_task_lifecycle_mutation/migration.sql) ｜ [変更 45](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000045_awop_10_08_c0_required_artifacts/migration.sql) ｜ [変更 48](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000048_awop_09_19_c10_task_overview/migration.sql)

### users

**利用者** ｜ 認証とセッション ｜ [物理ER図 認証とログインの復元世代](./README.md#物理er図-認証とログインの復元世代)

GitHubの利用者をアカウント名が変わっても同じ人として識別する。

主キー `user_id` ｜ 7列 ｜ 外部キー0本 ｜ 索引2本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `user_id` | PK | `TEXT` | 不可 | — | 対象利用者のID |
| `github_numeric_id` | — | `BIGINT` | 不可 | — | GitHubの数値ID |
| `display_name` | — | `TEXT` | 可 | — | 画面での表示名 |
| `github_account_name` | — | `TEXT` | 不可 | — | GitHubのアカウント名 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー** なし

**参照元** [`analysis_bindings`](#analysis_bindings)、[`application_sessions`](#application_sessions)、[`approvals`](#approvals)、[`artifact_metadata`](#artifact_metadata)、[`baseline_draft_history`](#baseline_draft_history)、[`baseline_drafts`](#baseline_drafts)、[`cancel_reviews`](#cancel_reviews)、[`claims`](#claims)、[`confirmation_codes`](#confirmation_codes)、[`contract_roots`](#contract_roots)、[`contract_versions`](#contract_versions)、[`conversation_messages`](#conversation_messages)、[`evidence`](#evidence)、[`execution_policy_snapshots`](#execution_policy_snapshots)、[`execution_provider_audits`](#execution_provider_audits)、[`human_gate_decisions`](#human_gate_decisions)、[`invites`](#invites)、[`membership_additional_roles`](#membership_additional_roles)、[`memberships`](#memberships)、[`pairing_codes`](#pairing_codes)、[`project_provider_permissions`](#project_provider_permissions)、[`projects`](#projects)、[`repositories`](#repositories)、[`repository_runner_bindings`](#repository_runner_bindings)、[`request_conversation_commands`](#request_conversation_commands)、[`requests`](#requests)、[`restore_generations`](#restore_generations)、[`runner_bindings`](#runner_bindings)、[`runner_provider_account_permissions`](#runner_provider_account_permissions)、[`runners`](#runners)、[`specification_intent_reviews`](#specification_intent_reviews)、[`task_comments`](#task_comments)、[`task_decision_answers`](#task_decision_answers)、[`task_dependencies`](#task_dependencies)、[`task_plans`](#task_plans)、[`tasks`](#tasks)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `users_pkey` | 主キー | `user_id` | 全行 |
| `users_github_numeric_id_key` | 一意 | `github_numeric_id` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー0本、チェック3件、トリガー0件）</summary>

```sql
CONSTRAINT "users_github_account_name_nonempty" CHECK (length(btrim(github_account_name)) > 0)

CONSTRAINT "users_github_numeric_id_nonnegative" CHECK (github_numeric_id >= 0)

CONSTRAINT "users_version_nonnegative" CHECK (version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 1](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000001_awop_table_definitions/migration.sql)

### verification_snapshots

**検証時点の記録** ｜ 検証と成果物 ｜ [物理ER図 検証記録と監査の範囲](./README.md#物理er図-検証記録と監査の範囲)

検証対象の変更内容と実行・契約・影響範囲・検証結果の識別情報を固定する。外部キーの参照先はプロジェクトのみ。

主キー `snapshot_id` ｜ 23列 ｜ 外部キー1本 ｜ 索引7本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `snapshot_version` | — | `INTEGER` | 不可 | `1` | 検証記録の版 |
| `snapshot_id` | PK | `TEXT` | 不可 | — | 検証時点の記録ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `task_id` | — | `TEXT` | 不可 | — | 対象チケットのID |
| `repository_id` | — | `TEXT` | 不可 | — | 対象リポジトリのID |
| `base_commit_sha` | — | `TEXT` | 不可 | — | 比較の基準となるコミット |
| `content_identifier` | — | `TEXT` | 不可 | — | 検証対象の内容の識別子 |
| `execution_id` | — | `TEXT` | 不可 | — | 実行のID |
| `execution_attempt_number` | — | `INTEGER` | 不可 | — | 検証対象の実行の試行番号 |
| `execution_version` | — | `INTEGER` | 不可 | — | 実行記録の版 |
| `contract_version_id` | — | `TEXT` | 不可 | — | 契約版のID |
| `contract_version_number` | — | `INTEGER` | 不可 | — | 対象となる契約の版番号 |
| `contract_content_digest` | — | `TEXT` | 不可 | — | 契約内容の照合値 |
| `validation_result_id` | — | `TEXT` | 不可 | — | 検証結果のID |
| `evaluator_result_id` | — | `TEXT` | 不可 | — | 評価結果のID |
| `verified_impact_task_impact_id` | — | `TEXT` | 不可 | — | 確認済みの影響範囲のID |
| `verified_impact_version_id` | — | `TEXT` | 不可 | — | 影響確認に使ったマップ版のID |
| `verified_impact_version_number` | — | `INTEGER` | 不可 | — | 影響確認に使ったマップの版番号 |
| `verified_impact_base_commit_sha` | — | `TEXT` | 可 | — | 影響確認の基準コミット |
| `status` | — | `TEXT` | 不可 | `'ACTIVE'::text` | 処理の現在の状態 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |

**参照元** [`cancel_revert_bindings`](#cancel_revert_bindings)、[`cancel_terminal_applications`](#cancel_terminal_applications)、[`remote_cancel_handoffs`](#remote_cancel_handoffs)、[`remote_cancel_target_bindings`](#remote_cancel_target_bindings)

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `verification_snapshots_pkey` | 主キー | `snapshot_id` | 全行 |
| `verification_snapshots_project_id_snapshot_id_key` | 一意 | `project_id, snapshot_id` | 全行 |
| `verification_snapshots_project_id_evaluator_result_id_idx` | 通常 | `project_id, evaluator_result_id` | 全行 |
| `verification_snapshots_project_id_execution_id_idx` | 通常 | `project_id, execution_id` | 全行 |
| `verification_snapshots_project_id_task_id_created_at_idx` | 通常 | `project_id, task_id, created_at` | 全行 |
| `verification_snapshots_project_id_validation_result_id_idx` | 通常 | `project_id, validation_result_id` | 全行 |
| `verification_snapshots_project_id_verified_impact_version_i_idx` | 通常 | `project_id, verified_impact_version_id, verified_impact_version_number` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー1本、チェック4件、トリガー0件）</summary>

```sql
CONSTRAINT "verification_snapshots_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "verification_snapshots_identity_nonempty_check" CHECK (length(btrim(snapshot_id)) > 0 AND length(btrim(project_id)) > 0 AND length(btrim(task_id)) > 0 AND length(btrim(repository_id)) > 0 AND length(btrim(base_commit_sha)) > 0 AND length(btrim(content_identifier)) > 0 AND length(btrim(execution_id)) > 0 AND length(btrim(contract_version_id)) > 0 AND length(btrim(contract_content_digest)) > 0 AND length(btrim(validation_result_id)) > 0 AND length(btrim(evaluator_result_id)) > 0 AND length(btrim(verified_impact_version_id)) > 0 AND length(btrim(verified_impact_task_impact_id)) > 0)

CONSTRAINT "verification_snapshots_no_control_characters_check" CHECK (snapshot_id !~ '[[:space:][:cntrl:]\\/]'::text AND project_id !~ '[[:space:][:cntrl:]\\/]'::text AND task_id !~ '[[:space:][:cntrl:]\\/]'::text AND repository_id !~ '[[:space:][:cntrl:]\\/]'::text AND execution_id !~ '[[:space:][:cntrl:]\\/]'::text AND contract_version_id !~ '[[:space:][:cntrl:]\\/]'::text AND validation_result_id !~ '[[:space:][:cntrl:]\\/]'::text AND evaluator_result_id !~ '[[:space:][:cntrl:]\\/]'::text AND verified_impact_version_id !~ '[[:space:][:cntrl:]\\/]'::text AND verified_impact_task_impact_id !~ '[[:space:][:cntrl:]\\/]'::text)

CONSTRAINT "verification_snapshots_status_check" CHECK (status = ANY (ARRAY['ACTIVE'::text, 'INVALIDATED'::text]))

CONSTRAINT "verification_snapshots_version_check" CHECK (snapshot_version = 1 AND execution_attempt_number > 0 AND execution_version >= 0 AND contract_version_number > 0 AND verified_impact_version_number > 0 AND version >= 0)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 37](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000037_awop_04_08_d1_verification_snapshot/migration.sql)

### worker_task_proposal_reservations

**追加チケットの作成予約** ｜ 計画とチケット ｜ [物理ER図 チケットの対象と追加提案](./README.md#物理er図-チケットの対象と追加提案)

Workerの提案の重複を識別し、チケット作成や再承認への引き継ぎを管理する。

主キー `reservation_id` ｜ 22列 ｜ 外部キー2本 ｜ 索引6本

| 列名 | キー | 型 | NULL | 既定値 | 用途 |
| --- | --- | --- | --- | --- | --- |
| `reservation_id` | PK | `TEXT` | 不可 | — | 追加提案の作成予約ID |
| `project_id` | FK | `TEXT` | 不可 | — | 所属先プロジェクトのID |
| `proposal_id` | — | `TEXT` | 不可 | — | 提案のID |
| `fingerprint` | — | `TEXT` | 不可 | — | 同じ提案を見分ける値 |
| `parent_execution_id` | — | `TEXT` | 不可 | — | 追加提案のもとになった親の実行 |
| `task_kind` | — | `TEXT` | 不可 | — | チケットの種別 |
| `assignee_user_id` | — | `TEXT` | 不可 | — | 作業の担当者 |
| `proposal_version` | — | `INTEGER` | 可 | — | 提案の版 |
| `restore_generation` | — | `BIGINT` | 可 | — | 処理が属する復元世代 |
| `status` | — | `TEXT` | 不可 | — | 処理の現在の状態 |
| `task_id` | FK | `TEXT` | 可 | — | 対象チケットのID |
| `handoff_error_code` | — | `TEXT` | 可 | — | 引き継ぎに失敗した原因の区分 |
| `reserved_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 予約した時刻 |
| `committed_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 予約から作成を確定した時刻 |
| `released_at` | — | `TIMESTAMPTZ(3)` | 可 | — | 占有を解放した時刻 |
| `version` | — | `INTEGER` | 不可 | `0` | 更新の競合を検出する版 |
| `created_at` | — | `TIMESTAMPTZ(3)` | 不可 | `CURRENT_TIMESTAMP` | 作成した時刻 |
| `updated_at` | — | `TIMESTAMPTZ(3)` | 不可 | — | 最後に更新した時刻 |
| `pending_payload` | — | `JSONB` | 可 | — | 確定を待つ提案の内容 |
| `reapproval_request_id` | — | `TEXT` | 可 | — | 再承認の対象となる依頼 |
| `reapproval_contract_version_id` | — | `TEXT` | 可 | — | 再承認の対象となる契約版 |
| `reapproval_status` | — | `TEXT` | 可 | — | 再承認の進行状態 |

**外部キー**

| 参照列 | 参照先と列 | 親 | 子 | 親の削除 |
| --- | --- | --- | --- | --- |
| `project_id` | [`projects`](#projects) `(project_id)` | 1 | 0..N | RESTRICT |
| `project_id, task_id` | [`tasks`](#tasks) `(project_id, task_id)` | 0..1 | 0..N | RESTRICT |

**参照元** なし

**索引と一意性**

| 索引名 | 種別 | 列・式 | 適用条件 |
| --- | --- | --- | --- |
| `worker_task_proposal_reservations_pkey` | 主キー | `reservation_id` | 全行 |
| `worker_task_proposal_reservations_project_id_fingerprint_key` | 一意 | `project_id, fingerprint` | 全行 |
| `worker_task_proposal_reservations_project_id_proposal_id_key` | 一意 | `project_id, proposal_id` | 全行 |
| `worker_task_proposal_reservations_project_id_reservation_id_key` | 一意 | `project_id, reservation_id` | 全行 |
| `worker_task_proposal_reservations_project_id_status_updated_idx` | 通常 | `project_id, status, updated_at` | 全行 |
| `worker_task_proposal_reservations_reapproval_idx` | 通常 | `project_id, reapproval_status, updated_at` | 全行 |

<details>
<summary>制約名とSQL定義（外部キー2本、チェック7件、トリガー0件）</summary>

```sql
CONSTRAINT "worker_task_proposal_reservations_project_id_fkey" FOREIGN KEY (project_id) REFERENCES projects(project_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "worker_task_proposal_reservations_project_id_task_id_fkey" FOREIGN KEY (project_id, task_id) REFERENCES tasks(project_id, task_id) ON UPDATE CASCADE ON DELETE RESTRICT

CONSTRAINT "worker_task_proposal_reservations_committed_task_id_check" CHECK (status <> 'COMMITTED'::text OR task_id IS NOT NULL)

CONSTRAINT "worker_task_proposal_reservations_identity_nonempty" CHECK (length(btrim(reservation_id)) > 0 AND length(btrim(project_id)) > 0 AND length(btrim(proposal_id)) > 0 AND length(btrim(fingerprint)) > 0 AND length(btrim(parent_execution_id)) > 0 AND length(btrim(task_kind)) > 0 AND length(btrim(assignee_user_id)) > 0)

CONSTRAINT "worker_task_proposal_reservations_nonnegative_check" CHECK ((proposal_version IS NULL OR proposal_version >= 0) AND (restore_generation IS NULL OR restore_generation >= 0) AND version >= 0)

CONSTRAINT "worker_task_proposal_reservations_reapproval_status_check" CHECK (reapproval_status IS NULL OR (reapproval_status = ANY (ARRAY['OPEN'::text, 'REJECTED'::text])))

CONSTRAINT "worker_task_proposal_reservations_state_check" CHECK (status = 'RESERVED'::text AND committed_at IS NULL AND released_at IS NULL OR status = 'COMMITTED'::text AND committed_at IS NOT NULL AND released_at IS NULL OR status = 'RELEASED'::text AND committed_at IS NULL AND released_at IS NOT NULL OR status = 'IN_DOUBT'::text AND committed_at IS NULL AND released_at IS NULL)

CONSTRAINT "worker_task_proposal_reservations_status_check" CHECK (status = ANY (ARRAY['RESERVED'::text, 'COMMITTED'::text, 'RELEASED'::text, 'IN_DOUBT'::text]))

CONSTRAINT "worker_task_proposal_reservations_task_id_format_check" CHECK (task_id IS NULL OR length(task_id) >= 1 AND length(task_id) <= 512 AND task_id = btrim(task_id) AND task_id !~ '[[:space:]]'::text)
```

</details>

[索引へ](#テーブル索引) ｜ [作成 34](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000034_awop_04_03_durable_proposal_reservation/migration.sql) ｜ [変更 35](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000035_awop_04_03_task_handoff_integrity/migration.sql) ｜ [変更 37](https://github.com/awop-work/awop-control-plane/blob/82266bea7cca472a7f84aaf96c40a4fd81704d72/prisma/migrations/00000000000037_awop_07_10_child_replan_reapproval/migration.sql)
