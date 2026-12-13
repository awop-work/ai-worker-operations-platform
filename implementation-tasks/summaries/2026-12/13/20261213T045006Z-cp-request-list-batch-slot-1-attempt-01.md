# cp-request-list-batch 実行Summary

- Task: cp-request-list-batch
- Worker: slot-1
- Attempt: 25421624-c3fb-4ea7-aab9-b5977ce34e7e
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-13T04:50:06.897Z

## 実行結果

scope=private を実装し、本人限定時の公開SQLを省略しました。通常一覧では契約版、対象リポジトリ、承認、Evidenceを同一トランザクション内で一括取得します。既存のHTTPテストを拡張し、指定のオフライン検査を完了しました。

## 変更Path

- crates/awop-control-plane/src/browser_requests.rs
- crates/awop-control-plane/tests/browser_auth_http.rs

## 検証

- cargo fmt --all -- --check: 成功。整形差分なし。
- cargo clippy --workspace --all-targets --locked --offline -- -D warnings: 成功。警告なし。
- cargo test --locked --offline --workspace --lib browser_requests: 成功。追加したscope解析テスト1件が合格。132件はフィルター対象外。
- cargo test --workspace --locked --offline --test browser_auth_http -- --ignored --list: コンパイル成功。9件を検出し、check_requestsを呼ぶsession_http_matches_cookie_csrf_and_persisted_transitionを確認。実DB試験は未実行。
- git diff --check: 成功。空白エラーなし。

## Findings

- 報告（未検証）: 公開一覧の補足SELECTは、有効な承認済み依頼N件に対して従来の4N本から最大4本に削減。契約版と対象リポジトリが各1本、承認とEvidenceが各1本。本人限定時は公開依頼本体を含めて0本。認可と本人分は別計算。
- 報告（未検証）: HTTP fixtureは公開投影2件、承認記録のない既存依頼1件、本人の未承認相談1件、他人・別Project・撤回済みの相談各1件。公開補足SELECTは従来の2×4＋1＝9本から4本になる計算。SQL実装から算出した値で、実測は未実施。
- 報告（未検証）: Evidenceは版一致と明示参照を一括取得し、参照先の逆引きで版ごとに重複を排除。公開条件、検証と表示順を維持。HTTP試験には共有参照、版一致との重複、明示参照のみ、非公開Artifactの除外、承認者不一致時の本人限定取得を追加。
- 報告（未検証）: scope以外のクエリパラメーターは既存挙動に合わせて無視。先行タスクの差分とテスト登録を保持。コミット・外部接続・DB操作は未実施。

## Follow-up

- Coordinatorで承認済みの専用PostgreSQL 16にMigrationを適用し、CIと同じテスト用設定で cargo test --workspace --locked --offline --test browser_auth_http -- --ignored --exact session_http_matches_cookie_csrf_and_persisted_transition --test-threads=1 を実行してください。実DBでのSQLとHTTP応答の確認が残っています。
