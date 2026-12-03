# AWOP-05-10-R6 署名済み Rust Runner の休止起動検証

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `runner`
- Updated At: 2026-11-25T03:54:47Z

## 実行結果

旧版 0.1.31 と Rust 候補 0.1.32 の App 署名を確認した。Apple Silicon の macOS で一時ラベルの LaunchAgent を設定し、新版の Swift Host から Rust Runtime を休止モードで起動した。

## 変更Path

- Runner ソースの変更なし。

## 検証

- 両 App に対する `codesign --verify --deep --strict` は成功した。
- LaunchAgent が観測した PID と、休止起動の応答に含まれる PID が一致した。応答は `PAUSED` で、常駐 Runtime の接続と会話は停止状態だった。
- 同じ合成 HOME を使う二重起動は拒否された。登録と操作 Journal の内容を起動前後で比較し、同一であることを確認した。一時ジョブは解除した。
- セキュアタイムスタンプを付けた別コピーで Apple 公証を試みたが、Apple が認証を拒否した。受付 ID と公証チケットは取得できなかった。

## Findings

- 起動試験には署名済みのプレビューを使った。正式配布物の検証、インストーラーによる `current` の切替、実登録の引き継ぎは未検証。
- 一時ジョブの解除後、合成 HOME に所有者限定のソケットが残った。停止時の後片付けは [AWOP-05-11-C6-R13](../../../../05-local-runner/tickets/AWOP-05-11-C6-R13-installed-service-graceful-stop.md) の Rust 移植で扱う。

## Follow-up

- Apple Notary Service の認証が通ることを確認してから公証を再申請する。公証済み候補を使い、インストーラーによる更新と切り戻しを検証する。
