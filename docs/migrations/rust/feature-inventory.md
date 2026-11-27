# Rust 移植の機能と契約

[基準コミット](baseline.json)の Git tree を読み取り、既存の入口と所有作業を対応付けた。作業 ID は移植計画の識別子。現用データの互換条件と既存の検証先は[互換性台帳](compatibility-matrix.md)に記録する。

## Control Plane

`control-plane@26d9455` の `src/app/api` に Route Handler が74ファイルあり、明示 export は96操作（GET 35、POST 51、DELETE 6、PATCH 4）。表の `[param]` は Next.js のパス表記。元ファイルは `src/app` にパスと `/route.ts` を連結すると特定できる。別モジュールへの re-export は公開名で数えた。フレームワークが補う応答、認証・ヘッダー・HTTPステータス、本文のスキーマは P3／P4 で実装ファイルまで照合する。

| Method | Path | Protocol | Control Plane |
| --- | --- | --- | --- |
| GET | `/api/auth/github/callback` | P4 | C2 |
| GET | `/api/auth/github/start` | P4 | C2 |
| POST | `/api/auth/logout` | P4 | C2 |
| GET | `/api/auth/me` | P4 | C2 |
| GET | `/api/auth/me/runners/[runnerId]/availability` | P4 | C2 |
| POST | `/api/auth/me/runners/[runnerId]/availability` | P4 | C2 |
| DELETE | `/api/auth/me/runners/[runnerId]` | P4 | C2 |
| POST | `/api/auth/session/activity` | P4 | C2 |
| GET | `/api/health` | P4 | C1 |
| POST | `/api/invites/[token]/accept` | P4 | C2 |
| POST | `/api/invites/[token]/confirmation-code` | P4 | C2 |
| POST | `/api/invites/[token]/decline` | P4 | C2 |
| GET | `/api/invites/[token]` | P4 | C2 |
| GET | `/api/projects/[projectId]/audit/[auditEventId]` | P4 | C8 |
| GET | `/api/projects/[projectId]/audit` | P4 | C8 |
| GET | `/api/projects/[projectId]/baseline-analysis` | P4 | C7 |
| POST | `/api/projects/[projectId]/baseline-analysis` | P4 | C7 |
| GET | `/api/projects/[projectId]/baseline-drafts/[draftId]` | P4 | C7 |
| PATCH | `/api/projects/[projectId]/baseline-drafts/[draftId]` | P4 | C7 |
| POST | `/api/projects/[projectId]/baseline-drafts/[draftId]` | P4 | C7 |
| GET | `/api/projects/[projectId]/baseline-drafts` | P4 | C7 |
| GET | `/api/projects/[projectId]/dashboard` | P4 | C2／C5／C7 |
| POST | `/api/projects/[projectId]/human-gates/[humanGateId]` | P4 | C5 |
| GET | `/api/projects/[projectId]/human-gates` | P4 | C5 |
| DELETE | `/api/projects/[projectId]/invites/[inviteId]` | P4 | C2 |
| GET | `/api/projects/[projectId]/invites/[inviteId]` | P4 | C2 |
| GET | `/api/projects/[projectId]/invites` | P4 | C2 |
| POST | `/api/projects/[projectId]/invites` | P4 | C2 |
| GET | `/api/projects/[projectId]/maps` | P4 | C7 |
| GET | `/api/projects/[projectId]/members/removal-snapshots` | P4 | C2 |
| DELETE | `/api/projects/[projectId]/members` | P4 | C8 |
| GET | `/api/projects/[projectId]/members` | P4 | C2 |
| GET | `/api/projects/[projectId]/repository-runner-bindings` | P4 | C2／C7 |
| POST | `/api/projects/[projectId]/repository-runner-bindings` | P4 | C2／C7 |
| POST | `/api/projects/[projectId]/requests/[requestId]/approval` | P4 | C3 |
| GET | `/api/projects/[projectId]/requests/[requestId]/conversation` | P4 | C3 |
| POST | `/api/projects/[projectId]/requests/[requestId]/conversation` | P4 | C3 |
| GET | `/api/projects/[projectId]/requests/[requestId]/impact-analysis` | P4 | C3 |
| POST | `/api/projects/[projectId]/requests/[requestId]/plan/review` | P4 | C3 |
| GET | `/api/projects/[projectId]/requests/[requestId]/plan` | P4 | C3 |
| DELETE | `/api/projects/[projectId]/requests/[requestId]` | P4 | C3 |
| GET | `/api/projects/[projectId]/requests/[requestId]` | P4 | C3 |
| PATCH | `/api/projects/[projectId]/requests/[requestId]` | P4 | C3 |
| GET | `/api/projects/[projectId]/requests` | P4 | C3 |
| POST | `/api/projects/[projectId]/requests` | P4 | C3 |
| GET | `/api/projects/[projectId]/roles/assignments` | P4 | C4 |
| GET | `/api/projects/[projectId]/roles` | P4 | C2 |
| PATCH | `/api/projects/[projectId]/roles` | P4 | C2 |
| DELETE | `/api/projects/[projectId]` | P4 | C8 |
| GET | `/api/projects/[projectId]` | P4 | C2 |
| DELETE | `/api/projects/[projectId]/settings` | P4 | C8 |
| GET | `/api/projects/[projectId]/settings` | P4 | C2 |
| PATCH | `/api/projects/[projectId]/settings` | P4 | C2 |
| POST | `/api/projects/[projectId]/settings` | P4 | C2 |
| GET | `/api/projects/[projectId]/settings/runners` | P4 | C2 |
| GET | `/api/projects/[projectId]/tasks/[taskId]/assignment` | P4 | C4 |
| POST | `/api/projects/[projectId]/tasks/[taskId]/assignment` | P4 | C4 |
| GET | `/api/projects/[projectId]/tasks/[taskId]/comments` | P4 | C5 |
| POST | `/api/projects/[projectId]/tasks/[taskId]/comments` | P4 | C5 |
| GET | `/api/projects/[projectId]/tasks/[taskId]/finalizer` | P4 | C6 |
| POST | `/api/projects/[projectId]/tasks/[taskId]/finalizer` | P4 | C6 |
| GET | `/api/projects/[projectId]/tasks/[taskId]/integration-confirmation` | P4 | C6 |
| POST | `/api/projects/[projectId]/tasks/[taskId]/integration-confirmation` | P4 | C6 |
| GET | `/api/projects/[projectId]/tasks/[taskId]` | P4 | C5 |
| GET | `/api/projects` | P4 | C2 |
| POST | `/api/projects` | P4 | C2 |
| POST | `/api/runner/v1/availability` | P3 | C2 |
| POST | `/api/runner/v1/commands/claim` | P3 | C4 |
| POST | `/api/runner/v1/conversation/approval` | P3 | C3 |
| POST | `/api/runner/v1/conversation/claim` | P3 | C3 |
| POST | `/api/runner/v1/conversation/context` | P3 | C3 |
| POST | `/api/runner/v1/conversation/delivery` | P3 | C3 |
| POST | `/api/runner/v1/conversation/results` | P3 | C3 |
| POST | `/api/runner/v1/conversation/send` | P3 | C3 |
| POST | `/api/runner/v1/conversation/start` | P3 | C3 |
| POST | `/api/runner/v1/credentials` | P3 | C2 |
| POST | `/api/runner/v1/finalizer/claim` | P3 | C6 |
| POST | `/api/runner/v1/finalizer/delivery` | P3 | C6 |
| POST | `/api/runner/v1/finalizer` | P3 | C6 |
| POST | `/api/runner/v1/initial-analysis/claim` | P3 | C7 |
| POST | `/api/runner/v1/initial-analysis/messages` | P3 | C7 |
| POST | `/api/runner/v1/initial-analysis/progress` | P3 | C7 |
| POST | `/api/runner/v1/messages` | P3 | C4／C5／C6／C9 |
| POST | `/api/runner/v1/pairing-codes` | P3／P4 | C2 |
| POST | `/api/runner/v1/reauthenticate` | P3 | C2 |
| POST | `/api/runner/v1/reauthentication-codes` | P3 | C2 |
| POST | `/api/runner/v1/register` | P3 | C2 |
| POST | `/api/runner/v1/remote-cancel/claim` | P3 | C6 |
| POST | `/api/runner/v1/remote-cancel/post-revert-confirmations` | P3 | C6 |
| POST | `/api/runner/v1/remote-cancel/results` | P3 | C6 |
| POST | `/api/runner/v1/repository-bindings` | P3 | C2 |
| POST | `/api/runner/v1/session/connect` | P3 | C2 |
| POST | `/api/runner/v1/tasks/claim` | P3 | C4 |
| POST | `/api/runner/v1/tasks/decision` | P3 | C5 |
| POST | `/api/runner/v1/tasks/read` | P3 | C4 |
| POST | `/api/runner/v1/unregister` | P3 | C2 |

