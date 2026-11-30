# Runner R2 Repository 設定・再認証・HTTPS の互換検証

- Worker: Coordinator
- Attempt: ローカル独立検証
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-23T23:09:10Z

## 実行結果

Runner 基準版 `84ab9b88`、固定 Protocol `a716dbb4` に対して Repository 設定、明示的再認証、本番用 HTTPS adapter の受入判断を行った。

## 変更Path

- 独立検証による製品変更なし。

## 検証

- `repository_setup.rs`（SHA `3371bf0e`）の6件を旧版と照合。通常と既知メタデータの受理、無効／不一致の識別子の診断、表示名の U+FEFF／U+0085、Binding 保存回数が一致。
- `credential_reauthentication.rs`（SHA `7aef9c1c`）の旧版比較。Authority 応答待ちで期限を迎えた場合、両版とも `CREDENTIAL_EXPIRED` を返し、Keychain と登録世代を書き換えない。復元・削除・失敗時の停止処理も確認。
- `transport/production.rs`（SHA `826e2e85`）を合成 HTTPS で実行。Credential operation ごとの送信ヘッダー、日時と応答、Session の世代と schema、手動 PAUSED、Availability 応答後の登録再読込が期待どおり。
- 旧 Runner の HTTP fixture 118件、再認証と非同期の24件に合格。固定依存の Rust 1.99.1 offline locked build、書式、差分検査に合格。

## Findings

- 旧版では有効形式の未対応 schema と、不正な schema を区別する。Rust adapter でも前者は stale、後者は応答不正となる。
- Worker の現行報告と Coordinator の実行結果を照合。根拠は `20261123T223410Z-rust-r2-runner-repository-setup-slot-2-attempt-02.md`、`20261123T223839Z-rust-r2-runner-reauth-slot-1-attempt-03.md`、`20261123T223626Z-rust-r2-runner-production-clients-slot-1-attempt-03.md`。

## Follow-up

- 旧保存状態を使う起動と App コマンドへ各部品を配線する。製品の本番接続や配布はこの検証の対象外。
