# audit-finalizer-settings-chain-dec02 実行Summary

- Task: audit-finalizer-settings-chain-dec02
- Worker: slot-1
- Attempt: a35414b1-1210-4dee-af60-4f9fc4847f82
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T06:40:08.057Z

## 実行結果

固定版の主要経路と既存比較を照合した。旧配布には承認済み検証後の自動開始と継続処理の接続がある。適用不可条件と設定値の優先に関する全条件の新旧比較は未完了。

## 変更Path

- なし

## 検証

- 固定コミット 26d9455・81a55d6 の対象ソースと指定比較記録の読取り: 実施。記録済み試験は再実行していない。Git 読取り時に一時キャッシュを作成できない警告が出たが、参照したソースは取得できた。

## Findings

- 報告（未検証）: 下表の旧パスは src/control-server/workflow/finalizer/、Rust パスは crates/awop-control-plane/src/ に相対。行番号はそれぞれ旧 26d9455、Rust 81a55d6 のもの。
- 報告（未検証）: | 旧対象ファイル・製品機能 | 対応する旧／Rust の処理 | 流用できる検証と残る独立条件 |
  |---|---|---|
  | finalizer-project-settings-read.ts：プロジェクト設定読取り | 旧 :94,150 は Project ID、種類、3設定、版を検証。Rust runner_finalizer_automatic.rs:277 は開始時に DB の commit 設定・種類・版を読む。runner_workflow_finalizer_recovery.rs:307,475 は継続時に3設定を読む。 | COMMIT OFF／ON は finalizer-start-roundtrip.tsv の実測を流用可能。旧の厳密な不正 projection と Rust の DB 制約・欠損時の対応は未照合。 |
  | finalizer-settings-execution.ts：正規設定による命令作成と実行 | 旧 :279,405,419 は要求内の設定を正規読取り値で置換し、各段階で命令を作る。Rust runner_finalizer_automatic.rs:275,306 と runner_workflow_finalizer_recovery.rs:499 は DB 値を使用する。 | 各段階 OFF と全段階成功の表示は finalizer-and-restore-tests.md の旧単体・Rust HTTP 成功記録を流用可能。競合する要求内設定、設定変更のタイミング、適用不可の全条件は別途照合が必要。 |
  | finalizer-automatic-trigger.ts：検証受理後の開始 | 旧 :220,265 は保存済み Snapshot、検証結果 ID、各段階の Snapshot 一致を確認。Rust runner_finalizer_automatic.rs:259,267,272 は同様に結果 ID と段階を確認し、:315 で開始する。 | 初回・再送の7条件は finalizer-start-roundtrip.tsv を流用可能。旧 workflow の自動入口からの全拒否条件は、この HTTP 比較だけでは証明できない。 |
  | finalizer-automatic-continuation.ts：永続継続情報の検証 | 旧 :262 で継続情報を解析し、finalizer-automatic-trigger.ts:334 で再開。Rust runner_workflow_finalizer_recovery.rs:291,499 と runner_workflow_finalizer_queue.rs:432 は保存された状態から進行する。 | 有効な自動化・後続配送の Rust DB 試験を流用可能。不正・欠損 continuation の旧／Rust 応答と副作用は未照合。 |
  | finalizer-production-composition.ts：段階の順序と停止 | 旧 :919,993 は COMMIT→PUSH→DRAFT_PR、無効なら停止、未成功なら WAITING。Rust runner_workflow_finalizer_queue.rs:432,457,494 が後段を進め、無効段階で停止する。 | 各段階 OFF と全成功の表示記録を流用可能。Rust の後段 OFF 試験は処理済み段階の設定を変えて再送した条件であり、初回発行の副作用の一致は未証明。 |
  | finalizer-active-execution-read.ts：現行 Task／Execution／Repository の読取り | 旧 :1001 は同一トランザクションで Task、STARTING／RUNNING の最新 Execution、Repository binding を読む。Rust runner_finalizer_automatic.rs:289 は Runner・Session・世代・版・担当者を含む現行 Execution を照合する。 | 有効な Execution を使った開始比較と、不正・古い入力で書換えなしの Rust 試験を流用可能。旧は STARTING／RUNNING、Rust は WAITING も対象だが、他の入口条件を含めた到達可能性は未判定。 |
- 報告（未検証）: 旧配布の接続：src/auth/server-bootstrap.ts:1522 で設定・実行読取りを composition に接続し、:1541 以降で trigger と継続再開を構成する。src/auth/server-runtime-owner.ts:697 は定期処理から承認済み検証の自動開始を呼び、:633 は継続 callback を接続し起動時に未処理分を再開する。旧 workflow は task-workflow-production-persistence.ts:244 で Snapshot に基づく安定操作 ID を生成する。Rust は main.rs:311 の recovery worker と runner_finalizer_queue.rs:506 の delivery 後 recovery に接続される。
- 報告（未検証）: 既存実測の差：ACTIVE かつ操作 ID 省略の再送では、旧は別 ID を作り命令が1件から2件に増え、Rust は同じ ID で1件を維持した。ACTIVE かつ旧 workflow の固定 ID では、旧は再送を409で拒否し、Rust は200で同じ結果を返した。Snapshot 状態を省略し COMMIT ON の場合、旧は409・命令0件、Rust は200・命令1件だった。条件と結果は finalizer-start-roundtrip.tsv に記録され、リモート Git 操作は対象外。
- 報告（未検証）: 継続に関する既存実測の差：期限切れの受領済み命令を同じ Runner の新セッションで取り直すと、旧は CLAIMED、Rust は EMPTY。Execution のセッションを移管した場合も同じ。旧キューと Rust の候補 SQL の比較では、Rust は元の割当セッションの一致も要求する。詳細条件と delivery の再送結果は finalizer-handover.md と finalizer-claim-http.tsv にある。

## Follow-up

- 適用不可の具体的な製品条件と、競合する要求値・正規設定値の優先、各段階で設定変更した場合を、旧契約・Rust 実処理・既存試験に沿って追加照合する。
- 不正 continuation、および WAITING Execution が両版の実際の自動開始入口に到達する条件を確認する。