### HTTP 以外と常駐処理

| 作業 | 現行の参照元と担当範囲 |
| --- | --- |
| C1 | `src/control-server/api`、`src/auth/server-production-runtime.ts`、`prisma`。HTTP／DB接続、エラーの返却、79本の既存SQLと保存型 |
| C2 | `src/auth`、`src/control-server/{authorization,project-access,provider-permission.ts,pairing-exchange.ts,runner,invite,confirmation-code}`。Session、Project認可、招待、Runner登録と配布対象に関する認可 |
| C3 | `src/control-server/{request,task-contract}`。依頼会話、承認、Task計画と契約、関連の永続化 |
| C4 | `src/control-server/{task-assignment,conflict}`。Queue、Claim、Lease、変更予約、Active Controller の排他 |
| C5 | `src/control-server/{workflow,gate,task-comments}`。実行結果、Human Gate、検証、Task状態、コメント |
| C6 | `src/control-server/workflow/finalizer` と `runner-transport`。Finalizer、取消し、停止・Remote統合結果の照合 |
| C7 | `src/control-server/{analysis,runner}` と `persistence` の Baseline／Map。解析委譲、Draft、保存と参照 |
| C8 | `src/control-server/{artifact,audit,backup}` と `persistence` の Project削除・保存処理。共有、監査、暗号化、復元世代、削除 |
| C9 | `src/auth/server-runtime-owner.ts` と `src/instrumentation.ts`。Safety、Remote Cancel、初期解析、Workflow継続、Finalizer、DB運用 |
| C10／O2 | CPの配布・CIと中央の `deployment/{staging,production}`。バイナリ、サービス、readiness、配布と切戻し |

