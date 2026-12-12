# ADR 0002: 初期業務Tableの所有境界と永続化定義

- 状態: 初期Schema設計として採用候補（CoordinatorのDesign Review対象）
- 日付: 2026-08-21
- 対象: AWOP-01-04、IP-01〜IP-09の初期業務Table
- 前提: `prisma/schema.prisma`はPostgreSQL datasourceとClient Generatorだけを持つBaselineであり、本ADRは業務Modelの実装・Migrationそのものではない。

## 背景

Core（Identity／Project／Membership／Repository／Restore Generation）、Contract／Workflow、Execution／Evidenceの受入済み設計Summaryを、同じProject境界とVersion／Operation契約で実装できる一つのTable設計へ統合する必要がある。現在の業務Schemaは空であり、ここで所有者、主キー、型、NULL可否、複合Project参照、制約、Transaction境界を固定しないと、各領域が同じRecordを別々に永続化する。

要件は、Projectを最上位のData isolation rootとし、RequestからContract、Task、Execution、Artifact、Map、AuditまでをProject単位で追跡することを求める。また、古いVersion、古いExecution／Session、異なるRestore Generation、同一Operation IDの異なる内容、未検査Artifact、外部Gitの結果不明を安全側へ拒否する必要がある。

## 決定

1. **Canonical ownerを一つにする。** User、Project、Membership、Repository、Restore GenerationはCore、RequestからExecutionまでの業務LifecycleはWorkflow、Runner接続とLocal実行境界はRunner領域、Command／Result／EventのServer耐久境界、Checkpoint Metadata、Artifact Metadata、Evidence、AuditはExecution／Evidence領域が所有する。各領域は他領域のCanonical状態を複製して更新しない。
2. **Project境界をDBとServerの両方で守る。** Project所有Recordは`project_id`を必須にし、子のForeign Keyは親IDだけでなく`(project_id, parent_id)`を参照する。Project IDは認可根拠ではなく、認証主体・Membership・対象Recordを解決した後のscope条件とする。
3. **VersionはRecord単位、Restore GenerationはGlobal一世代表とする。** Mutable Recordは期待Version一致更新で原子的にVersionを進め、Map／Contractなどの不変Versionは各Ownerが追記する。Restore GenerationはCoreの一つのTableだけを正本とし、Recoveryはその世代に対する照合状態とEvidenceを記録する。
4. **Operation／Outbox／Journalを分ける。** Serverの`command_outbox`は送信前の耐久Intent、`operation_results`と`execution_events`はServerが受理した結果・通知、Local Operation JournalはLocal Runnerだけの耐久履歴とする。三者を一つのTableへ統合せず、Operation ID、Payload Digest、Schema Version、Sequence、Restore Generationで再送安全性を作る。
5. **初期MigrationはServer側の安全なMetadataに限定する。** Runnerの認証情報・Local Path・Worktree、Artifact本文、Raw Log、完全Diff、未加工Session、MapのNode／Edge／Analyzer実体、外部Backup／Release情報は初期業務Tableへ保存しない。B-01、B-05、B-07の承認値も、Schema default、保持期間、暗号化、外部Resource、Project設定として固定せず、対応する後続Policyの境界へ反映する。B-08の未承認のRunner timingはSchemaへ入れない。承認済みB-03〜B-07の値を反映しても、不要な秘密値・本文・Runner情報・外部接続情報をSchemaへ追加しない。
6. **RepositoryのCanonical Identityをサービス全体で一意にする。** `normalized_identifier`はProject内の重複検査だけでなく、ACTIVE Repository間のGlobalな一意性を持つ。Branch、表示名、SSH／HTTPS aliasを別Identityとして扱わず、登録TransactionとDatabaseの一意制約を最終的な競合Fenceとする。競合拒否は他Projectの情報を返さず、無効化済みの履歴は監査のために保持する。
7. **負荷境界をProject単位とサービス全体で持つ。** Runnable Queueと高負荷Job Queueの上限、予約安全容量、Project公平な候補選択をServer側のPolicyとして扱う。具体的なProduction値はB-09とAWOP-10-08の実測で決め、Schemaの推測値や固定DEFAULTにはしない。

## 型と共通制約の記法

以下の定義では、`!`は`NOT NULL`、`?`は`NULL`、`PK`はPrimary Key、`UQ`はUnique制約、`FK`はForeign Keyを表す。実装時のPrisma型はこの表のPostgreSQL型へ対応させる。

- Opaque ID: `text!`。`src/shared/contracts.ts`のBranded ID（Project、Task、Execution、Runner、Command、Result、Event、Artifact）と同じ値を保持する。DBではID形式をUUID等へ勝手に狭めない。
- 外部Providerの数値Identity: `bigint!`。GitHub numeric IDは`>= 0`のCHECKとUQを付ける。
- Version: `integer! DEFAULT 0 CHECK (version >= 0)`。期待Versionを条件にした更新でだけ増加させ、Versionを直接上書きしない。
- Restore Generation: `bigint! CHECK (restore_generation >= 0)`。共有Envelopeの非負世代と一致させる。初期世代`0`のSeedはMigrationで明示する。
- Sequence／順序番号: `bigint! CHECK (sequence >= 0)`。同じCommandまたはOperation内の連番を表す。
- 時刻: `timestamptz!`。DBの現在時刻またはControllerが検証したUTC時刻を使い、Local端末時刻を認可根拠にしない。
- Digest: `text! CHECK (length(digest) > 0)`。Payload／安全な構造化内容の識別子だけを保存し、元のRaw Payloadを代用しない。
- 構造化内容: `jsonb!`または`jsonb?`。`jsonb_typeof(value) = 'object'`等で構造を検査し、Secret、Credential、Token、Raw Log、完全Diff、絶対Pathを入れない。JSONの値検査はServer／Runner境界でも行う。
- 状態・種別: PostgreSQL enumを初期の共通抽象化にはせず、`text!`とDomainごとのCHECKを使う。未決定B項目の値はCHECKやDEFAULTへ入れない。
- Project所有Table: `project_id text!`を持ち、`UNIQUE(project_id, <own_id>)`を親Key候補として必ず用意する。子FKはこの複合Keyを参照する。
- Referential action: 業務Recordは原則`ON DELETE RESTRICT`。退出・失効・Cancel・再Restoreは状態列とAuditで表し、広いCascadeやHard Deleteで履歴を壊さない。
- Actor: User起点のRecordは`*_by_user_id text?`とFKを使う。Runner／System起点はAuditの`actor_kind`／`actor_id`で表し、User FKだけへ押し込まない。

## Single Source of Recordと所有領域

| Canonical Record | 所有領域 | 他領域が保持できる参照 | 二重管理しないもの |
| --- | --- | --- | --- |
| User、Project、Membership、Repository、`restore_generations` | Core / AWOP-01〜02 | `project_id`、`user_id`、`repository_id`、`restore_generation` | tenant／organization、汎用Identity、汎用Version、別Restore世代 |
| Request、Conversation、Contract Root／Version、Approval、Task Plan／Group／Task、Queue、Claim、Execution、Lease、Change Reservation、Human Gate、Blocker、Cancel Review | Contract／Workflow / AWOP-03〜07 | Project／Repository／Membership、Contract Version、Task／Execution／Lease ID | Worker側のTask状態、Execution本体、汎用Workflow／Pipeline |
| Runner、Runner Binding、Repository Runner Binding、Runner Session | Project／Local Runner / AWOP-02・05 | `runner_id`、Binding、Session、Generation | Credential本文、Keychain、Host名、Local Path、Worktree、Runner Journal |
| Command Outbox、Result、Event、Checkpoint Metadata | Execution／EvidenceのServer境界（IP-01・05・09） | Task／Execution／Runner／Session、Operation identity、Generation | Local Operation Journalの状態、Raw Command位置、Terminal出力 |
| Map Version Header、Artifact Metadata、Evidence | Map／Artifact / IP-08・09 | Repository、Task／Execution、Contract／Map Version、Artifact Metadata | Map Node／Edge本文、Artifact実体、Raw Source、未検査添付 |
| Audit Event | Audit / IP-09 | Project、Actor、Subject、Task／Execution／Operation／Artifact | Execution EventのDelivery状態、Raw Payload、Secret、Credential、Token |
| Recovery Run（後続） | Core Generation＋IP-10 | Restore Generation、失効対象、照合Evidence | Restore Generationの再定義、DB／Artifact／Remoteを一つのTransactionとみなす状態 |

## 初期Migrationへ含めるTable

初期Migrationは、Web／Control ServerがProjectからTask受領、Runner Command、Result／Evidence参照までを安全に追跡するためのServer側Recordを含む。RunnerのLocal実体やArtifact Volumeがなくても、未送信Intent、旧世代拒否、状態照合、閲覧認可をDBで検査できる粒度にする。

### Core: Identity、Project、Membership、Repository、Restore Generation

#### `users`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `user_id` | `text!` | PK。内部参照用のOpaque ID。 |
| `github_numeric_id` | `bigint!` | UQ、`>= 0`。同じGitHub Userを一つのUserへ対応づける。 |
| `display_name` | `text?` | アプリケーション表示名。未設定時はGitHub account nameを使う。 |
| `github_account_name` | `text!` | OAuthで取得した表示用名。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。表示名更新の楽観Version。 |
| `created_at` / `updated_at` | `timestamptz!` | User recordの監査時刻。 |

Index: `UQ(github_numeric_id)`。Project IDは持たないGlobal identityとする。OAuth Token、Session Cookie、Provider CredentialはColumnにしない。

#### `projects`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `project_id` | `text!` | PK。全Project-owned RecordのRoot。 |
| `name` | `text!` | `length(name) > 0`。Global UQにしない。 |
| `created_by_user_id` | `text!` | FK→`users.user_id`、RESTRICT。CreatorはMembershipでAdminになる。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Project設定の更新Fence。 |
| `created_at` / `updated_at` | `timestamptz!` | 作成・更新時刻。 |

Index: `(created_by_user_id, created_at)`。Auto Commit／Push／Draft PRの既定値はB-05 Revision 1で承認済みだが、初期MigrationではProject設定の物理Column、別Table、Release Tableを追加せず、後続のProject設定Policyで扱う。

#### `memberships`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `project_id` | `text!` | PKの一部、FK→`projects.project_id`。 |
| `user_id` | `text!` | PKの一部、FK→`users.user_id`。 |
| `role_key` | `text!` | CHECK `PROJECT_ADMIN | MEMBER | VIEWER`。初期標準Roleの参照。 |
| `status` | `text!` | CHECK `ACTIVE | LEFT | REVOKED`。InviteのPENDING等はInvite側で扱う。 |
| `joined_at` | `timestamptz!` | Membership成立時刻。 |
| `left_at` | `timestamptz?` | `status <> ACTIVE`時の退出・失効時刻。 |
| `changed_by_user_id` | `text?` | FK→`users.user_id`。System処理はAudit Actorで補う。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Role／Status変更のFence。 |
| `created_at` / `updated_at` | `timestamptz!` | 作成・更新時刻。 |

