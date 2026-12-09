# AWOP-04-13-C10 実行Summary

- Worker: `coordinator`
- Attempt: Human Gateによる統合確定の制限を実DBで検証
- Outcome: `completed`
- Execution Repository: `control-plane`
- Updated At: 2026-12-07T11:17:30Z

## 実行結果

既存のRust認証済みHTTP試験で、対象Taskに未解決のHuman Gateがある間は統合確認が409となり、履歴・監査・Taskの版と完了条件が変わらないことを確認した。同じGateを承認すると、別TaskのGateが未解決のままでも対象TaskはDONEになった。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs` — 既存の統合確認試験内に41行追加した。元の本文、製品コード、CI定義を保持した。

## 検証

- `cargo test -p awop-control-plane --locked --offline --test browser_auth_http session_http_matches_cookie_csrf_and_persisted_transition -- --ignored --exact --test-threads=1` が1件成功し、失敗・スキップは0件だった。移行SQL 81件を適用した専用PostgreSQLを、合成初期解析の試験と共有した。二つの試験には別のDBを使い、終了後にコンテナの削除を確認した。
- `git diff --check`と対象ファイルの`rustfmt --edition 2024 --check`が成功した。追加ブロックを外した場合のblobは変更前の `020e4255` と一致した。検証した変更後のblobは `69518bf2`。

## Findings

- Task IDの主キーとGateのProject／Task複合外部キーにより、別Projectに同じTask IDのGateを作れない。既存の別ProjectへのHTTPアクセス拒否を保持した。
- [Workerの実行Summary](./20261207T111637Z-slot-1-attempt-01.md)および[合成初期解析の実行記録](../../11-release-plan/AWOP-11-02-R2/20261207T111705Z-coordinator-rust-synthetic-demo-action.md)。

## Follow-up

- 同じRust試験が統合版のGitHub Actionsで成功することを確認してから、旧TypeScriptの専用CIを撤去する。
