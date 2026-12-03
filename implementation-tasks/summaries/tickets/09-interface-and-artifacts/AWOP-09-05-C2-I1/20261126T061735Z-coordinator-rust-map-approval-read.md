# AWOP-09-05-C2-I1 実行Summary

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-26T06:17:35Z

## 実行結果

既存の Map Change Approval を Dashboard と Task Detail に表示する。現在世代の Map と Change Set、Node・Task Impact、検証・統合証跡、Gate の対象と現在の承認者を同一トランザクションで照合する。閲覧対象は承認者と対象 Task の Assignee。固定の公開契約に合わせ、Dashboard の初期解析欄から余分な項目を除いた。

## 変更Path

- `crates/awop-control-plane/src/browser_dashboard.rs`
- `crates/awop-control-plane/src/browser_dashboard_details.rs`
- `crates/awop-control-plane/src/browser_dashboard_map_approval.rs`
- `crates/awop-control-plane/src/browser_dashboard_maps.rs`
- `crates/awop-control-plane/src/integration_evidence.rs`

## 検証

- 旧版の Map Change Approval の統合テストは、隔離 PostgreSQL で1件成功、skip 0。
- 同じ合成データで旧版と Rust 版の `mapChangeApproval` の全項目が一致した。承認者の Dashboard と Task Detail に Gate version、3つの操作、証跡2件が表示され、読み取りによる Gate の変更はなかった。
- 別の参加者に承認と Gate の詳細を返さないことを確認した。古い Map 版、確認済み統合証跡の欠落、Gate の選択肢の不一致では承認を表示しなかった。
- `cargo fmt --all -- --check`、`cargo clippy --workspace --all-targets --locked --offline -- -D warnings`、ワークスペースの通常実行124件が成功。合成 DB の対象検証は別に実行した。

## Findings

- 初期解析データがある Task で、Dashboard 内の固定 ABI に含まれない2項目が応答全体を503にしていた。解析状態の判定は既存の内部値を使い、公開レスポンスを固定契約に合わせた。
- この受入は承認の再照合と表示に限る。Map Change Approval 後の Baseline への適用と DONE への連携は対象外。

## Follow-up

- 既存の承認・差し戻し・再提出から Baseline の更新へ至る状態遷移を、最新 Map と Remote の再照合を含めて確認する。