### Protocol に未抽出の境界

`/api/auth` の Session Cookie／CSRF、招待・Project・メンバー・Role、依頼の一覧・表示、Dashboard、Task一覧・コメント・Human Gate、Map・Baseline Draft の表示応答は、現行 Route 実装と Web の呼び出し元・応答パーサーを基準に P4 で照合する。`/api/runner/v1/pairing-codes` は Web の `src/app/current-user/current-user-api.ts` も呼ぶため、Runner の登録契約と Browser の認証境界の両方を確認する。保存データと DB の権限・競合判定は C／R の所有作業で確認する。

## Protocol

固定版 `11c5bc6` と `main` の `296bd65` を比較した。`index.ts`、`common`、`browser-api`、`runner-api` の差分はない。テストと `package.json` のテストコマンドに差分がある。CP／Runner／Web の `package.json` は同じ `11c5bc6` を指定している。

公開 npm 入口は12件。`.`、`./common`、`./browser-api`、`./runner-api`、`./contracts`、`./health`、`./internal-api-contract`、`./map-change-set-draft-contract`、`./operation-identity`、`./pairing-client`、`./runner-protocol-contract`、`./runner-transport-contract`。Barrelから公開する値・型は各 `index.ts` の実 export が根拠となる。下表は固定版の契約モジュール35件と、公開入口を支える内部モジュールを含む。