PKは`(project_id, user_id)`。Indexは`(user_id, status, project_id)`と`(project_id, status)`。Project作成時の`projects`、初期RoleのSeed、Creator Membership、Auditは一つのTransactionで成功／失敗を揃える。Role permission、Invite／Codeの詳細はArea 02の後続Tableとする。

#### `repositories`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `repository_id` | `text!` | PK。 |
| `project_id` | `text!` | FK→`projects.project_id`。 |
| `normalized_identifier` | `text!` | Branch、表示名、SSH／HTTPS aliasを吸収したサービス全体のCanonical Repository Identity。 |
| `base_branch` | `text!` | 基準Branch名。 |
| `current_commit_sha` | `text?` | 登録・同期時点のCommit SHA。 |
| `status` | `text!` | CHECK `ACTIVE | DISABLED`。削除ではなく状態で扱う。 |
| `created_by_user_id` | `text!` | FK→`users.user_id`。Project Adminの登録Actor。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Branch／Commit MetadataのFence。 |
| `created_at` / `updated_at` | `timestamptz!` | 作成・更新時刻。 |
| `disabled_at` | `timestamptz?` | 無効化時刻。 |

`repository_id`はProject内の複合参照を維持し、`normalized_identifier`は`status = ACTIVE`のRepository間でPartial UQとする。無効化済み行は監査履歴として保持し、再登録は新しいActive行で行う。Indexは`(project_id, status, updated_at)`とする。ServerはClone、Git Credential、Local Path、Worktreeを保存しない。Runner Ownerの実行許可は`repository_runner_bindings`へ分離する。登録競争はCanonicalize、移動前安全条件、監査記録、Project Adminの認可を一つのServer Transactionで検査し、DBのGlobal Partial UQで最終的に直列化する。

#### `restore_generations`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `generation` | `bigint!` | PK、`>= 0`。初期Seedは0。 |
| `is_current` | `boolean!` | 現在世代のMarker。部分UQで同時に一件だけTRUE。 |
| `activated_at` | `timestamptz!` | 世代を有効化した時刻。 |
| `activated_by_user_id` | `text?` | FK→`users.user_id`。System復元ではNULL可。 |
| `reason_code` | `text!` | 安全な理由Codeだけ。Backup接続値や外部Resource情報を入れない。 |

Index: `UNIQUE INDEX ... WHERE is_current = true`。世代昇格は現在行のMarker更新と新世代行の作成を同一Transactionで行い、同時Restoreを一つに直列化する。Command、Result、Event、Artifact、Evidence、Checkpoint、Session、Execution／LeaseはこのTableのGenerationを参照する。

### Runner／Project BindingのServer Metadata

Runnerの登録CLI、Credential、Keychain、LaunchAgent、Process、Local Path、Worktreeは後続実装であり、初期Migrationは認可とExecution FKに必要な安全なMetadataだけを持つ。

#### `runners`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `runner_id` | `text!` | PK。登録後も維持するRunner identity。 |
| `owner_user_id` | `text!` | FK→`users.user_id`、RESTRICT。 |
| `display_name` | `text!` | Userが設定する補助名。Host名、Local Pathは持たない。 |
| `platform` | `text!` | CHECK `MACOS`。Apple Silicon／macOS 26.xの対応条件と配布方式はB-06のRelease Policyで管理し、Runner Metadataへ配布物やPrivate Keyを保存しない。 |
| `status` | `text!` | CHECK `PAUSED | AVAILABLE | OFFLINE | REVOKED`。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。状態Fence。 |
| `created_at` / `updated_at` | `timestamptz!` | 作成・更新時刻。 |

Index: `(owner_user_id, status)`。

#### `runner_bindings`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `runner_binding_id` | `text!` | PK。 |
| `project_id` | `text!` | FK→`projects.project_id`。 |
| `runner_id` | `text!` | FK→`runners.runner_id`。 |
| `status` | `text!` | CHECK `ACTIVE | REVOKED`。 |
| `changed_by_user_id` | `text?` | FK→`users.user_id`。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。 |
| `created_at` / `updated_at` | `timestamptz!` | 作成・更新時刻。 |

UQは`(project_id, runner_id)`と`(project_id, runner_binding_id)`。Projectから外されたUser／Runnerの対象Project Bindingだけを失効し、他ProjectのBindingは維持する。

#### `repository_runner_bindings`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `repository_runner_binding_id` | `text!` | PK。 |
| `project_id` | `text!` | FK→`projects.project_id`。 |
| `repository_id` | `text!` | 複合FK→`repositories(project_id, repository_id)`。 |
| `runner_id` | `text!` | FK→`runners.runner_id`。 |
| `status` | `text!` | CHECK `ALLOWED | REVOKED`。 |
| `authorized_by_user_id` | `text!` | FK→`users.user_id`。Runner Ownerの明示許可Actor。 |
| `authorized_at` | `timestamptz!` | 明示許可時刻。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。 |
| `created_at` / `updated_at` | `timestamptz!` | 作成・更新時刻。 |

UQは`(project_id, repository_id, runner_id)`。Project AdminのRepository登録とRunner Ownerの許可が両方有効でなければExecutionを開始しない。認証情報は保存しない。

#### `runner_sessions`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `runner_session_id` | `text!` | PK。再接続ごとに新しいSession ID。 |
| `runner_id` | `text!` | FK→`runners.runner_id`。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。 |
| `status` | `text!` | CHECK `CONNECTED | OFFLINE | CLOSED | INVALIDATED`。 |
| `connected_at` / `last_heartbeat_at` | `timestamptz!` | 接続・最終Heartbeat。秒数のdefaultは持たない。 |
| `closed_at` | `timestamptz?` | 終了・失効時刻。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。 |

Indexは`(runner_id, status)`と`(restore_generation, status)`。`runner_id`ごとの有効Sessionは部分Uniqueで一件にする。B-08のHeartbeat／OFFLINE／Lease値はSchemaに埋め込まない。

### Contract／Workflow

#### `requests`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `request_id` | `text!` | PK。 |
| `project_id` | `text!` | FK→`projects.project_id`。 |
| `requester_user_id` | `text!` | FK→`users.user_id`。 |
| `status` | `text!` | CHECK `REQUEST_INTAKE | CLARIFYING | CONTRACT_DRAFT | AWAITING_REQUESTER_APPROVAL | APPROVED`。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。 |
| `created_at` / `updated_at` | `timestamptz!` | 作成・更新時刻。 |
| `withdrawn_at` | `timestamptz?` | 承認前の取下げ時刻。取下げ状態を追加する場合は後続状態設計へ反映する。 |

Indexは`(project_id, status, created_at)`と`(project_id, requester_user_id, created_at)`。`PLANNING`はRequest statusへ追加せず、`task_plans.status`で表す。Requester以外には未承認Requestの存在を返さない。

#### `conversation_messages`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `conversation_message_id` | `text!` | PK。 |
| `project_id` | `text!` | 複合FK→`requests(project_id, request_id)`。 |
| `request_id` | `text!` | FKの一部。 |
| `author_user_id` | `text!` | FK→`users.user_id`。Requester／Supervisor境界で認可する。 |
| `sequence` | `bigint!` | `>= 0`。Request内の追記順。 |
| `message_kind` | `text!` | CHECK `QUESTION | ANSWER`。 |
| `body` | `text!` | RequesterとSupervisorの非公開会話。 |
| `created_at` | `timestamptz!` | append-only時刻。更新Columnなし。 |

UQは`(project_id, request_id, sequence)`。Conversationは承認後もProject公開Projectionへコピーしない。

#### `contract_roots`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `contract_root_id` | `text!` | PK。 |
| `project_id` | `text!` | FK→`projects.project_id`。 |
| `request_id` | `text!` | 複合FK→`requests(project_id, request_id)`。 |
| `requester_user_id` | `text!` | FK→`users.user_id`。 |
| `created_at` | `timestamptz!` | Root作成時刻。Rootは不変。 |

UQは`(project_id, request_id)`。Rootを再承認のたびに作り直さず、Versionを追加する。

#### `contract_versions`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `contract_version_id` | `text!` | PK。 |
| `project_id` | `text!` | FK→`projects.project_id`。 |
| `contract_root_id` | `text!` | 複合FK→`contract_roots(project_id, contract_root_id)`。 |
| `version_number` | `integer!` | `>= 1`、Root内で単調増加。 |
| `goal` | `text!` | RequestのGoal。 |
| `acceptance_criteria` | `jsonb!` | object/array CHECK。 |
| `scope` | `jsonb!` | 許可範囲、Repository参照の構造化表現。 |
| `forbidden_scope` | `jsonb!` | 禁止範囲。 |
| `constraints` | `jsonb!` | 仕様上・運用上の制約。 |
| `non_goals` | `jsonb!` | 非目標。 |
| `validation_requirements` | `jsonb!` | 必須Validationの構造化定義。 |
| `known_risks` | `jsonb!` | 既知Risk。 |
| `human_gate_conditions` | `jsonb!` | Gate条件。 |
| `evidence_refs` | `jsonb!` | 参照Evidence IDの配列。本文は複製しない。 |
| `content_digest` | `text!` | 内容Digest。 |
| `created_by_user_id` | `text?` | FK→`users.user_id`。Supervisor処理のみで作成する場合はAudit Actorで補う。 |
| `created_at` | `timestamptz!` | Version作成時刻。更新・削除なし。 |

UQは`(project_id, contract_root_id, version_number)`。各JSON列は`jsonb_typeof`を検査し、Secret／Raw output／絶対Pathを受け付けない。承認済みVersionの上書き・削除は禁止する。

#### `contract_repositories`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `contract_version_id` | `text!` | 複合FK→`contract_versions(project_id, contract_version_id)`。 |
| `repository_id` | `text!` | 複合FK→`repositories(project_id, repository_id)`。 |
| `base_branch` | `text!` | Contractが対象とする基準Branch。 |
| `base_commit_sha` | `text?` | 作成時点で既知なら保存。 |
| `scope_digest` | `text!` | Repository範囲の正規化Digest。 |

PKは`(project_id, contract_version_id, repository_id)`。Contract Versionの承認範囲とRepositoryをProject外へ参照させない。

