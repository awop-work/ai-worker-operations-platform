# migration-closure-legacy-failing-oracles 実行Summary

- Task: migration-closure-legacy-failing-oracles
- Worker: slot-3
- Attempt: 3b0f829e-65b1-4330-83f5-0fb07918434b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:43:41.873Z

## 実行結果

ローカルの再実行TSVで終了値を上書きすると、失敗が残る対象はControl PlaneのDB試験8ファイル、Runnerの試験6ファイルだった。旧固定版の試験名と配布版Rustの関連箇所を個別に確認したが、各失敗ケースの原因、実行経路、完全な同等性までは確認できていない。結果TSVは指定spec固定版には存在せず未追跡資料であるため、対象14件の出所にも留保がある。

## 変更Path

- なし

## 検証

- git rev-parse --verify <指定された各固定版>: Control Plane、Runner、specの指定された6固定版はいずれも存在した。
- git ls-tree -r --name-only c4d13d8b / 5745daea -- docs/migrations/rust/2026-11-30-parity: 両固定版に対象ディレクトリの追跡ファイルはなかった。作業ツリーではディレクトリ全体が未追跡だった。
- legacy-suite-results.tsv と legacy-suite-rechecks.tsv の読み取り、旧試験および配布版の git show / git grep: 再実行終了値が非ゼロの14ファイルを特定し、旧試験の期待と関連するRust実装候補を確認した。試験は実行していない。

## Findings

