# AWOP-04-13-C1 旧結果継続ゲートの統合候補

- Worker: Coordinator
- Attempt: 手動記録／旧11ケースの追加照合と不足ケースの確認
- Outcome: `completed`
- Execution Repository: `control-plane`、`spec`
- Updated At: 2026-12-08T05:47:17Z

## 実行結果

旧結果継続ゲート11ケースに対応するRust試験とローカル実行記録を照合した。Evaluator結果を所属失効後に再送すると拒否され、結果・命令・証跡・Taskの状態が保持された。同じSnapshotでFinalizer命令の保存を失敗させると、命令も配信済み証跡も残らず、障害解除後に回復処理がCOMMIT命令を1件保存した。

Checkpointの照合元を失効させた場合は、新規受理と保存済み結果からの再試行のどちらも、Checkpointを発行しなかった。Task、Execution、結果、証跡、Gate、Claim、Leaseと履歴は照合前と一致した。Scope停止の4分岐の巻き戻しは既存試験で確認済みだった。

取得済みの `develop` の `90c0bd4` を基準とする5ファイルの差分を用意した。登録作業ツリーのCIも、合成解析のRunner固定先を通常PRで試験済みのマージ版 `ac3e22e8` に揃えた。

## 変更Path

- Control Planeの `crates/awop-control-plane/tests/browser_auth_http.rs` と `.github/workflows/ci.yml`
- specの `docs/migrations/rust/compatibility-matrix.md` と `docs/migrations/rust/feature-inventory.md`

## 検証

- 基準版に候補のRust差分を重ね、81件の移行を適用した専用PostgreSQLで `session_http_matches_cookie_csrf_and_persisted_transition` が成功1件。失敗・無視0件。専用DBとロールを削除した。
- Control Planeの登録作業ツリーで `cargo +stable fmt --all -- --check`、`cargo +stable clippy --workspace --all-targets --locked --offline -- -D warnings`、対象の `git diff --check` が成功した。候補と作業ツリーのCI定義はYAMLの読込とDBステップの `bash -n` が成功した。
- 候補は基準のインデックスに対する `git apply --cached --check` が成功した。Rustと移行入力は基準版と候補の4ファイルの集合に一致した。差分のSHA-256は `c53107d223b69c8d5632b276c274a7ca8a253550b793c081bcc0759956f54e52`。

## Findings

- [ケース別の照合](../../../2026-12/08/20261208T054102Z-review-g2-result-continuity-coverage-after-batch-slot-1-attempt-01.md)はpartialのため `changes_requested` とした。CoordinatorがScope停止のループ内の巻き戻し試験を確認し、未確認だった2ケースの拒否・回復を追加した。
- G1で必要な非空の受付済み状態の保持について、別のStaging配布も照合した。同じ待機項目のID・状態・版を切替前後で比較した記録は確認できなかった。現行の排出・readinessを前提に、次回比較する項目を互換性台帳へ記録した。[既存のStaging配布の照合](../../../2026-12/08/20261208T054055Z-review-g1-staging-waiting-receipt-cutover-evidence-slot-2-attempt-01.md)

## Follow-up

- 統合候補のGitHub Actionsと、次の承認済みStaging配布で待機項目の保持を確認する。旧ゲートの撤去にはG1の受入と代替CIの実走結果が必要。
