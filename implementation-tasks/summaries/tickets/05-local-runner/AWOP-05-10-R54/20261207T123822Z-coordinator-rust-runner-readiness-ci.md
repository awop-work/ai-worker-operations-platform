# AWOP-05-10-R54 実行Summary

- Worker: `coordinator`
- Attempt: 旧DEMOの受領準備をRust HTTP回帰に反映
- Outcome: `partial`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-07T12:38:22Z

## 実行結果

旧DEMOの受領準備を、既存のRustのRepository認可、セッション確立、設定完了と再照合の試験に対応させた。設定完了直後にDBへ `ENABLED`、`PAUSED` と設定完了時刻が保存されること、現在Sessionの再照合後に `ENABLED`、`AVAILABLE`、`READY` が返ることを既存のRust HTTP試験で確認した。

## 変更Path

- control-planeの `crates/awop-control-plane/tests/browser_auth_http.rs`。
- specの `docs/migrations/rust/compatibility-matrix.md`。

## 検証

- [Worker報告](./20261207T123509Z-slot-1-attempt-01.md)と2か所の差分を照合した。既存作業ツリーの他の変更と分離して検証ブランチに適用し、整形と差分検査に成功した。
- 既存ローカルPostgreSQLに81件のMigrationを適用した専用DBで `session_http_matches_cookie_csrf_and_persisted_transition` が1件成功した。失敗・スキップは0件。今回作成したDBとロールを削除し、Worker報告を受け入れた。
- 旧DEMOのProject作成と初期解析に対応する追加試験も含め、検証ブランチを `a9773e6` に更新した。[変更後の手動CI](https://github.com/awop-work/awop-control-plane/actions/runs/47822116539)が実行中。前版 `52dbf82` の[手動CI](https://github.com/awop-work/awop-control-plane/actions/runs/47814544822)は完了・成功した。

## Findings

- [受領準備の比較レビュー](../../../2026-12/07/20261207T123000Z-review-g2-r54-runner-readiness-coverage-slot-2-attempt-01.md)を受け入れた。旧DEMOは試験内でCredentialを作成するため、利用者のPairing Code登録の検証とは別になる。Rustの既存試験はRepository認可と現在Sessionの成立を別ケースで確認する。

## Follow-up

- 更新した検証ブランチの合成初期解析とDB試験の結果を確認する。通常PRにおける既存権限での合成回帰実行と、旧CIの撤去は残る。