- 報告（未検証）: 観測・全体: docs/migrations/rust/2026-11-30-parity/legacy-suite-rechecks.tsv の最新終了値は以下14件すべて1。失敗数は順にDB側4、1、16、1、1、1、1、1、Runner側1、1、3、1、1、10。TSVには失敗した個々の試験名や原因が記載されておらず、設定起因または製品欠陥とは断定できない。
- 報告（未検証）: DB 1 — tests/integration/awop-04-13-continuity-validation.test.ts: 旧版は公開診断の許可値、契約・Plan、重複Result、Runner/Session、検証失敗時のDONE防止などの純粋判定と、DB・Git fixtureを使う実連携を混在させる。Rust側の候補は crates/awop-control-plane/src/runner_task_workflow_replay.rs、runner_task_receipt.rs、request_initial_plan_store.rs。再実行で20成功・4失敗だが、どの4件かと各境界の同等性は未確認。
- 報告（未検証）: DB 2 — tests/integration/awop-05-10-r7-signed-onboarding.test.ts: 旧期待は署名済みAppのペアリング登録と所有者Session接続で、DBと配布Appを含む連携試験。Rust側では crates/awop-control-plane/src/runner_registration.rs:81 がコード発行、同ファイル:244以降が登録処理を持つ。実際の署名済み配布物とSession接続の一連の証拠は未確認。
- 報告（未検証）: DB 3 — tests/integration/awop-05-11-c6-live-transport.test.ts: 旧試験は固定Keychain bridge、Runner登録識別、Session・claim・heartbeat・Resultと実機VM経路を含み、許可済み診断分類など純粋判定も混在する。Rust側候補は crates/awop-control-plane/src/runner_session.rs、runner_task_command_claim.rs、runner_task_liveness.rs、runner側 crates/awop-runner/src/runtime/installed_vm_task.rs。全16失敗の個別原因と実機端からDBまでの同等性は未確認。
- 報告（未検証）: DB 4 — tests/integration/awop-09-21-c16/plan-route.test.ts: 旧期待は承認Planの読取、revision consultationの冪等保存、Viewer・非参加者・他Projectへの非公開。専用DB opt-inを判定する設定試験も含む。Rust側候補は crates/awop-control-plane/src/request_plan_read.rs と request_plan_revision.rs。再実行2成功・1失敗で、失敗が設定試験か製品試験かは未確認。
- 報告（未検証）: DB 5 — tests/integration/awop-11-02-c1-local-demo-initial-analysis.test.ts: 旧期待は正式Demo baseline commitからProject初期解析への実製品経路。Rust側 crates/awop-control-plane/src/automatic_analysis.rs:29 は登録された解析要求を取得し、runner_initial_analysis_claim.rs:95 はcommandを検証する。旧Demo fixtureと配布物を通した終了証拠は未確認。
- 報告（未検証）: DB 6 — tests/integration/cli-chat-intake.test.ts: 旧期待は専用DBでのintake、同時再送、認可失効、承認済み契約の不変境界。設定として明示opt-inを要求する。Rust側候補は crates/awop-control-plane/src/request_conversation_intake.rs、request_conversation_cli_write.rs、request_cli_approval.rs。競合と失効を含む同等性の実DB証拠は未確認。
- 報告（未検証）: DB 7 — tests/integration/invite-confirmation-code-route.test.ts: 旧期待はproduction登録時の確認コード配送bridgeと、保存済みrecipientへの発行・旧generation失効。Rust側 crates/awop-control-plane/src/browser_invites.rs:36、invite_issue.rs:204・271、invite_accept.rs:116に対応する入口、保存、失効、検証がある。production配送設定を含む一連の同等性と失敗原因は未確認。
- 報告（未検証）: DB 8 — tests/integration/prisma-table-definitions.test.ts: 旧期待は専用DBのforward migration・テーブル集合と必須値・generation制約の拒否。Rust側のmigration入口は crates/awop-control-plane/src/migrations.rs。旧Prisma schemaからの移行内容と制約を実DBで比較した証拠は未確認。
- 報告（未検証）: Runner 1 — tests/integration/awop-05-10-c0-distribution-signing.test.ts: 旧期待は未署名配布物にKeychain Bridgeを入れ子Appとして配置し検証すること。これはSDK・配布物依存。Rust側 crates/awop-runner-release/src/verify.rs:161・220 に未署名layout検証、sign.rs:410に署名検証がある。実際にビルドされた配布物での同等性は未確認。
- 報告（未検証）: Runner 2 — tests/integration/awop-05-11-c6-macos-task-boundary.test.ts: 旧期待は固定Driverの入力検証、UUID Worktreeの保持と安全なcleanup、App Sandbox境界の測定。純粋分類とmacOS実機gateを混在させる。Rust側候補は crates/awop-runner/src/security/vm_boundary.rs と repository/worktree.rs。旧macOS sandbox実測に対応する配布物・実機証拠は未確認。
- 報告（未検証）: Runner 3 — tests/integration/awop-05-11-c6-vm-task-boundary.test.ts: 旧期待は認証済みGuest観測、資源制限、cleanup、偽造・stale結果の拒否。純粋な分類と固定Guestによる実測が混在し、実機gateは明示設定を必要とする。Rust側候補は crates/awop-runner/src/security/vm_host_protocol.rs、vm_result.rs、vm_native_host.rs。再実行34成功・3失敗の対象ケースとGuest全体の実測証拠は未確認。
- 報告（未検証）: Runner 4 — tests/unit/awop-05-08-runner-installation-lifecycle.test.ts: 旧期待は署名metadata検証、stageと切替、起動失敗時のrollback、symlink保持、認証情報失効、socket停止待ち。偽装依存によるロジック試験とローカルファイル操作を含む。Rust側候補は crates/awop-runner/src/installation/install.rs、update.rs、revocation.rs。再実行10成功・1失敗の具体的条件とrollbackの同等性は未確認。
- 報告（未検証）: Runner 5 — tests/unit/awop-05-11-c6-r10-vm-task-host.test.ts: 旧期待は固定診断、認証済みWorker eventの転送、不正frame拒否、Guest開始前のdecode guard。macOS限定試験を含む。Rust側 crates/awop-runner/src/security/vm_native_host.rs と vm_host_protocol.rs が関連候補。実native Hostとのframe交換および失敗ケースは未確認。
- 報告（未検証）: Runner 6 — tests/unit/task-worktree-prepare-outcomes.test.ts: 旧期待は入力不正・既存branch・失われた発行済みWorktree・置換されたrootをGit変更前に拒否し、書込み後の不確実性とterminal replayを区別すること。主に純粋判定とGit偽装の試験。Rust側候補は crates/awop-runner/src/repository/worktree.rs、system_worktree.rs。再実行3成功・10失敗の原因と各分岐の同等性は未確認。
- 報告（未検証）: 提案: 14件を機能欠落と扱う前に、再実行の個別失敗名・安全に共有できる分類済み診断を取得し、上記候補のproduction wiringと必要なDB・macOS実機証拠を照合する。TSVに示された再実行条件だけでは失敗原因を設定起因と判断できない。

## Follow-up

- 指定spec固定版にTSVが存在しないため、未追跡TSVを本調査の正式な入力として扱ってよいか、または固定版に含まれる正本を提示してほしい。
- 各再実行の失敗した個別試験名と、秘密値やraw logを含まない原因分類を提示してほしい。これにより実機依存、純粋ロジック、設定起因を失敗単位で確定できる。
