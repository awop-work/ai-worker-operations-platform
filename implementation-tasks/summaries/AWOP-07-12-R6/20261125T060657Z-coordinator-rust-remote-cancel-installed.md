# AWOP-07-12-R6 Rust Runner の Remote Cancel 常駐処理

- Worker: Coordinator
- Attempt: 起動経路への組み込み
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T06:06:57Z

## 実行結果

常駐サービスに、保存済みの結果再送、通知済み Revert の確認、新規 claim の順で処理するループを組み込んだ。PR close、ブランチ削除、Revert の作成は、現在の登録とセッション、ローカルの Repository Binding、期限内の claim を確認し、Journal に新規操作を保存した場合だけ実行する。失われた応答は観測で取り直す。ブランチ削除には期待 OID を Git の更新条件にも渡す。

取得し直した claim の対象が同じ場合、結果の観測を再確認し、配送する attempt ID のみを新しい値にする。以前に記録した操作意図と結果を保存したまま、受領が確認できた後に通知済みとする。古い世代、異なる対象、結果不明で解放を確認できない処理では次の操作を停止する。

## 変更Path

- `crates/awop-runner/src/cancel/handoff.rs`、`cancel/remote_git.rs`、`cancel/mod.rs`
- `crates/awop-runner/src/runtime.rs`、`runtime/installed_remote_cancel.rs`、`runtime/revert_delivery.rs`
- `crates/awop-runner/src/cli_adapters/process_io.rs`、`diagnostics.rs`

## 検証

- 固定依存の Runner ライブラリテスト232件、統合テスト2件が通過した。親から呼び出す子プロセス用エントリ2件は単独収集から除外される。Rust の整形と差分確認を実施した。
- 合成テストで、再起動後の同一操作再送、claim の更新、対象の差し替え、処理中の Revert、変更済み PR の拒否を確認した。
- ローカルの使い捨て Git リポジトリで、期待 OID と異なる削除を拒否し、一致する削除だけが通ることを確認した。外部 Git プロバイダーの実操作は未実施。
- 上記差分を重ねた VM 候補ではライブラリテスト236件、統合テスト2件が通過した。ローカル Protocol 候補のため、埋め込み Git リビジョンの一致検査1件を除外した。

## Follow-up

- Control Plane の実セッションで claim、応答喪失後の再 claim、永続結果の受領を検証する。
- VM 側の最新候補パッチは `runner-lease-installed-vm-r4-candidate-20261125.patch`。SHA-256 は `441aaa74548daf3f1f47713fe136dc9fa30c6714a5e43eef130557acef6844e5`。更新版 Protocol の固定リビジョンが必要。
