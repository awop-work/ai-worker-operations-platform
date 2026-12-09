# 会話の旧要求再送とProject分離を検証

- Task: AWOP-09-21-C14
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v23`
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:38:13Z

## 実行結果

既存のWeb会話の再接続試験に、後続ターンの保存後に最初の要求を再送する条件と、同じ利用者が所属する別Projectから元の依頼を参照する条件を加えた。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 隔離PostgreSQLで `web_conversation_preserves_one_operation_through_runner_reconnect` が成功1件、失敗・スキップ0件。認証付きWeb要求とRunner結果を2回ずつ保存した後、初回キーの再送を拒否した。別Projectと元の依頼IDを指定したGET・POSTも拒否した。メッセージ・命令・結果各2件と命令本文を維持した。
- v22で当該試験を実行し、v23では会話試験の差分が同じことを確認した。RustのテストビルドとClippyが成功。

## Findings

- 命令と結果の検索はProject、依頼、依頼者を絞ったSQLで行う。旧版の内部ストアへの直接呼出しに対応する製品上の分離をHTTPから確認した。 [旧試験との照合](../../../2026-12/08/20261208T151016Z-review-g2-create-and-conversation-final-gates-slot-2-attempt-01.md)

## Follow-up

- 旧 `conversation-delivery.test.ts` は条件付き撤去候補。G1の受入と統合版の必須Rust DB CI成功を撤去の条件とする。
