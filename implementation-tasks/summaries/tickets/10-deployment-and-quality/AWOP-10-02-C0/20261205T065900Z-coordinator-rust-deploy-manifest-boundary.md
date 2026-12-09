# AWOP-10-02-C0 Rust版の配布前検査

- Worker: coordinator
- Attempt: 手動確認
- Outcome: partial
- Execution Repository: spec
- Updated At: 2026-12-05T06:59:00Z

## 実行結果

Stagingと本番のRust Control Plane配布でも、SSH接続前のマニフェスト検査をNodeで実行している。配布ジョブ側では `awop-ops` が同じダイジェスト方式を持つため、両環境の検査を共通Rust CLIに移す範囲を決めた。[Specialistの報告](../../../2026-12/05/20261205T065023Z-review-g2-rust-control-plane-deploy-node-validation-slot-1-attempt-01.md)

## 変更Path

なし。

## 検証

- 現在の `deployment/staging/deploy.sh`（`4996e33c`）と `deployment/production/deploy.sh`（`db950aac`）のNode検査を、同じ合成アーカイブとunitで実行した。両方で正しい記録を受理し、ダイジェスト、Commit、スキーマ、Release ID、元Release ID、配布対象、環境URLの各不一致を拒否した。SSH接続は実施していない。
- `awop-db` の正しい実装はControl Planeの `crates/awop-control-plane/src/bin/awop-db.rs`。移行計画の照合にはDB認証が必要で、アーカイブの検査より前に使える検証器は現行配布から確認できなかった。

## Findings

- 改訂2の実装中に、旧Node処理とRust CLI（`release.rs`、`27ed25e1`）を同じ合成ファイルで照合した。Stagingと本番の両方で、整数表記 `3` は同じ出力になった。旧処理が受け入れた `3.0` と `3e0` は、このRust版では拒否された。受け入れ前にJSON数値としての扱いをそろえる必要がある。

Jevの次の確認先の提案はいずれも閾値未満だった。以下の判断は該当ソースと試験に基づく。

| 指摘 | Jev | 根拠と次の確認 |
|---|---|---|
| 1. ジョブ側のマニフェスト | REQUIRED_FIX 0.17、要件 0.58 | 両ジョブのNode処理を現行入力で再現した。共通Rust検査へ移す。 |
| 2. VPSの初期検査 | UNRESOLVED 0.63、要件 0.38 | 両remote-deployで配布物を展開する前にNodeが必要。信頼済みの検証器の取得方法は未確定。 |
| 3. 成功記録と互換性 | UNRESOLVED 0.29、要件 0.34 | remote-deployが試行と直前の成功記録を確認する。移植時は記録と停止条件を照合する。 |
| 4. アーカイブの検査順 | NO_FIX 0.20、要件 0.45 | 両remote-deployで展開前検査を確認した。Rustへの移行時も順序を保つ。 |
| 5. ジョブ側のRustツール | UNRESOLVED 0.35、実装 0.33 | `release.rs` の既存ダイジェストを両ラッパーで再利用する。 |
| 6. 同梱されたDB CLI | FOLLOW_UP 0.15、要件 0.36 | `awop-db.rs` の移行計画はDB前提。VPSの展開前検査の代替は未確定。 |
| 7. preflightの時期 | REQUIRED_FIX 0.36、実装 0.23 | 両Workflowはビルド前にpreflightを行う。次の段階ではその時点で利用できる検証器を確認する。 |
| 8. Rust化の範囲 | FOLLOW_UP 0.45、要件 0.38 | 配布ツールのRust化と信頼境界の維持が要件。ジョブ側の検査を先に進め、VPS側は別途検証する。 |
| 9. フェイルセーフ | UNRESOLVED 0.61、実装 0.33 | 不一致は現在もSSH接続前に拒否する。両環境で同じ拒否条件をRust化後に検証する。 |
| 10. 模擬配布の試験 | UNRESOLVED 0.73 | AWOP-10-02-C1の同じfixtureは実行済み。ラッパーの変更後に対象だけを再検証する。 |

## Follow-up

AWOP-10-02-C0改訂2で、既存CLIへの接続と両環境の新旧同等性を確認する。VPSで稼働するスクリプトへの反映は未実施。
