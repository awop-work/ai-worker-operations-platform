# AWOP-09-21-C14 実行Summary

- Task: AWOP-09-21-C14
- Worker: coordinator
- Attempt: Rust会話結果の保存失敗・再送と安全停止履歴の検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T05:15:40Z

## 実行結果

旧C14の検証に対応する2条件を、Rustの既存の認証済みHTTP試験に追加した。

- 結果保存のCommit時に、対象の合成結果だけを拒否した。依頼version、質問、監査、結果の件数はすべて変更前のままだった。同じ結果を送り直すと一度だけ適用され、さらに再送すると `DUPLICATE` を返した。
- 安全停止の結果を受理した後に、同じ保存状態からRunnerとBrowserのルーターを再構成した。同じ結果を再送しても命令に対応する応答は増えず、停止メッセージは履歴に1件だけ表示された。返信待ちは解除された。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs` の会話試験。会話結果を処理する製品コードに変更はない。

## 検証

- Protocol `c0fc610` のControl Plane作業ソースと80件のMigrationを適用した専用PostgreSQLで、`session_http_matches_cookie_csrf_and_persisted_transition` は1件成功、失敗・skipなし。試験用DBとロールは実行後に片付けた。
- 同じ会話試験の追加分だけを登録作業ツリーへ反映した。整形出力が試験時の内容と一致することと、対象ファイルの `git diff --check` を確認した。

## Follow-up

- この試験はルーターと状態の再構成までを扱う。Stagingでのサービス再起動を伴う試験とGitHub CIは未実施。
