# migration-source-verdict-036 実行Summary

- Task: migration-source-verdict-036
- Worker: slot-2
- Attempt: 542d5ae1-5e3c-4670-9672-7399b74d97ce
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-30T15:55:11.376Z

## 実行結果

指定された2つの固定コミットをソース比較し、15ファイルそれぞれについて確認できた対応と未確認箇所を記録した。全分岐と呼出経路の照合は完了していないため、未確定の項目は保留とした。作業ツリーの変更や外部接続は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455^{commit} / 81a55d6^{commit}: 両コミットを確認。git show、git grep、git ls-tree により固定版のソースを参照した。製品・テストは実行していない。

## Findings

- 報告（未検証）: 1 | 保留 | 旧:src/control-server/persistence/worker-task-proposal-reservation-reconciliation.ts:805 | 配布:crates/awop-control-plane/src/claim_reservation.rs:373、crates/awop-control-plane/src に対する proposal_reservation・in_doubt・reconcil の探索 | 旧は RESERVED／IN_DOUBT を観測し、読取失敗時は IN_DOUBT にして外部書込をフェンスし、確定時に commit／release する。配布側では既存 COMMITTED 行の参照を確認したが、起動時の旧データ照合と書込フェンスの対応は未確定。起動 composition と予約状態更新の全経路の照合が必要。
- 報告（未検証）: 2 | 保留 | 旧:src/control-server/persistence/worker-task-proposal-reservation.ts:789 | 配布:crates/awop-control-plane/src/claim_reservation.rs:373、crates/awop-control-plane/src の proposal_reservation 探索 | 旧は proposal の reserve、commit、release、handoff を持ち、旧 child-task-replan-production-composition.ts:478 から利用される。配布側では COMMITTED 予約の読取を確認したが、同じ永続予約の作成・競合・handoff 失敗時の処理は未確認。proposal 受信から DB mutation までの追跡が必要。
- 報告（未検証）: 3 | 保留 | 旧:src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration-reservation.ts:133 | 配布:crates/awop-control-plane/src/runner_workflow_task_proposal.rs:51、crates/awop-control-plane/src/claim_reservation.rs:373 | 旧 coordinator は durable reservation を優先し、代替の複数キー予約で途中失敗した場合は取得済みキーを逆順に解放する。配布の proposal 正規化と既存予約参照は確認したが、途中失敗の補償と durable handoff の対応は未確認。呼出元から永続化・失敗処理までの証拠が必要。
- 報告（未検証）: 4 | 一部欠落 | 旧:src/control-server/runner-distribution/runner-release-metadata.ts:76 | 配布:crates/awop-control-plane/src/browser_runner_settings.rs:90 | メタデータの固定フィールド、配布パス、SHA、署名・公証を検証し、不正・読取失敗を unavailable にする機能は対応する。配布版は同ファイル:137 で入力を8192バイトに制限し、通常起動は main.rs:204 から接続する。旧の配布状態オブジェクトを直接検証する parseRunnerReleaseDistribution は配布側で対応を確認できていない。
- 報告（未検証）: 5 | 保留 | 旧:src/control-server/task-assignment/claim-reservation/claim-reservation-admission.ts:90 | 配布:crates/awop-control-plane/src/claim_reservation.rs:78、crates/awop-control-plane/src/receipt_waiting_admission.rs:154 | 配布側に generation fence 下の容量計算、重複予約と親予約の判定があり、runner_task_receipt.rs:403 と:407 から呼ばれる。旧の waiting admission・容量・ロックの全条件と拒否時副作用の一致は未確認であり、各条件と呼出順の比較が必要。
- 報告（未検証）: 6 | 保留 | 旧:src/control-server/task-assignment/claim-reservation/claim-reservation-contract-fence.ts:31 | 配布:crates/awop-control-plane/src/claim_reservation.rs:230 | 旧は Task、Plan、承認済み Request と最新承認 Contract を Claim 作成前に照合する。配布 persist は同ファイル:243 で plan・request・contract・最新承認を照合し、runner_task_receipt.rs:413 から呼ばれる。旧の全失敗分岐と最新判定の同値性は未確認。
- 報告（未検証）: 7 | 保留 | 旧:src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:136 | 配布:crates/awop-control-plane/src/claim_reservation.rs:438、crates/awop-control-plane/src/runner_task_receipt.rs:153 | 配布には outbox と関連行を照合して保存済み version・expiry を返す read_replay、および CLI の重複・内容不一致・generation stale 判定がある。通常の CLI は runner_task_receipt.rs:337 の独自 replay を使用するため、旧 preflight・旧データの snapshot 欠損・不一致時の全挙動について両経路の比較が必要。
- 報告（未検証）: 8 | 保留 | 旧:src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-contract.ts:11 | 配布:crates/awop-control-plane/src/claim_reservation.rs:170、crates/awop-control-plane/src/runner_task_receipt.rs:421 | 旧は入力・結果型と ineligible、version、reservation、replay 等の失敗分類を定義する。配布側に Receipt／Command とエラー変換はあるが、呼出元に返す各コードおよび waiting resume の契約の対応は未確認。
- 報告（未検証）: 9 | 保留 | 旧:src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-input.ts:205 | 配布:crates/awop-control-plane/src/claim_reservation.rs:175、crates/awop-control-plane/src/runner_task_receipt.rs:438 | 旧は claim／resume 入力、範囲、version、generation を正規化・検証する。配布 persist は識別子、generation、version、期限等を検証し、HTTP 入口は protocol parser を使用する。旧の範囲正規化、resume 入力、境界値の全分岐の一致には個別比較が必要。
- 報告（未検証）: 10 | 一部欠落 | 旧:src/control-server/task-assignment/claim-reservation/claim-reservation-transaction-runtime.ts:3 | 配布:crates/awop-control-plane/src/runner_task_receipt.rs:288、crates/awop-control-plane/src/claim_reservation.rs:147 | 旧は transaction 競合分類と最大3回の再試行、transaction-bound client の判定を提供する。配布の CLI は serializable transaction を開始するが、同受信関数内に対応する再試行ループは確認できない。旧の caller-owned transaction・savepoint 分岐の全対応は未確認。
- 報告（未検証）: 11 | 保留 | 旧:src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:363 | 配布:crates/awop-control-plane/src/claim_reservation.rs:170、crates/awop-control-plane/src/runner_task_receipt.rs:288 | 配布は gate 後に Task／Queue を更新し Claim、Lease、Reservation、Execution、outbox を同一 transaction に保存し、失敗時は commit しない。通常 CLI から接続されるが、旧の eligibility 再検証、競合判断、再試行、caller-owned transaction の全分岐の一致は未確認。
- 報告（未検証）: 12 | 保留 | 旧:src/control-server/task-assignment/claim-reservation/claim-reservation-waiting-resume.ts:203 | 配布:crates/awop-control-plane/src/runner_task_resume.rs:58、crates/awop-control-plane/src/runner_task_receipt.rs:350 | 配布の通常 CLI は RESUME を resume 関数へ渡し、receipt_resume_provenance.rs:65 に履歴証明もある。旧の waiting 条件、以前の session・lease、command snapshot、失敗時 rollback と再試行の全分岐は未照合。
- 報告（未検証）: 13 | 保留 | 旧:src/control-server/task-assignment/cli-task-principal.ts:13 | 配布:crates/awop-control-plane/src/runner_task_read.rs:96、crates/awop-control-plane/src/runner_task_receipt.rs:431 | 旧は runner、session、binding、user、restore generation の principal 形状を検査する。配布の read 入口は protocol parser、接続済み session、device credential、owner を検証する。各識別子の境界値と receipt 側の全認証経路は未確認。
- 報告（未検証）: 14 | 保留 | 旧:src/control-server/task-assignment/cli-task-production-options.ts:8 | 配布:crates/awop-control-plane/src/runner_task_read.rs:101、crates/awop-control-plane/src/runner_task_receipt.rs:294 | 旧は注入 client の transaction 能力と任意 clock を実行時検査する。配布は型付き state の pool と DB clock を使用するが、旧の注入可能な clock と不正 options の失敗動作を置き換える設計かどうかは production composition の確認が必要。
- 報告（未検証）: 15 | 保留 | 旧:src/control-server/task-assignment/cli-task-read-production.ts:325 | 配布:crates/awop-control-plane/src/runner_task_read.rs:91 | 配布は session・credential・owner、binding、membership、TASK_RECEIVE 権限、割当 Task と条件を読み、安全なタイトルへ投影する。runner_session.rs:203 に通常 route がある。旧の各状態、queue、conflict、slot、失敗時応答の全分岐と同じ結果かは未確定。旧 readAssignedTasks の各分岐との比較が必要。

## Follow-up

- 保留項目について、旧と配布の各呼出元から DB mutation・失敗時副作用までを固定コミットで追跡し、旧データと未接続経路を含めて判定を確定する。