#### `approvals`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `approval_id` | `text!` | PK。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `contract_version_id` | `text!` | 複合FK→`contract_versions(project_id, contract_version_id)`。 |
| `requester_user_id` | `text!` | FK→`users.user_id`。Requesterだけが判断する。 |
| `decision` | `text!` | CHECK `APPROVED | REJECTED | RETURNED`。 |
| `reason` | `text?` | 判断理由。秘密値を含めない。 |
| `decided_at` | `timestamptz!` | 判断時刻。 |

Approvalはappend-only。Partial UQで同じVersionの有効な`APPROVED`を一件にし、Approvalの挿入とRequestの`APPROVED`遷移を同一Transactionで行う。同時承認は一件へ収束する。

#### `task_plans`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `task_plan_id` | `text!` | PK。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `request_id` | `text!` | 複合FK→`requests(project_id, request_id)`。 |
| `approved_contract_version_id` | `text!` | 複合FK→`contract_versions(project_id, contract_version_id)`。Approval済みVersionのみ許可。 |
| `revision_number` | `integer!` | `>= 1`。再計画は新Revision。 |
| `status` | `text!` | CHECK `PLANNING | READY | SUPERSEDED`。 |
| `scope` | `jsonb!` | Plan範囲。Contract範囲の部分集合。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Plan状態Fence。 |
| `created_by_user_id` | `text?` | FK→`users.user_id`。 |
| `created_at` / `updated_at` | `timestamptz!` | 作成・更新時刻。 |

UQは`(project_id, request_id, revision_number)`。保存前に`Task range ⊆ Plan range ⊆ approved Contract range`を検査する。

#### `task_groups`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `task_group_id` | `text!` | PK。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_plan_id` | `text!` | 複合FK→`task_plans(project_id, task_plan_id)`。 |
| `contract_version_id` | `text!` | 複合FK→`contract_versions(project_id, contract_version_id)`。 |
| `status` | `text!` | CHECK `PLANNED | READY | CANCELED | COMPLETED`。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。 |
| `created_at` / `updated_at` | `timestamptz!` | 作成・更新時刻。 |

UQは`(project_id, task_group_id)`。Group全件の予約と状態更新は一つのTransactionで成功／失敗を揃える。

#### `task_group_assignments`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `task_group_assignment_id` | `text!` | PK。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_group_id` | `text!` | 複合FK→`task_groups(project_id, task_group_id)`。 |
| `assignee_user_id` | `text!` | FK→`users.user_id`。子Taskへの予約対象。 |
| `status` | `text!` | CHECK `RESERVED | RELEASED`。 |
| `reserved_at` / `released_at` | `timestamptz!` / `timestamptz?` | 予約・解放時刻。 |

Indexは`(project_id, task_group_id, status)`。ActiveなGroup AssignmentはPartial UQで一件にする。実行時のClaim／Lease／Executionは個別Taskに作り、子Taskの予約と混同しない。

#### `tasks`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `task_id` | `text!` | PK。Dashboardで表示するTaskの不変ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_plan_id` | `text!` | 複合FK→`task_plans(project_id, task_plan_id)`。 |
| `task_group_id` | `text?` | Group Taskの場合だけ複合FK→`task_groups(project_id, task_group_id)`。両列を同時にNULLにしない。 |
| `title` | `text!` | 短い表示名。空文字を拒否する。 |
| `task_kind` | `text!` | CHECK `EXPLORE | IMPLEMENT | VERIFY | EVALUATE | FINALIZE`。工程の実行を表す種別であり、表示状態ではない。 |
| `display_state` | `text!` | CHECK `READY | IN_PROGRESS | WAITING | REVIEW | CANCELING | DONE | CANCELED`。 |
| `internal_stage` | `text?` | CHECK `SUPERVISING | EXPLORING | IMPLEMENTING | VERIFYING | REVIEWING | INTEGRATING`。Taskの表示状態とは別の現在工程。 |
| `scope` | `jsonb!` | Taskの許可範囲。絶対Path、Source本文、Raw Logを含めない。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。状態と範囲の楽観更新Fence。 |
| `created_by_user_id` | `text!` | FK→`users.user_id`。Requester由来かSupervisor由来かはAuditでも追跡する。 |
| `created_at` / `updated_at` | `timestamptz!` | 作成・状態更新時刻。 |
| `completed_at` | `timestamptz?` | DONE／CANCELED確定時刻。 |

CHECKで`task_group_id`とGroup参照のProjectを一致させ、UQは`(project_id, task_id)`とする。Indexは`(project_id, display_state, created_at)`、`(project_id, task_plan_id, display_state)`。状態遷移はControllerが期待Version、操作者、現在Executionを検証した上で行い、Taskの状態をExecution Eventの複製で更新しない。

#### `task_repositories`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `repository_id` | `text!` | 複合FK→`repositories(project_id, repository_id)`。 |
| `base_branch` | `text!` | Taskが評価する基準Branch。 |
| `base_commit_sha` | `text?` | Task作成時に確定した基準Commit。 |
| `scope` | `jsonb!` | Repository内の論理範囲。絶対PathやSource本文を保存しない。 |
| `scope_digest` | `text!` | 正規化した範囲のDigest。 |

PKは`(project_id, task_id, repository_id)`。Taskは対象Repositoryを少なくとも一件持ち、Contract／Planの範囲内だけを登録する。RepositoryのProjectを跨ぐ行は複合FKで拒否する。

#### `task_dependencies`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `depends_on_task_id` | `text!` | 同じProjectの`tasks(project_id, task_id)`への自己参照。 |
| `dependency_kind` | `text!` | CHECK `FINISH_TO_START`。将来の型追加はWorkflow変更として行う。 |
| `created_by_user_id` | `text!` | FK→`users.user_id`。 |
| `created_at` | `timestamptz!` | Dependency作成時刻。 |

PKは`(project_id, task_id, depends_on_task_id)`、自己依存をCHECKで拒否する。Indexは`(project_id, depends_on_task_id)`と`(project_id, task_id)`。Cycle検査はTransaction内のWorkflow検査で行い、DBに汎用Graph表を追加しない。

#### `task_queue_entries`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `queue_entry_id` | `text!` | PK。Enqueueごとの不変履歴ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `queue_sequence` | `bigint!` | Queue内の順序番号、`>= 0`。 |
| `status` | `text!` | CHECK `QUEUED | DEQUEUED | REMOVED | INVALIDATED`。Task表示状態の正本ではない。 |
| `eligible_at` | `timestamptz!` | 受領候補になる時刻。既定の待機秒数は持たない。 |
| `enqueued_at` | `timestamptz!` | Queueへ投入した時刻。 |
| `dequeued_at` | `timestamptz?` | Claimまたは除外でQueueから外した時刻。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Queue行のFence。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。旧世代Queueを無効化する。 |

UQは`(project_id, queue_sequence)`。`status = QUEUED`のTaskはPartial UQで一件にし、Indexは`(project_id, status, eligible_at, queue_sequence)`とする。Queue sequenceとFIFOはProject内の順序とし、サービス全体のSchedulerはProject公平に候補を選ぶ。Project単位とサービス全体のRunnable／高負荷Job上限、予約安全容量、安定した拒否理由Code、再試行可能時刻はRuntime Policyで管理し、具体値をSchemaへ固定しない。Queue順、依存、Conflict、Runner枠の再確認とClaim成立を同じ受領Transactionで行う。

#### `claims`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `claim_id` | `text!` | PK。Task占有の不変ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `assignee_user_id` | `text!` | FK→`users.user_id`。Claim後のTask担当者。 |
| `runner_id` | `text!` | FK→`runners.runner_id`。再開後も同じRunnerへ固定する。 |
| `status` | `text!` | CHECK `ACTIVE | WAITING | RELEASED | COMPLETED | CANCELED | INVALIDATED`。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Claim占有Fence。 |
| `claimed_at` | `timestamptz!` | Claim成立時刻。 |
| `released_at` | `timestamptz?` | 解放・失効時刻。 |

UQは`(project_id, claim_id)`。`ACTIVE`または`WAITING`のTaskはPartial UQで一件にする。WAITINGではAssignee、Claim、Change Reservationを維持し、Leaseだけを解放する。再開は同じClaimへ新しいExecutionを作るため、ClaimとExecutionを一対一にしない。

#### `leases`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `lease_id` | `text!` | PK。実行枠の不変ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `claim_id` | `text!` | 複合FK→`claims(project_id, claim_id)`。 |
| `runner_id` | `text!` | FK→`runners.runner_id`。ClaimのRunnerと一致させる。 |
| `runner_session_id` | `text!` | FK→`runner_sessions.runner_session_id`。現在のSessionへ固定する。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。 |
| `status` | `text!` | CHECK `HELD | RELEASED | EXPIRED | INVALIDATED`。 |
| `acquired_at` / `renewed_at` | `timestamptz!` | 取得・更新時刻。 |
| `expires_at` | `timestamptz!` | 実行時に検証した期限。B-08の秒数をDEFAULTにしない。 |
| `released_at` | `timestamptz?` | 解放・失効時刻。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Lease更新Fence。 |

`HELD`のTaskはPartial UQで一件、重い実行枠はRunnerごとのPartial UQで一件にする。Heartbeat／Lease更新は単独の軽量処理としても受け付けるが、古いSession、Generation、Versionからの更新は拒否する。WAITINGへの遷移では安全停止ACKを先に確認する。

#### `executions`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `execution_id` | `text!` | PK。再開ごとに新しい不変ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `claim_id` | `text!` | 複合FK→`claims(project_id, claim_id)`。 |
| `contract_version_id` | `text!` | 複合FK→`contract_versions(project_id, contract_version_id)`。 |
| `runner_id` | `text!` | FK→`runners.runner_id`。 |
| `runner_session_id` | `text!` | FK→`runner_sessions.runner_session_id`。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。 |
| `attempt_number` | `integer!` | `>= 1`。同じClaim内の再開Attempt番号。 |
| `status` | `text!` | CHECK `STARTING | RUNNING | WAITING | SUCCEEDED | FAILED | CANCELED | INVALIDATED`。 |
| `internal_stage` | `text?` | CHECK `SUPERVISING | EXPLORING | IMPLEMENTING | VERIFYING | REVIEWING | INTEGRATING`。Executionの現在工程。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Execution状態Fence。 |
| `started_at` | `timestamptz!` | Execution作成・開始時刻。 |
| `finished_at` | `timestamptz?` | 終了・失効時刻。 |

UQは`(project_id, execution_id)`と`(project_id, claim_id, attempt_number)`。Taskの現在有効ExecutionはPartial UQで一件にする。Taskの表示状態はTaskが所有し、Execution statusは実行履歴とFencingの正本とする。`INVALIDATED` ExecutionからTask、Artifact、Evidence、Finalizerへ状態を反映しない。

