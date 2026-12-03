# AWOP-05-10-R6 固定 Protocol を含む署名済み DMG の実機検証

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-25T10:12:44Z

## 実行結果

固定 Protocol `529b0604741e1a0a2aecc2216fad9d601eb772d6` と Worktree Finalizer 修正を含む `awop-runner-0.1.32-darwin-arm64-signature-only.dmg` を既存の Developer ID でローカル署名した。App と Keychain Bridge のプロファイル、VM ヘルパーの仮想化権限を引き継いだ。

## 変更Path

Rust ワークスペース、`native/runner-host.swift`、`native/vm-task-host.swift` から配布物を再ビルドした。

## 検証

Rust Release、Swift Host／VM ヘルパー、TypeScript 解析のビルド、`verify-unsigned`、DMG と App の署名、SHA-256、読み取り専用マウント、同梱の契約 SHA と解析動作を確認した。隔離 HOME と一時 LaunchAgent で 0.1.31 からの更新・PAUSED 起動後の切り戻し、PID とソケットの解放、登録と Journal のバイト一致を確認した。

## Findings

署名のみのプレビューを対象にした。通常インストーラーも同じ App に対して実行し、公証不足で起動前に拒否した。

## Follow-up

正式配布の公証と実 Control Plane との統合は未実施。
