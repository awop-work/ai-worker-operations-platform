# AWOP-02-05-D2 招待受諾時の権限失効とロールバック

- Task: AWOP-02-05-D2
- Worker: Coordinator
- Attempt: G2の旧Critical DB試験との照合
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T08:33:07Z

## 実行結果

`4bf524c` を基準とするローカル候補で、招待発行者が管理者権限を失った場合と、受諾記録の監査書き込みが失敗した場合を既存の認証付きHTTP試験へ追加した。どちらもInvite、確認コードの状態と試行回数、MembershipとAuditの件数が維持された。障害を除いた後の並行受諾は、成功とMembershipの作成が1件ずつだった。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 既存の `check_invite_acceptance` を直接呼び出した専用PostgreSQLの試験は1件成功。製品コードに差分はない。
- ブラウザ一括試験は招待関連を通過した後、初期解析の結果受領で期待204に対して409が返り失敗。原因は未確定。同じ一括試験は再実行していない。
- `cargo +stable fmt --all -- --check` と `cargo +stable clippy --workspace --tests --locked --offline -- -D warnings` が成功。

## Findings

- Rustの既存必須試験には、並行受諾とCode消費の検証があった。旧 `acceptance-and-concurrency.test.ts` の権限失効と監査失敗の2条件を今回補った。[固定版の部分照合](../../../2026-12/08/20261208T081652Z-review-g2-critical-ci-project-membership-4bf524c-slot-2-attempt-01.md)
- `finding-7` のJev修正要否は `UNRESOLVED`。Coordinatorは旧試験、正式Ticket、今回の実測から、旧ゲートの撤去前に2条件の回帰試験を引き継ぐ必要があると判断した。

## Follow-up

- GitHub CIへの反映は保留中。別の旧試験にある配信失敗・再発行、期限・Project境界は引き続き照合する。