#### `change_reservations`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `change_reservation_id` | `text!` | PK。未統合変更範囲の占有ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `claim_id` | `text!` | 複合FK→`claims(project_id, claim_id)`。 |
| `repository_id` | `text!` | 複合FK→`repositories(project_id, repository_id)`。 |
| `reservation_kind` | `text!` | CHECK `READ | WRITE`。 |
| `range` | `jsonb!` | 論理変更範囲と判定用Digest。絶対PathやSource本文を含めない。 |
| `base_commit_sha` | `text!` | 予約時の基準Commit。 |
| `status` | `text!` | CHECK `HELD | RELEASED | REVIEW | INVALIDATED`。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Reservation Fence。 |
| `reserved_at` / `released_at` | `timestamptz!` / `timestamptz?` | 予約・解放時刻。 |

UQは`(project_id, change_reservation_id)`。範囲重複は単純なUnique制約ではなく、同一Project／RepositoryをロックしたTransaction内でREAD／WRITEの意味を正規化して判定する。Cancel Review中は未確認の外部操作がある限り`HELD`を維持する。

#### `human_gates`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `human_gate_id` | `text!` | PK。同じGateの履歴を束ねる不変ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `execution_id` | `text?` | 対象Executionがある場合の複合FK→`executions(project_id, execution_id)`。 |
| `gate_kind` | `text!` | CHECK `REQUESTER_APPROVAL | SCOPE_CHANGE | CONFLICT_REVIEW | INTEGRATION_CONFIRMATION | OTHER`。 |
| `status` | `text!` | CHECK `OPEN | APPROVED | REJECTED | CANCELED | EXPIRED`。 |
| `reason` | `jsonb!` | 安全な待機理由と必要操作。Raw dataを含めない。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Gate状態Fence。 |
| `opened_at` / `closed_at` | `timestamptz!` / `timestamptz?` | 開始・判断時刻。 |

Open GateはTaskごとにPartial UQで一件にする。GateはTaskをWAITINGへ置く理由であり、Task状態やApprovalのCanonical Recordを兼ねない。再エスカレーションでは同じGate IDの履歴を追記するか、明示的な新Gateを作りAuditで関連づける。

#### `human_gate_decisions`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `human_gate_decision_id` | `text!` | PK。判断履歴ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `human_gate_id` | `text!` | 複合FK→`human_gates(project_id, human_gate_id)`。 |
| `decision_sequence` | `bigint!` | Gate内の追記順、`>= 0`。 |
| `decided_by_user_id` | `text!` | FK→`users.user_id`。Gateの担当権限を認可する。 |
| `choice` | `text!` | CHECK `APPROVE | REJECT | RETURN`。Cancel Reviewの二択は別Tableで扱う。 |
| `comment` | `text?` | 安全な判断理由。SecretやRaw Logを含めない。 |
| `created_at` | `timestamptz!` | append-only時刻。 |

UQは`(project_id, human_gate_id, decision_sequence)`。履歴行の更新・削除を許可せず、現在のGate status反映とDecision追記を同じTransactionで行う。

#### `blockers`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `blocker_id` | `text!` | PK。待機理由の不変ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `execution_id` | `text?` | 対象Executionがあれば複合FK。 |
| `blocker_kind` | `text!` | CHECK `DEPENDENCY | CONFLICT | APPROVAL | HUMAN_GATE | RUNNER_OFFLINE | EXTERNAL_CONFIRMATION | OTHER`。 |
| `status` | `text!` | CHECK `OPEN | RESOLVED | CANCELED`。 |
| `details` | `jsonb!` | 解除条件、表示理由、参照IDだけを保存する。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Blocker状態Fence。 |
| `created_at` / `resolved_at` | `timestamptz!` / `timestamptz?` | 作成・解消時刻。 |

Indexは`(project_id, task_id, status)`と`(project_id, status, created_at)`。BlockerはWAITING理由の履歴であり、Task状態を直接書き換える権限を持たない。

#### `cancel_reviews`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `cancel_review_id` | `text!` | PK。Cancel Review ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `execution_id` | `text?` | 無効化対象Executionの複合FK。 |
| `status` | `text!` | CHECK `OPEN | DECIDED | SUPERSEDED`。 |
| `decision` | `text?` | CHECK `KEEP_CHANGES | CANCEL`。Open時はNULL。 |
| `decided_by_user_id` | `text?` | FK→`users.user_id`。Task AssigneeまたはProject Admin。 |
| `reason` | `text?` | 判断理由。SecretやRaw dataを含めない。 |
| `created_at` / `decided_at` | `timestamptz!` / `timestamptz?` | Review開始・判断時刻。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Review Fence。 |

OpenなReviewはTaskごとにPartial UQで一件にする。`KEEP_CHANGES`は通常Workflowへ戻す提案として扱い、`CANCEL`はRemote状態確認後にのみCANCELEDへ確定する。Review中はExecutionを無効化してLeaseを解放するが、必要なChange Reservationを保持する。

### Execution／Evidence: Serverとの耐久境界

#### `command_outbox`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `command_id` | `text!` | PK。Serverが発行するCommand ID。 |
| `operation_id` | `text!` | Project内UQ。再送と外部副作用の論理操作ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `execution_id` | `text!` | 複合FK→`executions(project_id, execution_id)`。 |
| `runner_session_id` | `text!` | FK→`runner_sessions.runner_session_id`。発行先Session。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。 |
| `command_kind` | `text!` | CHECK `START | STOP | CHECKPOINT | VALIDATE | FINALIZE | RECONCILE | OTHER`。 |
| `schema_version` | `integer!` | `>= 1`。Contract／Envelopeの解釈Version。 |
| `payload_digest` | `text!` | 非空Digest。本文の代替ではなく同一内容検査に使う。 |
| `safe_parameters` | `jsonb?` | 許可済みの構造化引数だけ。Credential、Token、Raw command、絶対Pathは保存しない。 |
| `sequence` | `bigint!` | Execution内Command順、`>= 0`。 |
| `status` | `text!` | CHECK `PENDING | SENT | ACKNOWLEDGED | SUCCEEDED | FAILED | UNKNOWN | INVALIDATED`。 |
| `created_at` / `sent_at` / `acknowledged_at` | `timestamptz!` / `timestamptz?` / `timestamptz?` | Outbox作成・送信・受理時刻。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Outbox行Fence。 |

UQは`(project_id, operation_id)`と`(project_id, execution_id, sequence)`。Indexは`(project_id, status, created_at)`、`(runner_session_id, status)`、`(restore_generation, status)`。Outbox Insert、Task／Executionの受領状態更新、Claim／Lease／Reservation作成は同じ受領Transactionに含める。送信はCommit後に行い、送信前の失敗で外部副作用が発生しないようにする。

同じ`operation_id`の再送は同じ`payload_digest`と`schema_version`だけ受理し、異なるDigestは拒否してAuditへ記録する。OutboxはLocal Operation Journalを参照・更新せず、Runnerの結果をServer側のResult／Eventへ取り込む。

#### `operation_results`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `result_id` | `text!` | PK。受信Resultの不変ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `command_id` | `text!` | 複合FK→`command_outbox(project_id, command_id)`。 |
| `operation_id` | `text!` | Commandと同じOperation ID。複合参照整合性を検査する。 |
| `execution_id` | `text!` | 複合FK→`executions(project_id, execution_id)`。 |
| `runner_session_id` | `text!` | FK→`runner_sessions.runner_session_id`。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。 |
| `payload_digest` | `text!` | OutboxのDigestと一致させる。 |
| `result_status` | `text!` | CHECK `SUCCEEDED | FAILED | UNKNOWN | REJECTED`。 |
| `result_sequence` | `bigint!` | Operation内のResult順、`>= 0`。 |
| `safe_summary` | `jsonb?` | 構造化されたResult要約。Raw Log、完全Diff、Credentialは含めない。 |
| `received_at` | `timestamptz!` | Server受信時刻。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Result受理状態のFence。 |

UQは`(project_id, command_id, result_sequence)`。同一Commandの同じResultは同じDigestなら再適用せず、異なるDigestなら拒否する。旧Execution、Session、Generation、Contract Versionに紐づくResultは保存してもCanonical状態への適用を拒否し、必要な拒否EventをAuditへ追記する。

#### `execution_events`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `execution_event_id` | `text!` | PK。Execution履歴の不変Event ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `execution_id` | `text!` | 複合FK→`executions(project_id, execution_id)`。 |
| `event_sequence` | `bigint!` | Execution内の連続順、`>= 0`。 |
| `event_kind` | `text!` | CHECK `STARTED | PROGRESS | CHECKPOINTED | WAITING | RESUMED | SUCCEEDED | FAILED | INVALIDATED | OTHER`。 |
| `operation_id` | `text?` | 関連CommandのOperation ID。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。 |
| `payload_digest` | `text!` | 安全なEvent内容のDigest。 |
| `safe_summary` | `jsonb?` | 表示・追跡用の構造化要約。Raw Session／Logは含めない。 |
| `occurred_at` | `timestamptz!` | Runnerが報告した時刻。認可根拠にはしない。 |
| `received_at` | `timestamptz!` | Server受信時刻。順序検査に使う。 |

UQは`(project_id, execution_id, event_sequence)`、Indexは`(project_id, execution_id, event_sequence)`と`(project_id, event_kind, received_at)`。同じSequence／Digestの重複は無害化し、異なるDigest、逆順、未解決のGapは受理せず照合へ送る。Execution EventはAudit Eventと同一視しない。

#### `checkpoint_metadata`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `checkpoint_id` | `text!` | PK。再開に使うCheckpoint Metadata ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `execution_id` | `text!` | 複合FK→`executions(project_id, execution_id)`。 |
| `runner_id` | `text!` | FK→`runners.runner_id`。再開するRunnerを固定する。 |
| `runner_session_id` | `text!` | FK→`runner_sessions.runner_session_id`。保存時Session。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。 |
| `repository_id` | `text!` | 複合FK→`repositories(project_id, repository_id)`。 |
| `base_commit_sha` | `text!` | Checkpointの基準Commit。 |
| `branch_name` | `text!` | Branchの名前だけ。Local PathやRemote Credentialは持たない。 |
| `checkpoint_digest` | `text!` | 安全なMetadataと状態識別子のDigest。 |
| `worktree_state_digest` | `text!` | Local Worktree状態を識別するDigest。状態本文はLocalに残す。 |
| `completed_operation_sequence` | `bigint!` | Serverが確認したOperation順、`>= 0`。 |
| `status` | `text!` | CHECK `SAVED | VERIFIED | STALE | INVALIDATED`。 |
| `created_at` / `verified_at` | `timestamptz!` / `timestamptz?` | 保存・照合時刻。 |

