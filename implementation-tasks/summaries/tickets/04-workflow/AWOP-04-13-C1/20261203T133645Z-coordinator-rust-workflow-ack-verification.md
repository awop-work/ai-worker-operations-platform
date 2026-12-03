# AWOP-04-13-C1 Workflow結果の再送とACKの検証

- Worker: Coordinator
- Attempt: a709c4a1-5b7e-495b-9f9f-6cf710f695d8 の追加検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-03T13:36:45Z

## 実行結果

探索・実装結果の保存と後続処理のトランザクションに、元命令をSENTからACKNOWLEDGEDへ進める更新が入った。実PostgreSQLを使うHTTP試験で、保存済み結果を再送したときのACKを確認した。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs` の共有fixtureで、再登録する合成Executionの版番号を初期値へそろえた。

## 検証

- control-plane `3dc0c73` に同試行の差分を適用した作業ツリーで `session_http_matches_cookie_csrf_and_persisted_transition` が1件成功した。既存のローカルPostgreSQL内に隔離DBを1件用意し、80件のマイグレーションを確認して実行した。試験後に隔離DBを片付けた。
- 不一致の結果は拒否され、完全一致の再送が未ACKの命令を更新した。2回目の再送でACK時刻・版・関連行数は維持された。
- `git diff --check` は成功した。

## Findings

- 以前の試行で合成割当と監査履歴が残ったDBでは、初期状態を要求する否定系fixtureが成立しなかった。隔離DBではそのfixtureも通過した。
- 初回の探索・実装結果の各正常系と、後続処理が失敗する場合のロールバックは、この試験のACKアサーションで直接確認していない。

## 後続の検証

Workerの試行 `0734b065-8be1-47b5-9617-7be70c063fc6` で初回探索結果と派生命令ID衝突のケースが追加された。同じローカルPostgreSQL内の隔離DBで80件のマイグレーションを適用・照合し、`session_http_matches_cookie_csrf_and_persisted_transition` が1件成功した。正規初回では結果・後続命令が各1件保存されてACKが記録された。衝突時には結果と追加証拠が残らず、元命令の状態・時刻・版が維持された。再送と保存済み結果の復旧も同じ実行で確認した。隔離DBは実行後に片付けた。

## 実装段階の結果受付

Worker試行 `d71a541b-0cc4-49ef-9803-46366272e487` が正規の実装結果を初回送信し、ACK、ACK時刻と版、結果とVALIDATE命令各1件、TaskのVERIFYING遷移、同一再送後の不変性を確認するケースを追加した。現在の作業ツリーで `session_http_matches_cookie_csrf_and_persisted_transition` は1件成功、失敗0。既存ローカルPostgreSQL内の隔離DBに80件のマイグレーションを適用・照合し、探索・ロールバック・復旧・再送も同じ実行に含めた。一時DBは削除した。

## Follow-up

- WRITE予約のない旧結果、以前のより大きい試行番号での再送などの条件付き互換性と、修正を含む配布版の確認が残る。
