# AWOP-10-02-C0 Control Plane C1〜C10 のローカル受入

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-11-27T09:22:36Z

## 実行結果

Rust 版を固定依存から Linux amd64 向けにビルドし、配布候補を共通基盤のランタイムに保存した。配布物の SHA-256 は `6a710dc80c8f6ca1a8439feaf432112aaa244e57e0412fa475983cd96e29bde6`。固定 Protocol は `529b0604741e1a0a2aecc2216fad9d601eb772d6`。操作一覧は97件で、全操作が実装済みとして登録されている。[対象 Ticket](../../../../10-deployment-and-quality/tickets/AWOP-10-02-C0-deploy-sequence-contract.md) [前回の受入](20261127T081703Z-coordinator-control-plane-local-acceptance.md)

| 作業群 | ローカルで確認した範囲 |
| --- | --- |
| C1・C2・C7 | 既存 Schema・認証・Project 境界、Dashboard、Task 詳細、Map と解析の代表入口を合成 DB で確認した。[旧版との応答照合](../../../2026-11/27/20261127T031400Z-coordinator-control-plane-local-reference-and-read-parity.md) [ローカル検証](../../../2026-11/26/20261126T110206Z-coordinator-control-plane-rust-local-validation.md) |
| C3・C4 | 会話結果の2入口をまたぐ再送、中断予約の再開、承認・計画の保存、同時受領と指示取得を確認した。[HTTP 通し試験](20261127T080148Z-coordinator-rust-runner-compat-release.md) [中断予約の回復](../../09-interface-and-artifacts/AWOP-09-21-C14/20261127T080958Z-coordinator-rust-conversation-reservation-recovery.md) [受領・指示取得](../../06-task-assignment/AWOP-06-02-C0/20261127T040235Z-coordinator-rust-claim-route-acceptance.md) |
| C5・C6 | 実行を継続している待機 Task の統合確認結果を受理し、重複は1件に収める。停止結果の再開、Finalizer の取引の巻き戻しと Commit・Push・Draft PR の順序を確認した。[統合確認結果](../../04-workflow/AWOP-04-13-C10/20261127T091955Z-coordinator-rust-integration-waiting-ingress.md) [Finalizer](../../09-interface-and-artifacts/AWOP-09-19-C11-D2/20261127T081356Z-coordinator-rust-finalizer-rejected-command-rollback.md) |
| C8 | 暗号化添付の新旧双方向、保持・削除、Project 削除の再開、隔離先での取得・復元と旧世代の失効を確認した。解除時刻が不明な添付は保持する。[旧版照合と世代失効](../../../2026-11/27/20261127T024516Z-coordinator-control-plane-parity-regression.md) [添付保持](../../09-interface-and-artifacts/AWOP-09-08-R2/20261127T063845Z-coordinator-rust-retention-background-deletion.md) [取得と復元](../AWOP-10-03-R2/20261127T021952Z-coordinator-rust-local-backup-restore.md) |
| C9・C10 | DB 履歴検査、排出、起動停止、隔離 Linux 配布、中央配布の昇格を確認した。[DB と常駐処理](../../../2026-11/26/20261126T124657Z-coordinator-control-plane-rust-db-ci-and-drain.md) [配布経路の検証](../../../2026-11/26/20261126T163323Z-coordinator-rust-control-plane-release-promotion.md) |

## 変更Path

- `control-plane` の `crates/awop-control-plane/src/{runner_task_liveness,runner_finalizer_automatic_test,http,runner_session}.rs`
- `control-plane` の `crates/awop-control-plane/tests/http_contract.rs`、`README.md`

## 検証

- 反映したソースと検証用のソース、Cargo.lock、SQL を照合した。Rust の通常テスト143件、Clippy、整形、両リポジトリの差分検査が通過した。
- Linux amd64 で隔離 PostgreSQL の対象試験4件と、統合確認・自動 Finalizer の追加反復3回が通過した。
- 固定依存のオフライン Release ビルド、2回の梱包のバイト一致、ELF、マニフェストと SHA-256、SQL 79件と操作一覧97件を確認した。
- 配布物から空の PostgreSQL に migration 79件を適用した。プレビューで Health と公開入力エラー4件、サービスモードで Health、排出状態と正常終了を確認した。

## Findings

既存 README の移植途中の記述を実装に合わせて更新した。固定旧版の影響分析 API は保存結果の参照入口であり、独立した再分析の送信処理を呼び出す本番入口はなかった。

## Follow-up

実 Runner・Web との結合、ホスト型 CI、VPS での動作、配布先の切替・切戻しはユーザー指定の後工程で確認する。