UQは`(project_id, checkpoint_id)`。最新CheckpointはTask／ExecutionごとのPartial UQで一件にする。Checkpoint Metadataは再開条件のEnvelopeであり、完全Diff、Raw Log、Worktree本文、絶対Path、未確認Command本文を保存しない。

#### `map_versions`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `map_version_id` | `text!` | PK。Map Versionの不変ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `repository_id` | `text!` | 複合FK→`repositories(project_id, repository_id)`。 |
| `version_number` | `integer!` | Repository内で`>= 0`。初期Mapは0。 |
| `map_kind` | `text!` | CHECK `REPOSITORY_CODE_GRAPH | IMPACT`。 |
| `base_commit_sha` | `text!` | Map作成時の基準Commit。 |
| `source_digest` | `text!` | Map入力の安全な識別Digest。Source本文は保存しない。 |
| `status` | `text!` | CHECK `DRAFT | CURRENT | SUPERSEDED | STALE | INVALIDATED`。 |
| `created_by_runner_id` | `text?` | FK→`runners.runner_id`。解析実行Runnerを追跡する。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Header状態Fence。 |
| `created_at` / `updated_at` | `timestamptz!` | Header作成・更新時刻。 |

UQは`(project_id, repository_id, map_kind, version_number)`。Map Kindごとの`CURRENT`はPartial UQで一件にする。初期MigrationにはHeader、基準Commit、Version、入力Digestだけを含め、Node／Edge／Change Set／Task Impact／Analyzer結果は後続Tableへ遅らせる。

#### `artifact_metadata`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `artifact_id` | `text!` | PK。Artifact Envelopeの不変ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `execution_id` | `text?` | 作成元Executionがあれば複合FK。 |
| `artifact_kind` | `text!` | CHECK `VALIDATION | INTEGRATION | CODE_SNIPPET | DIFF_EXCERPT | LOG_EXCERPT | SCREENSHOT | OTHER`。 |
| `content_digest` | `text!` | 本文の識別Digest。本文そのものは別境界。 |
| `media_type` | `text!` | 許可された表示形式の識別子。 |
| `byte_size` | `bigint!` | `>= 0`。B-04のProject合計1 GiB、User確認済み添付1件25 MiB、構造化Artifact1件1 MiBはApplication／Storage Policyで検査し、Schema defaultへ埋め込まない。 |
| `scan_status` | `text!` | CHECK `UNSCANNED | PASSED | DETECTED | FAILED | QUARANTINED`。 |
| `publication_scope` | `text!` | CHECK `PRIVATE | REQUESTER_ONLY | PROJECT_READERS`。 |
| `body_state` | `text!` | CHECK `NOT_STORED | ATTACHED | DELETED`。実体所在の絶対Pathは持たない。 |
| `created_by_user_id` | `text?` | FK→`users.user_id`。Runner作成はAudit Actorで補う。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。 |
| `version` | `integer!` | `DEFAULT 0`、`>= 0`。Scan／Publication状態Fence。 |
| `created_at` / `updated_at` | `timestamptz!` | Metadata作成・状態更新時刻。 |
| `published_at` | `timestamptz?` | 明示共有後の時刻。 |

UQは`(project_id, artifact_id)`、Indexは`(project_id, task_id, created_at)`、`(project_id, scan_status, created_at)`。`scan_status = PASSED`でないArtifactを公開・完了判定・外部送信へ使わない。Artifact本文／Volume／Object Storage、Retention、Deletion、Encryptionの実装は後続であり、B-04のQuota、Lifecycle、AES-256-GCM、鍵管理、Backup PolicyはApplication／Storage境界で適用し、初期SchemaのDefault／CHECKへ埋め込まない。

#### `evidence`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `evidence_id` | `text!` | PK。検証・統合Evidenceの不変ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。 |
| `task_id` | `text!` | 複合FK→`tasks(project_id, task_id)`。 |
| `execution_id` | `text?` | 作成元Executionがあれば複合FK。 |
| `contract_version_id` | `text?` | 評価対象Contractがあれば複合FK→`contract_versions`。 |
| `artifact_id` | `text?` | Artifactを参照する場合の複合FK→`artifact_metadata`。 |
| `map_version_id` | `text?` | Mapを参照する場合の複合FK→`map_versions`。 |
| `evidence_kind` | `text!` | CHECK `VALIDATION | VERIFIED_IMPACT | INTEGRATION | RECONCILIATION | CONFLICT | CHECKPOINT | OTHER`。 |
| `source_kind` | `text!` | CHECK `SERVER | RUNNER | HUMAN | PROVIDER`。 |
| `content_digest` | `text!` | 構造化EnvelopeのDigest。Raw本文の保存を意味しない。 |
| `safe_summary` | `jsonb!` | 結果、対象、基準Commit、識別子、Validationだけ。Secret／Raw Log／完全Diffを含めない。 |
| `status` | `text!` | CHECK `DRAFT | CONFIRMED | REJECTED | SUPERSEDED`。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。 |
| `created_by_user_id` | `text?` | FK→`users.user_id`。Runner／SystemはAudit Actorで補う。 |
| `created_at` | `timestamptz!` | Evidence作成時刻。Confirmed後の上書きなし。 |

UQは`(project_id, evidence_id)`。Indexは`(project_id, task_id, evidence_kind, created_at)`と`(project_id, status)`。Evidenceは必要なMetadata／構造化ResultをEnvelopeとして保持し、Artifact本文・Map詳細・Runner Journalを二重管理しない。Remote統合のDONE判定は`CONFIRMED` Evidenceがなければ成立しない。

#### `audit_events`

| Column | Type / NULL | Constraint / 用途 |
| --- | --- | --- |
| `audit_event_id` | `text!` | PK。監査Eventの不変ID。 |
| `project_id` | `text!` | 複合FKの共通Scope。Global操作は対象Projectがある場合だけProjectへ束ねる。 |
| `sequence` | `bigint!` | Project内追記順、`>= 0`。 |
| `actor_kind` | `text!` | CHECK `USER | RUNNER | SYSTEM | PROVIDER`。 |
| `actor_id` | `text?` | User／Runner／Providerの安全な識別子。TokenやCredentialではない。 |
| `subject_kind` | `text!` | CHECK `PROJECT | REQUEST | CONTRACT | TASK | EXECUTION | COMMAND | ARTIFACT | MAP | RUNNER | MEMBERSHIP | OTHER`。 |
| `subject_id` | `text!` | 対象RecordのID。存在確認はProject scope内で行う。 |
| `task_id` / `execution_id` | `text?` | 関連Task／Executionの複合FK。 |
| `operation_id` | `text?` | 関連Operationの識別子。汎用Operations Tableは作らない。 |
| `event_kind` | `text!` | CHECK `AUTHORIZATION_DENIED | CREDENTIAL_REVOKED | GIT_OPERATION | ARTIFACT_SHARED | CANCEL | STATE_CHANGE | RECONCILIATION | OTHER`。 |
| `outcome` | `text!` | CHECK `ACCEPTED | REJECTED | FAILED | UNKNOWN`。 |
| `payload_digest` | `text!` | 監査対象内容のDigest。Raw Payloadを保存しない。 |
| `safe_metadata` | `jsonb?` | 検索・説明に必要な構造化Metadataだけ。 |
| `restore_generation` | `bigint!` | FK→`restore_generations.generation`。 |
| `created_at` | `timestamptz!` | 追記時刻。 |

UQは`(project_id, sequence)`、Indexは`(project_id, subject_kind, subject_id, created_at)`、`(project_id, event_kind, created_at)`。Auditはappend-onlyで、通常のUpdate／Delete APIを持たない。Execution Event、Result、Artifact Metadataの変更をAuditへ複製する場合も、両者のCanonical ownerを置き換えない。

## 後続へ遅らせるTableと実体

初期Migrationの対象を増やして境界を曖昧にしない。次の項目は要件上必要だが、今回の初期業務Tableの正本には含めない。後続Taskは、対応する受入条件、Project複合参照、Restore Generation、Operation／Evidenceの境界を確認してから個別に追加する。

| 後続項目 | 所有領域／理由 | 初期Migrationへ入れない理由 |
| --- | --- | --- |
| Project Role詳細、Permission、Invite／Invite Code、Provider／Adapter許可 | Core／Project Access（AWOP-02、09） | `memberships.role_key`は初期標準Roleの参照だけとし、B-02の廃止方針を適用する。Invite配送、Provider Accountの詳細は未承認のまま固定しない。Token／確認Code本文は保存しない。 |
| Browser Session、UI Read Model、Session Cookie | Interface／Session境界（AWOP-02、09） | Restore時の失効対象はGeneration比較とAdapter境界で扱い、Session秘密値を業務Tableへ持ち込まない。 |
| Local Operation Journal、Command本文、Runner process／Worktree／Credential／Keychain | Local Runner（AWOP-05） | Localだけが持つ正本。Server Outbox／Result／Eventと統合せず、Local Path、Raw Log、完全Diffを送信しない。 |
| Artifact Body、Preview Blob、Artifact Volume／Object Storage参照、Retention／Deletion／Encryption設定 | Artifact Storage（AWOP-09-08、B-04） | B-04承認値をApplication／Storage Policyへ渡す。Project合計1 GiB、添付1件25 MiB、構造化Artifact1件1 MiB、添付の0〜60日保持・60〜90日猶予・90日目削除、Metadata／lifecycle AuditのProject存続中保持、AES-256-GCM、Version付き鍵、Backup暗号化を適用するが、Blob、絶対Path、外部URL、暗号鍵、IVを初期Schemaへ保存しない。 |
| Map Node、Edge、Change Set、Task Impact、Analyzer／Map更新詳細 | Map（AWOP-08） | 初期はMap Version Headerだけ。Source本文、絶対Path、汎用Graph構造、Analyzerの実装・Versionを設計決定しない。 |
| Recovery Run、Backup Manifest、DB／Artifact照合詳細、External Backup Destination | Recovery／Deployment（AWOP-10、B-07） | `restore_generations`を正本にし、復元前Recordの失効Fenceだけを初期へ含める。B-04 Revision 2の12時間ごと、RPO最大12時間、同じ整合点、直近5回の成功世代、削除記録再適用、既存Application側AES-256-GCM Backup送信前暗号化と、B-07で承認したKAGOYA・Porkbun・Amazon S3 Standard東京の構成境界を後続Recoveryへ反映する。VPS、Domain、外部Backup先、契約先、支払情報、Credential、外部Resourceの実体は初期Schemaへ定義・保存しない。B-07の承認はResource作成、契約、Upload、外部設定変更の許可を含まない。 |
| Release、Commit／Push／Draft PR設定、Remote Integration詳細 | Finalizer／Provider（AWOP-04、09、B-05） | Evidence Envelopeで統合確認の参照を持つ。B-05承認値（通常Projectは三操作OFF、Demo Projectは三操作ON、三設定は独立、OFFでも同じFinalizerを手動実行可能）は後続のProject設定Policyへ渡すが、Release物理SchemaとRemote詳細は初期Migrationへ入れない。Git CredentialはLocalだけに置く。 |
| Runner Distribution、Signing、Update Channel、Pairing Code／Device Credential | Runner（AWOP-05、B-06） | `runners`とBinding／SessionはServer認可に必要なMetadataだけ。B-06承認済みの同一Origin入口、Apple Silicon／macOS 26.x向けVersion付きZIP、固定Node.js 24、checksum、署名・notarization確認、User scopeの配布Lifecycleは後続実装へ反映するが、配布物、Private Key、署名・Uploadの実体はSchemaへ保存しない。 |
| Heartbeat／OFFLINE／Lease／Stop猶予のPolicy、Queue／Retry／Timeout既定値 | Runner／Workflow（B-08） | Timestampと`expires_at`の実値はRuntimeで検証するが、秒数、DEFAULT、Retention、Retry上限をSchemaに埋め込まない。 |
| 汎用`tenants`、汎用`versions`、汎用`operations`、汎用Event／Graph／Policy基盤 | なし（作らない） | Project、Record Version、Operation identity、Domain Eventの責務を迂回し、Data isolation／Replay Fenceを弱めるため追加しない。 |

