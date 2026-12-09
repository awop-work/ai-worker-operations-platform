# Rustの内部取消し受付と専用DB検証

- Task: AWOP-07-11-C0
- Worker: coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T12:38:54Z

## 実行結果

旧TypeScriptで実装済みだった内部Cancel受付を、固定tree `ce546746` の隔離コピーでRustへ移した。認証済みの呼出元から渡された操作ユーザーを、現行のProject所属、RequesterまたはAssignee、Task版と照合する。TaskのCANCELING移行、旧Executionと通常命令の無効化、Claim・Leaseまたは予約待ちQueueの解放、状態履歴、監査を一つのトランザクションにした。既存の安全操作を保持し、必要な場合は既存のSafety処理が引き継ぐCancelを同じトランザクションで保存する。

## 変更Path

- `crates/awop-control-plane/src/lib.rs`
- `crates/awop-control-plane/src/cancel.rs`
- `crates/awop-control-plane/src/cancel_repository.rs`
- `crates/awop-control-plane/src/cancel_repository_test.rs`

## 検証

- Rustのフォーマット、`cargo +stable test --locked --offline -p awop-control-plane --lib --no-run`、対象テストを含むClippyが成功。
- 状態判定の対象1件、専用PostgreSQLの対象1件が成功。失敗・スキップ0件。マイグレーション済みの同じ試験DBで、担当外のRequesterと旧Task版の拒否、監査書き込み失敗時の全行ロールバック、既存Safetyの保持、実Safety処理によるSTOP命令1件の配送準備、同じ未受領Taskを並行して取り消す場合の監査1件を確認した。
- 基準treeへのパッチ適用検査は成功。

## Findings

- 先行Workerの報告では状態判定の追加までで、永続化と実DB確認が残った。Coordinatorが候補の実装と局所検証を引き継いだ。 [最終のWorker報告](20261208T123023Z-slot-1-attempt-03.md)
- この候補は旧版と同じ内部操作を提供する。固定した旧版と候補で、公開入口からの呼び出しは確認できなかった。追加の画面や公開Endpointは元のTicketの範囲外。
- 独立レビューで、実行中TaskにRepositoryの紐付いた通常命令がなければ、旧版と候補のどちらも停止命令を用意せず取消しを受理し得ることを確認した。今回の実DB試験は紐付いた命令が存在するケース。 [候補レビュー](../../../2026-12/08/20261208T123943Z-review-g2-rust-cancel-admission-local-slot-1-attempt-01.md)

## Follow-up

- 実行中に停止命令の紐付けを確定できない場合に、未停止の処理を残したまま取消しを受理しないことを確認する。統合候補の必須CIで結果を確認するまで、旧取消し試験2件を維持する。
