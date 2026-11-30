# rust-r5-r6-installed-workflow-review 実行Summary

- Task: rust-r5-r6-installed-workflow-review
- Worker: slot-1
- Attempt: d95e0b28-876e-45a6-843b-820d4e80006f
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T05:49:39.224Z

## 実行結果

Rust の installed service は TaskHost を登録しておらず、Task Workflow と自動 Artifact の本番経路は未接続。TypeScript の Workflow 経路と Rust の最初の欠落箇所は特定したが、指定された読み取り範囲には TypeScript の transport 実装が含まれないため、自動 Artifact のイベント発生から送信結果の利用までの全経路は確定できなかった。

## 変更Path

- なし

## 検証

- git rev-parse HEAD: 成功: 84ab9b88b281af2aac237c1239f0b1e0951f273a
- 静的な呼び出し元調査: 指定範囲の source と要件を読み取り。テストや Task、Artifact は実行していない。

## Findings

- 報告（未検証）: 観測: 要件 09 §15.4、§16.3 は Codex CLI と Claude Code、構造化 Artifact の自動送信、送信直前の Secret 検査、検査・送信完了まで必須 Artifact を次工程へ渡さないことを要求する（spec/requirements/09-interface-and-artifacts.md）。
- 報告（未検証）: 観測: TypeScript の installed service は Task transport と既定 Task composition を作り（runner/src/runtime/remote-cancel-production-host.ts:1982、:2004）、claim loop の receiveCommand を呼んで Workflow の結果を CLI coordinator に渡す（同:1684、:1724）。ingress は workflow 付き command を dispatchTaskWorkflow に渡し、session と execution identity を再確認する（runner/src/execution/runner-task-ingress.ts:712、:747）。dispatch は Host 準備、既存 Task execution boundary での実行、結果の identity 検証を行い、正常終了でも有効な domain evidence がなければ FAILED にする（runner/src/runtime/task-workflow-dispatch.ts:24）。結果通知は claim、session、認証済み Workflow source と trace を照合する（runner/src/runtime/cli-task-coordinator-state.ts:624）。
- 報告（未検証）: 観測: TypeScript の既定 Workflow Host は登録 Owner と現在の CLI claim、runner/session/generation、Task と必要な repository を照合し、claim の client を選択する（runner/src/runtime/remote-cancel-production-host.ts:1267）。Host は Worktree 内の nonce 付き request/result channel と内容観測を使い、Codex/Claude の argv を準備するが、自ら隔離外でプロセスを起動しない（runner/src/runtime/task-workflow-host.ts:292、:365）。Claude の非 IMPLEMENTATION Workflow は拒否される（runner/src/runtime/task-workflow-dispatch.ts:35）。
- 報告（未検証）: 観測: これらの組み立ては本番 AI CLI 実行 capability の存在を意味しない。通常の TypeScript installed boundary は testOnlyVmTaskBoundary がなければ渡された base をそのまま返す（runner/src/runtime/installed-vm-task-boundary.ts:285）。明示的な test-only VM fixture の既定 owner policy は REPOSITORY_COMMAND のみを許し、AI_CLI を拒否する（同:190、:259）。したがって no-argument native service の既定構成やその fixture だけから、Task Workflow の本番 AI CLI 実行が有効とは言えない。明示的に注入される host capabilities は別途評価が必要。
- 報告（未検証）: 観測: TypeScript は scanner と Artifact composition を session transport に渡す（runner/src/runtime/remote-cancel-production-host.ts:803）。ただし、指定範囲内の Worker event は PARTIAL_RESULT と DECISION_REQUEST のみである（runner/src/execution/task-execution-worker-events.ts:10）。Artifact の実際の event、送信呼び出し、結果の消費は指定外 transport を含む経路を確認できず、存在や欠落を断定できない。
- 報告（未検証）: 観測: Rust の native entry は serve_installed_with_analysis を呼び（runner/crates/awop-runner/src/main.rs:580）、同関数は serve_inner に TaskHost として None を渡す（runner/crates/awop-runner/src/runtime.rs:617）。Task claim lane は task_host が存在する場合にしか作られない（同:1201）。test VM boundary を指定しても TaskHost は登録されない。これが installed Task Workflow の最初の欠落した本番接続である。
- 報告（未検証）: 観測: Rust の TaskHost interface は receipt readiness、scope、Worktree、workflow_allowed、execute、cancel、ResultEvidence を要求し、SessionLane は現在 session、receipt、resource gate を確認して claim する（runner/crates/awop-runner/src/runtime/commands.rs:41、:259）。workflow validator が欠けるか拒否すると journal や実行前に fail closed する（runner/crates/awop-runner/src/execution/ingress.rs:421）。workflow::dispatch::execute は provider argv、現在性、実行観測、結果 identity と evidence の検証を持つが、指定された Rust source 内に production caller は見つからなかった（runner/crates/awop-runner/src/workflow/dispatch.rs:37、:54）。
- 報告（未検証）: 観測: InstalledTaskAuthority は live registration と credential、session/generation、Owner、承認済み repository root と consent、期限内の一致する lease を要求するが、指定範囲内に本番の構築・登録元は見つからなかった（runner/crates/awop-runner/src/runtime/installed_task_authority.rs:11、:48、:60）。wire identity をこれらの独立した証拠の代替にはできない。
- 報告（未検証）: 観測: Rust の InstalledArtifact::share_automatic は structured snapshot、live session/registration、承認、lease と credential を照合し、scanner、隔離、receipt history、送信を組み合わせる（runner/crates/awop-runner/src/runtime/installed_artifact.rs:15、:149、:248）。指定範囲内には本番の InstalledArtifact 構築元、CurrentAutomaticShare 実装、share_automatic 呼び出し元が見つからず、自動 Artifact の入力と結果を実行工程へ接続していない。
- 報告（未検証）: 提案: 最小の接続点は installed service の TaskHost assembly。既存の CheckedWorktreeHost／WorktreeHost と InstalledTaskAuthority を使い、独立した現在の registration、session、Owner claim、repository consent、lease、resource と安全な実行 capability を供給する。TaskHost の workflow_allowed と execute から既存 Workflow dispatch・result identity 検証へ接続し、検証済み結果を既存 ResultSender と CLI の結果経路へ渡す。実際の process と content evidence の実装が未確認なので、単に validator を true にするだけでは完成しない。
- 報告（未検証）: 提案: 同じ installed lifetime に InstalledArtifact と live CurrentAutomaticShare を組み立て、認証済みの構造化 Artifact 入力を share_automatic に渡し、送信成功を必要な工程結果の条件として消費する。入力イベントの契約と生成元は未確定のため、既存 event を流用できると仮定せず先に確認する。
- 報告（未検証）: 提案: 合成検証では、有効な登録・session・Owner・scope・lease・実行 evidence による Workflow 開始から結果送信までと、安全な Artifact の一回送信を確認する。負例は登録変更、古い session/generation、Owner・scope 不一致、期限切れ lease、欠落した validator、無効な結果 identity／content evidence、Secret 検出・検査失敗、送信結果不明を含め、副作用や完了通知が発生しないことを確認する。

## Follow-up

- TypeScript の自動 Artifact event と結果利用を確定するため、runner/src/transport と、該当する正式 Ticket・契約の読み取り範囲を追加する。
- Rust の実際の本番 AI CLI 実行 capability と、承認済み Owner claim・lease・Artifact 入力の具体的な供給元を確認する。
