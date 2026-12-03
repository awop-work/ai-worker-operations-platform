# port-finalizer-auto-start 実行Summary

- Task: port-finalizer-auto-start
- Worker: slot-2
- Attempt: bb647b7f-4585-48b7-a080-a5c6ca85377c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T01:52:13.736Z

## 実行結果

比較版 26d9455 / 81a55d6 の入口、設定、段階継続を静的に照合した。既存試験はControl Plane内の一部条件を裏付けるが、全操作の同一入力によるTS・Rust比較結果は確認できなかった。

## 変更Path

- なし

## 検証

- git show / git grep、対象移植記録の読み取り: 比較版のソースと既存結果を参照。新規試験、DB接続、外部接続は行っていない。

## Findings

- 報告（未検証）: 入口と接続: 旧版のRunner自動開始は src/app/api/runner/v1/finalizer/route.ts から入り、src/auth/server-bootstrap.ts:1538 で構成した accepted-verification caller と finalizer-automatic-trigger.ts:265 に接続する。継続再開は server-runtime-owner.ts:633 と trigger.ts:334。Rustの対応入口は crates/awop-control-plane/src/runner_finalizer_automatic.rs:191,224、保存済み結果の再開は runner_workflow_finalizer_recovery.rs:121。旧直接unit testは tests/unit/awop-09-19-c11-finalizer-settings-execution.test.ts:986,1954,2947 などでportを直接呼ぶため、サービス全体の起動や実Git操作の証拠とは区別する。
- 報告（未検証）: 設定と段階実行: TS finalizer-settings-execution.ts:357,405,420 はProjectの正規設定と有効Executionを読み、safety/audit境界へ渡す。production-composition.ts:962,993 は COMMIT→PUSH→DRAFT_PR の順に各段階をトランザクションで実行し、OFFならDISABLED、guard拒否または成功以外ならWAITING、成功結果のみを次段階に結び付ける。Rust runner_finalizer_automatic.rs:277 と runner_workflow_finalizer_recovery.rs:291 はDB設定を参照し、同ファイル:270 は順序と成功以外での停止を表現する。既存の finalizer-and-restore-tests.md:5 はRustで自動開始・重複要求・後続配送の成功、および無効・古い入力等で後続命令・監査・タスクを変更しない結果を記録する。これらはRust単独の試験であり、各設定組合せの両版一致は未確認。
- 報告（未検証）: 受理済み検証による開始: TS finalizer-automatic-trigger.ts:220,265 は保存済みACTIVE Snapshot、Project・Task、受理された検証結果IDおよび各段階のSnapshot同一性を照合して実行する。Rust runner_finalizer_automatic.rs:224,259 はRunner認証・認可後に結果IDと各段階を照合し、現在のExecutionも確認する。静的には対応する検査があるが、全拒否条件・副作用の同値性は未確認。旧triggerは直接呼出し時にacceptedVerificationを省略可能だが、通常のaccepted-verification callerは trigger.ts:315 で必須検証するため、直接port試験の入力を通常入口の仕様と同一視できない。
- 報告（未検証）: 結果からの再開: TS finalizer-automatic-continuation.ts:262 は保存形式を検証し、trigger.ts:334 と production-composition.ts:832,993 が元のIDや前段結果を使って再開する。Rust runner_workflow_finalizer_queue.rs:202 は保存済み継続と各段階IDを照合し、runner_workflow_finalizer_recovery.rs:121 は現在の復元世代・ACTIVE Snapshot・SUCCEEDED結果・digest等を確認して次の処理を進める。既存 finalizer-and-restore-tests.md:7 は並行結果配送で一度だけ保存し再送できたと報告するが、全継続形式・失敗結果の両版比較は未確認。
- 報告（未検証）: 通常起動の差: 既存 findings.md:17 と functional-audit.md:31 は、旧Runnerの通常サービスに手動開始・新規自動取得が接続される一方、Rust通常起動では必要な実行ホストが供給されず、その経路を使えないと記録する。Control Planeの専用DB試験成功はこの利用者向け経路の成功を意味せず、試験は実Git操作を実行していない（finalizer-and-restore-tests.md:16）。
- 報告（未検証）: 既存の関連差: finalizer-handover.md:3,14 は期限切れFinalizer命令を同一Runnerの新セッションで再取得した場合、旧版は命令を返しRustはEMPTYと実測している。これは自動開始後の受領・結果継続に影響し得るが、全自動開始条件の比較ではない。http-error-contract.md:7 は旧設定読取障害の固有503コードがRustではより広い障害コードになると記録する。
- 報告（未検証）: 根拠の範囲: source-behavior-index.tsv:597,598,602,607 は対象4ファイルをいずれも部分照合と分類する。今回の調査では、対象ごとの全試験ケースについて実行済みの旧・新の観察値を対応付ける証拠を確認できなかった。

## Follow-up

- 既存の比較結果から設定組合せ、Snapshot拒否、各結果状態のケース別観測値を特定し、旧直接試験と通常サービス入口の両方に対応付ける。
