# review-finalizer-remaining-branches-dec03r 実行Summary

- Task: review-finalizer-remaining-branches-dec03r
- Worker: slot-1
- Attempt: 5a5b7b5c-8341-4e07-9098-376e532eada6
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T06:21:00.667Z

## 実行結果

固定版の旧実装とRust実装、および指定4資料を確認した。既存13条件の公開v2配送結果と2条件の応答差は整理できたが、指定4ファイルの全実行時分岐をRustの本番入口・応答・保存件数に対応付ける証拠は不足している。

## 変更Path

- なし

## 検証

- 固定版26d9455 / 81a55d6のソースと指定4比較資料の読み取り: 実施。比較資料4件はspec作業ツリーの未追跡ファイルであり、Git固定版の資料としては確認できない。
- テスト実行: 未実施。読取り専用のレビューであり、既存資料に記録された結果を根拠とした。

## Findings

- 報告（未検証）: 観測・既存13条件の共通入口：比較資料は旧版・Rust版の公開claim／deliveryを使用する。Rustの配送入口は crates/awop-control-plane/src/runner_finalizer_queue.rs:24、:459。資料自身が、旧v1結果保存・再観測ヘルパーはこの公開v2試験の対象外と明記しているため、13条件を指定のv1照合関数の直接試験とは扱えない。根拠：docs/migrations/rust/2026-11-30-parity/finalizer-and-restore-tests.md。
- 報告（未検証）: 対応済み・同一結果の再送3条件：COMMIT、PUSH、DRAFT_PRとも旧／Rustの初回は200 ACCEPTED、再送は200 DUPLICATE。段階状態はそれぞれ SUCCEEDED/PENDING/なし、SUCCEEDED/SUCCEEDED/PENDING、SUCCEEDED/SUCCEEDED/SUCCEEDED。既存監査は両版とも0件。Rustは成功済み命令を段階ごとに処理済みとし、旧版はこの比較では全段階成功時にまとめて処理済みとした。根拠：docs/migrations/rust/2026-11-30-parity/finalizer-delivery-replay-and-audit.tsv。
- 報告（未検証）: 対応済み・別の結果IDで再送3条件：全段階で旧／Rustとも初回200 ACCEPTED、再送200 REJECTED／OPERATION_RESULT_MISMATCH。段階状態と既存監査0件は同一結果の再送と同じ。処理済み記録は旧／Rustで上記と同じ差がある。根拠：同TSV。
- 報告（未検証）: 対応済み・リモート状態不明の後に同じ結果IDで成功を送信する3条件：全段階で旧／Rustとも初回200 ACCEPTED、再送200 REJECTED／OPERATION_RESULT_MISMATCH。状態は対象段階がSAFE_STOPPED、先行段階はSUCCEEDED、後続は未発行。既存監査は両版0件。Rustは成功した先行命令を処理済みとし、旧版はこの比較では処理済み記録なし。根拠：同TSV。
- 報告（未検証）: 対応済み・既存監査2条件：COMMITの既存監査が成功を記録する場合、および失敗を記録して照合値も異なる場合のいずれも、旧／Rustは初回200 ACCEPTED、再送200 DUPLICATE、COMMIT SUCCEEDED／PUSH PENDINGで、既存監査を1件に維持した。旧は処理済み記録なし、RustはCOMMITを処理済みとした。根拠：同TSV。
- 報告（未検証）: 確認した移植差分・保存済み結果の照合値列のみ変更：旧は再送200 REJECTED／OPERATION_RESULT_MISMATCH、Rustは503 FINALIZER_COMMAND_QUEUE_UNAVAILABLE。結果ID列のみ変更：旧は200 DUPLICATE、Rustは同503。初回は両版200 ACCEPTED、状態はCOMMIT SUCCEEDED／PUSH PENDING、既存監査0件。Rustは保存本文と列のID・digestの整合を先に検査する。根拠：同TSV、crates/awop-control-plane/src/runner_finalizer_queue.rs:415。
- 報告（未検証）: 観測・指定旧実装：finalizer-commit-result-reconcile.ts:461は操作ID不一致、Snapshot等の不一致、認証失敗、UNKNOWN、差分不一致、成功を分類する。同:641の保存境界はSnapshot不一致を保存せずWAITINGとし、その他の対象結果を保存する。finalizer-push-pr-result-reconcile.ts:591,611,775は認証、UNKNOWN、リモート更新、Snapshot不一致、成功と保存を分類する。指定された旧v1 reconciler生成関数の本番呼出しは、検索したsrc/control-server内では見つからなかった。
- 報告（未検証）: 観測・順序と監査：finalizer-push-pr-sequencing-contract.ts:565,715,742はCommit結果を検査してPush命令を、Push結果を検査してDraft PR命令を作る。finalizer-safety-audit.ts:594の境界は監査入力を事前検証するが、execute内で監査appendを呼ばない。tests/unit/awop-04-13-finalizer-audit-continuation.test.tsは成功継続とUNKNOWN停止でappendが0件であることを確認している。
- 報告（未検証）: 資料の対応範囲：finalizer-continuation-roundtrip.tsvは継続JSONの18組の生成一致と旧読取受理を記録する。finalizer-commit-wire-digests.tsvは20条件で配送用digestが一致し、旧内部命令の重複判定も記録する。いずれも各結果照合分岐のHTTP応答や保存件数を示す証拠ではない。
- 報告（未検証）: 未確認：Commitの認証失敗・Snapshot不一致・内容不一致、Push／Draft PRの認証失敗・リモート更新・成功条件不一致、および順序拒否について、指定旧関数からRust本番入口への個別対応と応答／保存件数を確定できない。比較資料の13条件は公開v2配送であり、これらの旧v1分岐を網羅しない。

## Follow-up

- 不足入力：上記未確認条件ごとに、旧v1分岐とRust本番配送に同じ結果を与えた際の入口・応答・保存／監査件数を記録した比較表を1点提供してください。