`artifact_metadata.body_state = ATTACHED`は、後続の承認済みArtifact storageへ同じ`artifact_id`を関連づけられることを示すだけであり、今回のMigrationがBlob、絶対Path、外部URLを作成することを意味しない。`map_versions`も同様にHeaderだけを正本とする。

## Cross-table invariantsとTransaction境界

### Scope、認可、Version

1. **Project複合参照:** Project所有の親は`(project_id, own_id)`を一意にし、子は同じProjectの複合FKを使う。`repository_id`、`task_id`、`execution_id`、`artifact_id`だけを受け取ってProjectを後から付け足すAPIは作らない。Runner／UserのようなGlobal RecordはProject FKを持たないが、Runner Binding、Membership、対象Record、要求Userを同じ認可Contextで検査する。
2. **認可の順序:** Requester／Membership／Project Role／Runner Owner／対象RecordのProjectをServerで解決する。Clientが送ったProject ID、Task ID、Runner ID、Operation IDは認可の根拠ではない。権限拒否時は他ProjectのRecord存在を返さない。
3. **Optimistic Version:** `version`を持つMutable Tableは`UPDATE ... WHERE id AND version = expected`相当で更新し、成功時だけ`version + 1`とAuditを同一Transactionで確定する。Stale Version、異なるProject、失効Membership、旧Executionからの更新は0件更新として拒否する。
4. **Append-only Record:** Contract Version、Approval、Conversation、Decision、Execution Event、Evidence、Auditは既存行を上書きしない。修正・再提出・再開は新しいVersion／履歴／Executionを作り、現在のCanonical RecordをTransaction内で指し替える。

### Repository ownershipとAdmission

1. **Service-wide ownership:** Repository登録時はCanonical IdentityをBranch、表示名、SSH／HTTPS aliasから独立して正規化し、ACTIVEな`repositories.normalized_identifier`のGlobal Partial UQをTransactionの最終Fenceとする。同じIdentityの同時登録は一つだけを成功させ、競合した応答、Auditの公開範囲、検索結果から他ProjectのID、名前、Member、Task、登録者を推測できないようにする。
2. **Safe move:** RepositoryのProject移動は直接再割当を行わない。対象Projectの実行中Task、Claim、Lease、Change Reservation、Runner Binding、未確認の外部Git操作を解消し、監査可能なunregisterをCommitしてから新Projectへのregisterを行う。途中失敗で旧所有と新所有の両方をActiveにしない。
3. **Project-local workflow:** Conflict、依存、FIFO、Change Reservationの意味比較は同じProject内に限定する。異なるProjectのTask、Repository、Data Model、Queueは比較・探索せず、別Canonical IdentityのForkは同じProjectまたは別Projectへ独立したRepositoryとして所属でき、同じProjectに属する場合だけRepository横断の対象に含める。
4. **Bounded admission:** Runnable Queueと高負荷Job Queueの投入、受領、Claim、Lease、ReservationはProject単位とサービス全体の上限を同じTransactionで検査し、超過時に部分状態をCommitしない。拒否は安定した理由Codeと再試行可能時刻を返す。Heartbeat、Cancel、Lease失効、safe stop、Execution Result／Report受領は予約容量または分離Queueで高負荷処理より先に受理する。
5. **Fair selection:** Service-wide SchedulerはProjectごとの候補を公平に選び、一つのProjectの高負荷が別Projectを飢餓状態にしない。Project内のFIFO、依存、Conflict、Change Reservationは既存のWorkflow Transactionで維持する。Productionの上限、同時実行数、予約容量、待機・再試行値はB-09を承認するまで固定しない。

### Contract、Plan、Task、Execution

1. Contract RootとRequestは同一Projectの複合FKで結び、Contract VersionはRoot内の単調な`version_number`を持つ。RequesterのApprovalは特定の`contract_version_id`へだけ付与され、Approval InsertとRequestの`APPROVED`遷移を同じTransactionで行う。別VersionのApprovalを流用しない。
2. Task Plan作成時に、対象Request、承認済みContract Version、Repository、Project Membershipをロックして範囲を正規化する。Planの`scope`は承認済みContractの範囲内、Taskの`scope`と`task_repositories.scope`はPlanの範囲内であることを保存前に検査する。範囲を拡張する場合は新Contract Versionと再承認へ戻す。
3. Task Groupの全子Task Assignment／Reservationは、Group状態遷移、Queue投入、必要な最初のClaim／Lease／Executionと同一の受領Transactionで確定する。一部TaskだけのClaim、Lease、Reservation、OutboxがCommitされる状態を許可しない。
4. 単一Taskの受領は、Queue順、依存、Membership、Runner Binding、Repository許可、Conflict／Change Reservation、Task Version、Map Version、Restore Generationをロック順序付きで再確認してから、Claim、Lease、Change Reservation、Execution、Taskの`IN_PROGRESS`、Command Outboxを一つのTransactionで作成する。外部Runner送信はCommit後である。
5. Taskは有効Claimと有効Executionを各一件までにする。WAITINGではTaskをWAITING、Executionを安全停止後に`WAITING`または`INVALIDATED`へ、Leaseを解放、Claim／Reservationを維持する。Resumeは現行条件を再確認し、新しいExecution ID／Attemptと新しいRunner SessionのLeaseを作る。旧Execution／SessionからのResultは適用しない。

### Operation、Outbox、Result、Event

1. **Identity:** Operationは`command_outbox.operation_id`と`payload_digest`、`schema_version`、対象Execution／Session／Generationの組で識別する。汎用Operation Tableを作らない。Operation IDの再利用で別Task／Project／Generationへ副作用を広げない。
2. **Same／Different:** 同じProject、Operation ID、Digest、Schema Versionの再送は既存Resultを返して副作用を増やさない。同じIDでDigest、Schema Version、対象Execution、Generationのいずれかが違えばRejectし、状態へ適用せずAuditへ記録する。
3. **Ordering:** CommandはExecution内のSequenceで発行し、Result／EventはSequenceとDigestを検査する。同一Sequenceの同一DigestはIdempotent、異なるDigestは拒否、逆順や未解決Gapは受理保留として照合へ送る。ResultとEventを受信しただけでTaskを前進させず、Canonical Execution／Task状態を期待Version付きで更新する。
4. **Boundary:** Server Outboxは送信Intentの正本、Server Result／Eventは受理履歴の正本、Local JournalはRunner実行の正本である。ServerがLocal Journalを更新したり、Local RunnerがServer Task状態を直接書き換えたりしない。
5. **External side effects:** DB Transactionは外部Runner、Git、Provider、Artifact storage、通知サービスの副作用を含めない。OutboxをCommitしてから外部へ送信し、Result／Reconcile Evidenceが確認できるまでSuccess／DONE／Remote統合済みへ進めない。

### Restore Generationと失効

`restore_generations`の現行行切替、復元理由、復元Actor、失効対象の選択は一つのRecovery境界で直列化する。新しいGenerationを作成してCurrent Markerを切り替えた後、旧GenerationのRunner Session、Execution、Lease、未完了Command、Result適用、Artifact／Evidence更新を拒否する。対象TaskはWAITINGまたは安全側の状態へ再評価し、Resumeは新Session／新Executionで行う。DB、Artifact実体、Remoteの復元／照合は分散Transactionとみなし、Recovery Run（後続）のEvidenceで各段階を記録する。

### Reservation、Gate、Artifact、Audit

- Change Reservationの重複判定は、Project／Repository単位のロック、正規化された論理範囲、READ／WRITE意味を同じTransactionで用いる。単純な`UNIQUE(range)`で代替しない。
- Human Gateを開くときはTaskをWAITINGへ置き、Gate条件と担当者候補を同じTransactionで保存する。Decision追記とGate状態更新を分けず、Gateの選択肢を別のTask状態として複製しない。
- Artifactは受信前にLocal RunnerでScanし、Serverでは`PASSED`のMetadataだけを共有・完了条件に使う。`UNSCANNED`、`DETECTED`、`FAILED`、`QUARANTINED`は公開しない。明示的なPublication Scope変更とAuditが必要である。
- Audit Eventは、認可拒否、Credential失効、Git操作、Artifact共有、Cancel、Restore／Reconcileを追記する。Audit自身のUQ／Sequence／Generationを壊す更新・削除を業務APIに実装しない。

## Publication／Security invariants