TypeScript 6.0.3 の型チェッカーで、各入口の公開シンボルと、そのうち実行時の値として利用できるシンボルを数えた。同じシンボルを公開する入口があるため、各行の件数は合算しない。

| npm 入口 | 公開シンボル | 値を持つシンボル |
| --- | ---: | ---: |
| `.` | 422 | 263 |
| `./common` | 113 | 73 |
| `./browser-api` | 81 | 58 |
| `./runner-api` | 528 | 317 |
| `./contracts` | 69 | 47 |
| `./health` | 4 | 2 |
| `./internal-api-contract` | 46 | 37 |
| `./map-change-set-draft-contract` | 18 | 5 |
| `./operation-identity` | 25 | 14 |
| `./pairing-client` | 10 | 9 |
| `./runner-protocol-contract` | 212 | 129 |
| `./runner-transport-contract` | 38 | 20 |

| 現行モジュール | 仕様作業 |
| --- | --- |
| `browser-api/index.ts` | P4 |
| `browser-api/project-removal-contract.ts` | P4 |
| `browser-api/project-removal-snapshot.ts` | P4 |
| `common/contracts.ts` | P2 |
| `common/health.ts` | P2 |
| `common/index.ts` | P2 |
| `common/internal-api-contract.ts` | P2 |
| `common/operation-identity.ts` | P2 |
| `common/repository-scope-assessment.ts` | P2 |
| `common/result-event-delivery.ts` | P2 |
| `runner-api/clarifying-contract.ts` | P3 |
| `runner-api/cli-availability-contract.ts` | P3 |
| `runner-api/code-graph-contract.ts` | P3 |
| `runner-api/index.ts` | P3 |
| `runner-api/initial-analysis-transport.ts` | P3 |
| `runner-api/initial-impact-supervisor-proposal.ts` | P3 |
| `runner-api/map-change-set-draft-contract.ts` | P3 |
| `runner-api/pairing-client.ts` | P3 |
| `runner-api/planned-task-impact.ts` | P3 |
| `runner-api/remote-cancel-post-revert-confirmation.ts` | P3 |
| `runner-api/remote-cancel-transport.ts` | P3 |
| `runner-api/request-intake-contract.ts` | P3 |
| `runner-api/runner-cli-task-contract.ts` | P3 |
| `runner-api/runner-conversation-contract.ts` | P3 |
| `runner-api/runner-finalizer-contract.ts` | P3 |
| `runner-api/runner-initial-analysis-contract.ts` | P3 |
| `runner-api/runner-protocol-contract.ts` | P3 |
| `runner-api/runner-transport-contract.ts` | P3 |
| `runner-api/task-checkpoint-receipt.ts` | P3 |
| `runner-api/task-contract-schema.ts` | P3 |
| `runner-api/task-decision-answer.ts` | P3 |
| `runner-api/task-transport.ts` | P3 |
| `runner-api/task-workflow-contract.ts` | P3 |
| `runner-api/task-worktree-identity.ts` | P2 |
| `runner-api/wire-value-validation.ts` | P3 |

## Web

`web@08b9f11` は main／develop の双方の基準。HTTP は `src/browser/api-client.ts` と、次の機能別の入口からたどる。

