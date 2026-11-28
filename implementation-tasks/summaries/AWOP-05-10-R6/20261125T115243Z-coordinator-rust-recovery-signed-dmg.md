# AWOP-05-10-R6 復旧実装を含む署名済み Runner DMG の検証

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-25T11:52:43Z

## 実行結果

Lease 喪失後の Checkpoint 保存、再接続、取消し後の整理を含む最終ソースから `awop-runner-0.1.32-darwin-arm64-signature-only.dmg` を作り直した。既存の Developer ID、App と Keychain Bridge のプロビジョニングプロファイル、VM ヘルパーの仮想化 entitlement を使用した。

## 変更Path

- `crates/awop-runner/` の復旧実装を含むソースから arm64 の配布用成果物を作成。

## 検証

Rust の Release ビルドと署名前の `verify-unsigned` が成功。署名後に DMG の読み取り専用マウント、App と DMG の署名、SHA-256、同梱バイナリ、固定 Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6`、同梱 TypeScript 解析の起動を確認した。隔離 HOME と一時 LaunchAgent で、0.1.31 からの更新、PAUSED 起動後の切り戻し、登録と Journal のバイト一致を確認した。

## Findings

検証対象は署名のみのローカル候補。通常インストーラーでは公証が必要で、署名のみの候補は起動前に拒否される。

## Follow-up

実 Control Plane との統合検証と正式配布時の公証は今回の作業範囲外。
