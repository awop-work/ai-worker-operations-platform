# Runner R8 の未署名バンドルと切戻しの事前検証

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-24T09:20:33Z

## 実行結果

Rust 移行計画 §7 R8 と §12 に沿い、一時ディレクトリで切戻し手順とバンドル構成を検証した。既存の事前検証と判断条件は [R8 切戻し事前検証](20261124T075324Z-coordinator-rust-r8-rollback-preflight.md) を参照。

## 変更Path

- Runner の作業ツリーへの追加はなし。Rust の状態照会候補、バンドル、切戻し試験は一時領域で作成した。

## 検証

- Rust の導入と切戻しを組み合わせた合成テストは9件成功。起動前の失敗では確認済みスナップショットを使用した。稼働後の失敗では、停止と旧版互換性が確認されるまで切り替えを保留し、確認後も最新 Journal と同じ登録を保持した。結合テスト SHA-256 は `6c821850948c`。
- 停止の確認と切替ロックを加えた候補でも合成11件が成功。停止を確認できないときはスナップショットや現行版を操作せず、競合する切替も現行版を変更しない。候補 SHA-256 は `install.rs ca93e38a6651` と `update.rs ec5229bfea4f`。
- 実際の Rust RegistrationStore と Journal を使った別の試験は8件成功。旧 Runner の Journal v1 パーサーが切替前後の両方を読み取り、稼働後に保存した通知済みの結果と更新前の記録を確認した。
- 新 Swift Host、Rust 実行ファイル、限定 Node 解析 bridge を一時バンドルに配置。Host、Rust、VM 補助実行ファイルは arm64 Mach-O。App と Keychain Bridge の Bundle ID は `app.awop.runner`。旧 Node Runner を置かず、固定 bridge で合成 TypeScript の CodeGraph v1 の生成に成功した。
- 未署名 manifest の照合・ステージ作成候補（SHA-256 `1dcde7fb8716`）で合成5件と組み立てた arm64 バンドル1件が成功。外側と埋込 manifest、App と Keychain Bridge の識別子と版、固定 Protocol revision、Node の版と TypeScript 解析入口を照合した。旧 Runtime の同梱や、未署名配布で外側 manifest が署名済みを名乗る場合を拒否した。必要なファイルだけを配置したステージでも、Swift Host 経由の Rust のヘルプと限定解析が動いた。
- 最初のバンドルの `status` は旧 JavaScript Runtime を参照して終了コード1になった。後続の Rust 状態照会候補は、認証情報を模擬したポートで、登録なし、Credential なし、登録済み、破損登録を検証した。合成 App でも Swift から Rust を呼び、未登録の表示と `ai-agent check/status/set` の互換結果を確認した。候補 SHA-256 は `main.rs 3fd24bbaf7b9`、`runtime/status.rs b9918192c59b`。
- AI CLI の読み取り専用確認候補（SHA-256 `ff6408b0d216`）で合成3件が成功。旧版と同じ引数と応答項目、未導入、未認証、子孫プロセス停止未確認を検証した。
- 合成バンドルの検証では Keychain Bridge と VM 補助実行ファイルを呼び出していない。署名、notarization、DMG、LaunchAgent、実登録・更新は未実施。

## Findings

- Runner 基準 `84ab9b88b281` の `src/installation/installation-lifecycle.ts` には、更新後の起動に失敗した場合に停止確認の失敗を無視し、更新前の状態を復元する分岐がある。新 Runtime が先に操作を実行した場合、最新 Journal と外部操作の記録が旧スナップショットで失われるおそれがある。
- 試験バンドルは構造と限定解析の成立を確認するためのもの。旧 Runtime を呼ぶ導入、起動、更新、解除、設定の入口が未移植で、配布できる状態には達していない。

## Follow-up

- R7 の実サービス統合と認可の受入後、R8 の Swift Host と実導入を接続する。旧 Runtime に依存する入口を移し、R8 導入テストで保存状態全体と停止確認を検証する。
- 通常 CI の未署名検証でバンドル内の Rust・限定解析の実行を確認する。署名、notarization、DMG、Keychain と実更新は既存の Release gate で扱う。