1. **未承認Request:** RequestとConversationはRequesterと許可されたSupervisorの非公開範囲に限る。Approval前にProjectの他Member、別Project User、Dashboard Read ModelへRequestの存在、本文、Contract Draft、Conversationを公開しない。Requester自身の登録操作もMembership／Project scopeを通す。
2. **承認後の公開:** Approved Contract、Plan、Task、Runner Metadata、Evidence、`PASSED` Artifactは、対象ProjectのActive MembershipとRecordごとの公開Scopeを満たす利用者だけが参照できる。Requester限定ArtifactはProject Readersへ自動昇格しない。
3. **Serverへ送らないData:** Token、Credential、Keychain、Session Cookie、Local Path、Host名、Worktree、Raw Log、完全Diff、未加工Session、Source本文は初期TableのColumn、JSON、Digestの原文、Audit、Error messageへ入れない。Digestは漏洩しない入力境界で計算し、Digestだけから秘密を復元できる設計にしない。
4. **存在漏洩防止:** Cross-Project FK違反、認可拒否、旧Generation、未承認Artifact、存在しないOperationのエラーは、対象が別Projectに存在するかを区別して返さない。Serverの検索、UQ違反、Audit詳細、API statusを同じ規則で検査する。
5. **Actorと公開範囲:** System／Runner／Provider起点のActorは安全な識別子と`actor_kind`へ限定する。UserのMembershipが失効した後のCommand、Artifact Share、Gate Decision、Cancel Reviewを受け付けない。公開状態を変更したActor、対象、Generation、Operation、DigestをAuditへ残す。
6. **Runner配布のRelease metadata:** B-06の正式配布入口、対応環境、Version付きZIP、checksum、署名・notarization確認、install・更新・uninstallの手順は要件とRunbookで管理し、初期業務TableへPrivate Key、配布物本文、Download用Secret、Local Pathを保存しない。実署名、notarization、Upload、Keychain、LaunchAgent操作は後続Ticketの明示承認とEvidenceを必要とする。
7. **Repository registration errors:** Canonical Identityの重複、別Projectへの直接再割当、移動前安全条件の未充足は同じ安全な拒否形式で扱い、既存所有ProjectのMetadata、Member、Task、登録者を返さない。登録成功、unregister、再登録のAuditはProject scopeを越える秘密やRaw Dataを含めず、監査に必要な安全な理由Codeだけを記録する。

## Negative test policy

初期Schemaの受入Testは、正常系のInsert／Selectだけでなく、次の拒否条件を必ず含める。DB制約で検査できるものはIntegration Testで、Scope・Replay・順序・外部境界で検査するものはController／Runner契約Testで確認する。テストFixtureにSecret、Credential、Token、Raw Log、完全Diff、絶対Pathを入れない。

| Test group | 拒否・安全側の条件 | 対象Table／Boundary |
| --- | --- | --- |
| Project scope | Project AのParentにProject BのChildを挿入、IDだけを指定、他ProjectのIDを検索 | Core、Contract、Task、Execution、Artifact、Map、Auditの複合FK／認可 |
| Identity／Version | 同じGitHub numeric IDのUser二重作成、負のIdentity／Version／Generation、Stale Version更新、失効Membershipの更新 | `users`、各`version`、`restore_generations`、Membership認可 |
| Repository ownership | 同じCanonical IdentityのProject横断登録、Branch／表示名／SSH／HTTPS aliasによる回避、登録競争の他Project情報漏洩、Task／Claim／Lease／Reservation／Binding／未確認Git操作を残した直接移動 | `repositories`のGlobal Partial UQ、登録Transaction、unregister／register安全Gate、Audit／Error境界 |
| Restore fence | 旧GenerationのSession、Execution、Lease、Command、Result、Event、Checkpoint、Artifact、Evidence更新、旧Current Markerの二重化 | 全Envelope、Recovery境界 |
| Request／Contract | Requester以外のApproval、Approval対象と異なるContract Version、Immutable Contract／Conversation／Approval／DecisionのUpdate／Delete | Request、Conversation、Contract、Approval、Gate |
| Scope containment | Task rangeがPlan外、Plan rangeが承認Contract外、別Repository／別ProjectのTask Repository、Cycle Dependency | Plan、Task、`task_repositories`、`task_dependencies` |
| Queue／Group | Queueの二重Active、Queue順を無視した受領、Group Assignmentの一部だけ作成、Groupの一部だけClaim／Lease／Reservation／Outbox | Queue、Group、Claim、Lease、Reservation、Outboxの受領Transaction |
| Admission／fairness | Projectまたはサービス全体のQueue／Job上限超過、上限時の部分Commit、不安定な拒否理由、Heartbeat／Cancel／Result受領の高負荷処理による飢餓、Project公平性の欠落 | Queue Admission、予約容量、Scheduler、Reason／Retry metadata、Result／Report境界 |
| Claim／Lease／Execution | 同一Taskの有効Claim／Execution二重化、Runnerの重いExecution二重化、Claimなし／Leaseなし／Runner BindingなしのCommand、WAITING中Lease再利用、旧ExecutionのResume | Claim、Lease、Execution、Runner Session、Task |
| Reservation | 同一Project／Repositoryの重なるREAD／WRITE範囲、異なるProjectの同名範囲、Cancel Review中の早すぎる解放 | Change Reservationのロック付き重複判定 |
| Gate／Cancel | Gate選択肢外、別UserのDecision、Open Gate二重化、Cancel Reviewの二重判断、Remote未確認のCANCELED確定 | Human Gate／Decision、Cancel Review、Task |
| Operation replay | 同じOperation ID／同じDigestの再送で二重副作用、同じID／異なるDigest、Schema Version差、別Execution／Generationの再利用 | Outbox、Result、Execution Event、Audit |
| Result／Event order | 同じSequence／Digest以外の重複、逆順、Gap、旧Session／Generation、Invalidated ExecutionのResult／Event、Task状態の二重反映 | Result、Event、Execution Controller |
| Checkpoint／Map | 別Repository／基準Commit不一致、古いMap Version、絶対Path／Source本文を含むMetadata、旧Checkpointからの無条件Resume | Checkpoint、Map Header、Resume境界 |
| Artifact／Evidence | Scan前・検出・検査失敗Artifactの共有、Project不一致、Requester限定の越境閲覧、EvidenceなしRemote統合、本文／Raw LogのServer送信 | Artifact Metadata、Evidence、Publication／Storage境界 |
| Audit／Error | AuditのUpdate／Delete、Project外Subject、拒否時のRecord存在漏洩、Error／AuditへのSecret／Raw Payload | Audit、API認可境界 |
| Restore／partial failure | DBだけ／Artifactだけ／Remoteだけ復元成功としてDONEにする、Generation切替途中の新規受領、Reconcile未確認の外部書込 | Restore Generation、Recovery後続、Outbox／Evidence |

Testは、同時実行（同一Task受領、Group受領、Reservation重複、Current Generation切替）と再起動・通信断（Outbox送信前後、Result重複／逆順、Runner再接続）を含める。Timing値はTestの設定で与えるだけで、SchemaのDEFAULT／CHECKへ固定しない。

## B-01〜B-09の扱い

`requirements/13-decisions.md`および`implementation-tasks/13-decisions/open-decisions.md`で、B-01〜B-07はAPPROVED、B-08とB-09はOPENである。本ADRでは、承認済みB-03〜B-07の値を初期業務Tableの不要なColumnやSchema Defaultへ変換せず、対応する後続実装のPolicy境界へ反映する。B-08の未承認値、B-09の負荷上限・同時実行数・予約容量・待機／再試行値、またはB-07の外部Resource操作をDefault、CHECK、Retention、Encryption、外部接続、Runner timingへ変換しない。

| Decision | 状態 | 本ADRでの扱い |
| --- | --- | --- |
| B-01 Branding／Domain | APPROVED | Project／Userの表示Metadataだけを持ち、Domain／Brandingの値をSchemaへ固定しない。 |
| B-02 Capability廃止 | APPROVED | Membershipの標準Role参照だけを持ち、Capabilityまたは技術領域のTable／Seedを作らない。 |
| B-03 Cancel retry／UI | APPROVED | Cancel済みTaskを持つRunnerの再接続後ローカル整理だけに、直後1回、失敗時5秒間隔で3回（合計4 attempt）、整理中・上限後`PAUSED`、上限後`CANCEL_CLEANUP_FAILED`、手動再試行、全段階完了後だけ`AVAILABLE`を適用する。Cancel ReviewのRemote操作、Worktree自動削除、Task retry、新しいCheckpoint・Test・Diff作成はこの後処理へ含めない。 |
| B-04 Artifact limit／Retention／Deletion／Encryption／Backup | APPROVED | Artifact MetadataのDigest、Size、Scan、Publicationを維持し、Project合計1 GiB、添付1件25 MiB、構造化Artifact1件1 MiB、添付Lifecycle、Metadata／lifecycle Audit保持、添付AES-256-GCM、既存Application側AES-256-GCM Backup送信前暗号化、S3 SSE-S3、12時間ごと・RPO最大12時間・直近5成功世代・削除記録再適用を後続Policyへ反映する。本文、鍵、IV、外部Backup先は初期Schemaへ保存しない。Backup専用鍵のProduction runtime sourceはVPS上のRepository外Secret file `/etc/awop/secrets/backup-encryption-key.json`とし、DB Schemaへ鍵やSecret file内容を追加しない。 |
| B-05 Auto Commit／Push／Draft PR default | APPROVED | 通常Projectは三操作OFF、Demo Projectは三操作ONとし、三設定を独立して保持する。OFFでも同じFinalizerを手動実行でき、自動／手動でSnapshot照合、Operation ID、再送、Audit、安全停止を共通利用し、Commit完了後だけPush、Push完了後だけDraft PRを許可する。初期MigrationではProject設定の物理Column、Remote設定、Release Tableを作らない。 |
| B-06 Runner distribution／Signing | APPROVED | Runner identity／Binding／Session Metadataだけを初期Schemaへ持つ。正式入口、Apple Silicon／macOS 26.x、Version付きZIP、固定VersionのNode.js 24 runtime、checksum、Developer ID署名、Apple notarization成功、User scope lifecycle、LaunchAgent、Pairing、安全停止は後続PolicyとRunbookへ反映する。Private Key、配布物本文、外部Upload情報は保存しない。 |
| B-07 VPS／Domain／External Backup | APPROVED | KAGOYA CLOUD VPS Ubuntu Server 24.04 LTSの2 GB初期構成、Porkbunの`awop.app`登録条件、Amazon S3 Standard東京（`ap-northeast-1`）のBlock Public Access・SSE-S3・TLS・最小権限IAM・既存Application側AES-256-GCM送信前暗号化境界を後続Policyへ渡す。`restore_generations`で世代Fenceだけを持ち、VPS、Domain、S3 Bucket、IAM Credential、契約・支払情報などの外部Resource実体は作らない。B-07承認とは別に、契約、Resource作成、Upload、外部設定変更へ対象・Data・費用・副作用の明示承認を要する。 |
| B-08 Heartbeat／Offline／Lease／Stop timing | OPEN | Timestamp、Runtime検証済み`expires_at`、状態だけ。秒数、Retry、猶予、Lease期限のDEFAULTは持たない。 |
| B-09 Project／Service admission、Reservation、Fairness、Production capacity | OPEN | Project単位とサービス全体のBounded Queue／Job、予約安全容量、Reason／Retry metadata、Project公平Schedulerの契約だけを持つ。具体的な上限、同時実行数、待機・再試行値、合否閾値はAWOP-10-08の2 GB／4 GB実測後に承認し、SchemaのDEFAULT／CHECKへ入れない。 |

