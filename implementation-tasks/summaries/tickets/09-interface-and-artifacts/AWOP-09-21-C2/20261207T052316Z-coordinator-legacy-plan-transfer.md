# AWOP-09-21-C2 実行Summary

- Task: AWOP-09-21-C2
- Worker: coordinator
- Attempt: 旧Control Planeで保存した複数Taskの計画をRustへ引き継ぐ検証
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-07T05:23:16Z

## 実行結果

旧TypeScript版 `7712161` の本番と同じ送受信構成で、承認済みのRunner結果を保存した。計画には明示IDを持つTaskと、旧版がIDを付けたTaskがあり、後者は前者に依存する。隔離PostgreSQLにPlanとGroup各1件、Task 2件、依存辺1件、Queue 2件、適用済みの結果1件が保存された。

Rust版 `3dc0c73` ベースの隔離作業コピーを、配布版と同じProtocol `c0fc610` に固定して同じDBにつないだ。認証付きの `/api/runner/v1/conversation/results` へ同じ結果を送ると、`DUPLICATE` と元の結果IDが返った。依存辺だけを取り除いた結果は `CONFLICT` になった。どちらの送信後も、Plan、Group、Task、依存辺、Queue、競合判定、Command、結果の保存内容は変わらなかった。

## 変更Path

- なし。検証コードは共通開発基盤に保存し、一時差分を検証用作業コピーから取り除いた。

## 検証

- TypeScriptは `node --import ./node_modules/jiti/lib/jiti-register.mjs --test` で、既存の承認結果試験を基にした検証を1件に絞って実行した。Rustは `cargo test -p awop-control-plane --test g2_legacy_plan_transfer --locked --offline -- --ignored --nocapture --test-threads=1` で引継ぎを検証した。各1件成功、失敗・skipなし。
- 両方の試験で80件のMigrationを適用した同じローカル専用DBを使った。試験後に専用DBと合成認証情報を削除した。

## Findings

- 旧版の結果受信には、固定旧版の `tests/integration/request-intake-conversation.test.ts:523` と同じ送受信構成およびRunner認証を使い、認証済み結果を同一プロセス内で配送した。Rustでは認証付きHTTPルーターを通した。
- この検証は、[初期Plan結果の競合試験](./20261207T050102Z-coordinator-rust-initial-plan-race.md)に残っていた、旧版で保存済みの複数Taskと依存グラフの引継ぎを対象とする。

## Follow-up

- Staging、外部CI、実プロセス再起動はこの検証の対象外。一般Taskの実機受入はG1の条件として引き続き確認する。
