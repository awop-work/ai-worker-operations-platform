# 招待受諾の監査障害と公開境界を検証

- Task: AWOP-02-05-D2
- Worker: coordinator
- Attempt: 手動記録 `g2-f9c1ecf-regression-batch-v23`
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-08T15:38:13Z

## 実行結果

旧招待受諾試験が確認していた監査失敗時の非開示と、失効時点を迎えた招待の公開取得拒否を、Rustの実DB試験に追加した。

## 変更Path

- `crates/awop-control-plane/tests/browser_auth_http.rs`

## 検証

- 隔離PostgreSQLで既存の `check_invite_acceptance` を直接実行し、1件成功、失敗・スキップ0件。監査の保存を拒否した場合、受諾応答にProject IDや秘密材料を出さず、招待・コード・所属・監査も変化しなかった。期限切れの招待の取得は、存在しない招待と同じ応答だった。
- 別Projectへの招待発行の拒否と非開示は、メール・受諾試験と同じPostgreSQL環境で確認した。 [配信と受諾の記録](../AWOP-02-05-D3/20261208T153813Z-coordinator-invite-mail-acceptance-parity.md)

## Findings

- 未確定だった4所見のJev判定は追加の実測後も `UNRESOLVED`。Coordinatorは旧試験とRustの応答およびDB状態を照合し、対応する局所検証が済んだと判断した。

## Follow-up

- CIでは既存のBrowser実DB試験から `check_invite_acceptance` を実行する。旧 `acceptance-and-concurrency.test.ts` の撤去はG1の受入と統合版の必須Rust DB CI成功後。