B-01〜B-09のDecisionが承認された後にSchemaへ影響する場合は、対応Ticket、Migration、Negative Test、ADR更新を同じ変更範囲で行う。Decision LedgerをSummaryだけで上書きしない。

## 初期Migrationの実装順と外部制約

このTaskでは`prisma/schema.prisma`、Migration、Package、Test、Ticket、READMEを変更しない。次の順序を、後続の実装TaskとCoordinatorの統合順の基準とする。

1. **Baseline／Generation:** PostgreSQL datasourceのBaselineを確認し、`users`、`projects`、`restore_generations`を作る。Generation 0 Seed、Current Marker、非負CHECKを同じMigrationで定義する。
2. **Core Access:** `memberships`、`repositories`、`runners`、`runner_bindings`、`repository_runner_bindings`、`runner_sessions`を複合FK／Global FKの境界どおりに作る。RepositoryのCanonical IdentityはACTIVE行のGlobal Partial UQと登録／unregister安全Gateを含める。Project作成・Creator Membership・Auditは一つのDomain Transactionで扱う。
3. **Request／Contract:** `requests`、Conversation、Contract Root／Version、Repository refs、Approvalを作る。Immutable／Approval対象の制約とRequester-only認可を先にTestする。
4. **Plan／Workflow:** Plan、Group、Task、Dependency、Queue、Claim、Lease、Execution、Reservation、Gate、Blocker、Cancel Reviewを依存順に作る。Queue／JobのProject・サービス全体Admissionと安全処理の予約容量、Project公平SchedulerはRuntime Policyとして接続し、具体的なProduction値をSchemaへ固定しない。受領TransactionとWAITING／ResumeのFenceを先にTestする。
5. **Server boundary:** Command Outbox、Result、Execution Event、Checkpoint Metadata、Map Header、Artifact Metadata、Evidence、Auditを作る。Operation／Digest／Sequence／GenerationのIntegration Testを追加する。
6. **Forward-only migration:** 初回導入後も、承認済み既存RecordをHard Delete／広いCascadeで破壊しない。Table追加、状態追加、Index変更はCoordinatorが依存Task、既存Data、Rolloutと照合してから行う。今回のADRはMigration実行を含まない。

DB TransactionはServerの耐久RecordのAtomicityだけを保証する。Runner、Git、Provider、Artifact Volume、外部Backupの副作用はOutbox／Result／Reconcile Evidenceを通じて段階的に確認する。B-07でProvider、Domain、Backup製品の選択条件を承認しても、外部サービス接続、契約、Resource作成、Backup Upload、Push、Deployは本ADRの実行範囲外であり、別途明示承認を要する。

## Scope、Validation、未確認事項、次のSchema Action

### このADRで確定候補とした範囲

- 初期TableのCanonical owner、Project isolation root、Composite FK、Record Version、Global Restore Generationを統一した。
- RequestからContract／Approval、Plan／Task、Claim／Lease／Execution、Command／Result／Event、Artifact／Evidence／AuditまでのServer耐久Metadataを定義した。
- Server Command OutboxとLocal Operation Journal、Execution EventとAudit Event、Artifact MetadataとArtifact Body、Map HeaderとMap詳細を分離した。
- Project scope、Immutable／append-only、Replay／Digest／Sequence、Restore fence、Publication／Scan、外部副作用のTransaction境界とNegative Test方針を固定した。

### Validationで確認するもの

- `npm run check:decisions`でB-03〜B-07の承認値・Decision Hash・最新履歴の一致と、B-08・B-09がOPENのままであること。B-09はAWOP-10-08の2 GB／4 GB実測とProduction判定Gateを参照し、推測値を承認済み値として扱わない。B-07の承認は契約、Resource作成、支払情報登録、Credential発行、Backup Data Upload、外部設定変更の実行許可を含まない。B-06の承認も実署名、notarization送信、Upload、実Keychain／LaunchAgent操作の実行許可を含まない。
- 本ADRと受入済みCore／Workflow／Execution・Evidence Summary、requirements 01〜10／13、関連Ticket、`src/shared/contracts.ts`のOperation／Envelope項目が相互に矛盾しないこと。
- `git diff --check`相当でMarkdownの空白・構文上の異常がないこと。今回のTaskではSchema実装がないため、Prisma Generate／Migration／DB Integration Testは実行対象外とする。

### 未確認事項

- 既存の共有ContractにあるExecution／Command／Result／Eventの全状態名と、DBで採用するCHECK値の最終対応表は、実装前にAWOP-01-04のCoordinator Reviewで確認する。
- `actor_id`のUser／Runner／Provider参照を単一Polymorphic FKへするか、Domain別のnullable FKへ分けるかは、Audit実装Taskで決める。ただしProject scopeとSecret非記録は変えない。
- `task_group_assignments`と個別TaskのClaimを同時に作る具体的なロック順、Reservation範囲の正規化形式、Map HeaderのCURRENT切替は、後続Integration Testで確定する。
- Artifact Metadataの`body_state = ATTACHED`から承認済みStorageへ結ぶ最小参照は、B-04のPolicy（Quota、Lifecycle、AES-256-GCM、鍵管理、Backup）を満たす後続AWOP-09-08で追加する。
- Restore Generation切替とRecovery Run／Artifact／Remote照合の運用手順は、AWOP-10の後続Taskで具体化する。

### 次のSchema Action

1. Coordinatorが本ADRと3つの受入済みSummaryのTable境界、Acceptance、未承認B項目をReviewし、矛盾を指摘する。
2. Review後に、後続WorkerがPrismaモデル、複合FK／Partial UQ／Check、Forward Migrationを小さい単位で実装する。
3. Core／Workflow／Execution・Evidenceの各実装に、Project越境、Stale Version、旧Generation、Replay Digest、Group atomicity、Artifact Scan、Audit append-onlyのNegative Testを追加する。
4. AWOP-10のRecovery設計が決まった後、Restore Generation invalidationとReconcile EvidenceをDB／Artifact／Remoteの段階的な検証へ接続する。

## Evidenceと設計理由

このADRの設計根拠は、正本のRequirements／Ticketと、Coordinatorが受入済みとした次のSummaryを突き合わせたものとする。Summaryだけを仕様の代わりに使わず、差異があればCoordinator Reviewへ返す。

- `requirements/01-overview.md`: Control Server／Local Runnerの責務、Server MetadataとLocal raw dataの境界。
- `requirements/02-project-access.md`: Projectを最上位Data isolation rootとする認可、Membership、Repository、Runner Binding。
- `requirements/03-request-contract.md`: Request／private Conversation、Immutable Contract Version、Approval、Plan／Task range containment。
- `requirements/04-workflow.md`: Taskの7表示状態、内部工程、Execution、Finalizer、Integration Evidence。
- `requirements/05-local-runner.md`: Runner／Binding／Session、Credential／Local Path／WorktreeのLocal ownership、Checkpoint。
- `requirements/06-task-assignment.md`: Claim／Lease／Reservation／Executionのatomicity、Group、WAITING、Resume。
- `requirements/07-conflict-and-gates.md`: Conflict／Reservation、Human Gate、Cancel Review、旧Execution拒否。
- `requirements/08-maps.md`: Map Version Header、base Commit、Version 0、Node／Edge詳細の後続化。
- `requirements/09-interface-and-artifacts.md`: Operation ID／Payload Digest、Command／Result／Event、Artifact／Evidence／Audit、Secret／Raw data境界。
- `requirements/10-deployment-and-quality.md`: single Controller、Project isolation、Restore Generation、失効とReconcile。
- `requirements/13-decisions.md`: A decision、B-01〜B-07の承認済み値、B-08・B-09のOPEN状態、A-25のRepository ownership／Admission policy。
- `implementation-tasks/summaries/tickets/01-system-boundary/AWOP-01-04/20260820T235526Z-worker-1.md`: CoreのProject／Repository／Membership／Restore Generation、Composite FK、Version、B項目境界。
- `implementation-tasks/summaries/tickets/03-request-contract/AWOP-03-01/20260820T235506Z-worker-2-schema-contract-workflow.md`: Contract／Workflow候補、Approval、Task状態、Claim／Lease／Reservation／Gate規則。
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-01/20260821T002353Z-worker-3.md`: Runner／Server metadata、Outbox／Journal、Result／Event／Generation、Artifact／Map／Auditの後続境界。
- `src/shared/contracts.ts`: Branded IDとOperation／Envelopeの共有型。具体的なDB enumをこの共有Moduleへ逆輸入しない。

## Review points

Coordinator Reviewでは、次を受入判定の観点として確認する。

- 初期Tableの所有領域がCore／Workflow／Runner／Execution・Evidenceで一意であり、同じCanonical状態を複数Tableが更新していないか。
- すべてのProject-owned TableにProject scopeと複合参照があり、User／RunnerのGlobal FKを認可省略の理由にしていないか。
- Taskの7表示状態とExecutionの実行状態、Taskの内部工程が別々の正本になっているか。
- Claim／Lease／Change Reservation／Execution／Command Outboxの受領TransactionとWAITING／Resumeの不変条件が、Group受領を含めてAtomicか。
- Operation ID／Payload Digest／Schema Version／Sequence／Generationによる同一再送、異内容再送、旧世代、逆順／Gapの拒否が実装可能か。
- Request／Conversation／Contract／Approval、Artifact／Evidence／Map／AuditのPublication／Security invariantとNegative Testが受入条件へつながっているか。
- A-25のCanonical Repository ownership、Project-local workflow、bounded admission、reserved safety capacity、Project fairnessが各Table／Transactionへつながっているか。登録競争と移動拒否で他Project情報を開示しないか。
- B-01〜B-07の承認値がSchema default、Retention、Encryption、外部Resource実体、Runner timingへ漏れ込んでいないか、B-08・B-09の未承認値が固定されていないか。B-09のProduction判定がAWOP-10-08の2 GB／4 GB実測Evidenceを待っているか。

## 参考

- `decisions/0001-repository-and-process-boundaries.md`
- `implementation-plan.md`
- `implementation-tasks/01-core-foundation/`
- `implementation-tasks/02-project-access/`
- `implementation-tasks/03-contract-workflow/`
- `implementation-tasks/04-workflow/`
- `implementation-tasks/05-local-runner/`
- `implementation-tasks/06-task-assignment/`
- `implementation-tasks/07-conflict-gates/`
- `implementation-tasks/08-maps/`
- `implementation-tasks/09-interface-and-artifacts/`
- `implementation-tasks/10-deployment-quality/`
- `implementation-tasks/13-decisions/`