| 現行の入口（`src/app/` 基準） | 保持する境界 |
| --- | --- |
| `current-user/current-user-api.ts`、`invite-acceptance/invite-acceptance-api.ts` | ログイン・Session・招待・Runner登録 |
| `human-gates/human-gates-api.ts`、`project-dashboard/project-dashboard-api.ts`、`project-dashboard/task-assignee-api.ts` | Gate、Task、担当と Project 状態 |
| `project-maps/project-maps-api.ts`、`request-impact-analysis-api.ts` | Map、解析状態、`parseRepositoryScopePath` |
| `project-settings/project-settings-api.ts`、`runner-settings/runner-settings-api.ts` | Project・メンバー・Runner設定、削除確認の Browser 用共有validator |
| `request-center/request-center-api.ts`、`request-contract-approval-api.ts` | Request、承認、`parseRepositoryScopeAssessments` |
| `task-finalizer/task-finalizer-api.ts` | Finalizer、Remote統合確認 |

型のみを取り込む箇所と、`parseRepositoryScopePath`、`parseRepositoryScopeAssessments`、削除確認の共有validatorを実行する箇所を、P4／P6の取込で確認する。

## Runner

`src/runtime/main.ts` は常駐サービスの `service` と App 内部の導入・登録用引数を分ける。公開 CLI は `src/runtime/cli.ts` の `register`、`reauthenticate`、`status`、`install`、`unregister`、`conversation` と `task` の各操作。常駐経路で行う再接続照合、Finalizer の再送、Remote Cancel、会話、初期解析は、個別の runtime モジュールを参照して担当作業へ対応付ける。

| 作業 | `runner@84ab9b8` の参照元 |
| --- | --- |
| R1 | `src/runtime/{main,cli,health,runtime-configuration}.ts`、`src/journal`、`src/recovery/checkpoint.ts`。起動、CLI、Journal v1／Checkpoint v2 |
| R2 | `src/credentials`、`src/transport`、`src/runtime/{runner-onboarding,runner-repository-setup,runner-availability-sync,runner-local-control}.ts`。登録、Session、Binding、HeartbeatとLease |
| R3 | `src/{execution,security}`、`src/runtime/installed-vm-task-boundary.ts`、`native/vm-task-host.swift`。実行制御、Process、VM、資源と通信制限 |
| R4 | `src/{repository,finalizer,cancel}`、`src/recovery/reconnect-reconcile*.ts`、`src/runtime/{finalizer-production-loop,remote-cancel-loop,remote-cancel-production-host}.ts`。Git、Worktree、再接続、取消しと結果不明時の照合 |
| R5 | `src/runtime/cli-adapters`、会話、Task Workflow、CLI Taskと仕様意図の各 runtime モジュール。Codex／Claude Codeの外部CLI、標準入出力、判断待ち |
| R6 | `src/artifacts`、`src/runtime/conversation-failure-diagnostics.ts`。Artifactの隔離、秘密検査、診断 |
| R7 | `src/{initial-analysis,analysis}`、`src/runtime/initial-analysis-production-loop.ts`。既存TS／JS解析とV1送信 |
| R8 | `src/installation`、`src/runtime/{installation-composition,runner-app-uninstall}.ts`、`native`、`packaging/release.ts`、`.github/workflows/runner-release.yml`。macOS arm64、Swift Host／Keychain、署名と導入更新 |

## 中央の運用ツール

| 作業 | `spec` の対象 |
| --- | --- |
| O1 | `scripts/local/{configure-local-https,setup-local-environment,start-local-web}.ts`。HTTPS、環境設定、既存WebのNode起動 |
| O1／O2 | `scripts/deployment/{rollback-recovery-policy,run-local-application-compatibility,run-local-migration-verification}.ts`。切戻し判定、アプリとDBの互換性、migration確認 |
| O1 | `implementation-tasks/13-decisions/{check-decision-mapping,check-open-decisions,check-traceability,decision-check-utils,traceability-registry,traceability-ticket-effort}.ts`。要件・判断・Ticketの参照 |
| O2 | `deployment/{staging,production}`、`.github/workflows/deploy-{staging,production}.yml`、`package.json`。現行の配布経路とローカル実行入口 |

既存の `*.test.ts` と解析用デモの言語は、移植対象のツール本体と区別する。台帳の割当を基に、どのケースを使うかは対応作業で判断する。
