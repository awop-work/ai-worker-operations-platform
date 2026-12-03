# AWOP-08-09-C0 Rust Map 変更承認の引き継ぎ

- Worker: coordinator
- Attempt: 隔離 PostgreSQL・HTTP 検証
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T07:37:44Z

## 実行結果

既存の Human Gate API で Map 変更承認を Requester または Project Admin へ引き継ぐとき、承認者 ID と役割を同じ取引で保存する。旧形式で役割が更新されなかったデータも、履歴の引き継ぎ先と現在の対象者を確認して Dashboard に表示する。

## 変更Path

- `crates/awop-control-plane/src/human_gate_decision.rs`
- `crates/awop-control-plane/src/browser_dashboard_map_approval.rs`

## 検証

- 旧 TypeScript の Map 変更承認 Fixture を複製した隔離 DB で、権限外のメンバーへの割当拒否、管理者への引き継ぎ、旧形式の読み取り、引き継ぎ先での承認を HTTP 経由で確認した。
- 承認前後で現行 Baseline が維持された。変更を含む候補で fmt と Clippy が成功した。

## Follow-up

現在の DONE の契約は Phase 1 のまま。旧版の独立した増分適用処理は移植を継続する。
