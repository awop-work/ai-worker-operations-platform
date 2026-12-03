# AWOP-09-19-C11-D1 Rust Finalizer と Worktree 所有の照合

- Worker: Coordinator
- Attempt: 手動記録
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-25T07:19:25Z

## 実行結果

R4 の Finalizer を、実行ホストが発行した Task 専用 Worktree に接続した。現在の Runner 登録、Owner、Restore Generation、承認済み Root、Repository Binding を照合してから認証済みの Finalizer claim を取得し、実行直前にも照合する。Task と同じ実行枠を確保し、claim の期限または権限の失効を検出したら所有プロセスに停止を要求する。

操作の意図と結果を Journal に保存する。通知への認証済み応答が保存済み結果と一致した場合に、通知の確認を記録する。Git の送信先は別の一時リポジトリ内で設定し、URL の書き換えを Git 操作の前に拒否する。

## 変更Path

- `crates/awop-runner/src/cli_adapters/process_io.rs`
- `crates/awop-runner/src/finalizer.rs`、`finalizer/content.rs`
- `crates/awop-runner/src/repository/{system_worktree,worktree}.rs`、`repository/system_worktree/finalizer.rs`、`repository/system_worktree/finalizer/remote.rs`
- `crates/awop-runner/src/runtime.rs`、`runtime/{commands,execution,installed_finalizer,worktree_host}.rs`、`runtime/installed_finalizer/claimed.rs`

## 検証

- Runner の固定 Protocol `a716dbb4c07967feb1737922408bedfc794b4164` で `cargo test --lib --tests --quiet`。ライブラリ240件、統合2件が通過。初回に既存のアンインストール試験1件が落ちたが、単体と全体の再実行では通過した。
- 使い捨て Worktree と bare remote を使用し、Commit・Push、再送時の同一 Commit、旧 Restore Generation と URL 書き換えの拒否を確認した。Draft PR は provider stub で確認した。
- VM と Lease の候補を今回の差分に合わせた。ローカル Protocol 候補でライブラリ244件、統合2件が通過し、埋込み依存リビジョンの検査1件は対象外とした。候補は `runner-lease-installed-vm-finalizer-candidate-20261125.patch`、SHA-256 は `19880638c598d9e00e234be9d15f71be5483c1e8e4ce20c29240a7bdbc8a2e26`。Runner の現行作業ツリーへの `git apply --check --whitespace=error`、両方の `cargo fmt --all -- --check` が通過した。

## Findings

- Runner の現行作業ツリーでは、通常起動からこの実行ホストを供給する経路は未接続。通常の実行経路と実 VM は未検証。
- ローカル Git はリポジトリの著者設定で検証した。グローバルの著者設定の継承と GPG 署名は未対応。プロセス再起動後に現行 Session と保存済み結果を再照合する経路も未確認。
- [AWOP-05-09-C2 の現行レビュー](../../05-local-runner/AWOP-05-09-C2/20261125T071312Z-slot-1-attempt-01.md)は partial のため差し戻した。固定 Protocol に `CANCEL_CLEANUP_FAILED` の通知はある。通常経路で旧プロセスの停止と対応 Worktree の破棄対象化を確認する実装が必要と判断した。

## Follow-up

通常起動で所有確認付きの実行ホストを構成し、R4 の Cancel 後の停止確認、再接続、通知をつなぐ。候補の実 VM 確認と実 Control Plane との互換性確認を残す。
