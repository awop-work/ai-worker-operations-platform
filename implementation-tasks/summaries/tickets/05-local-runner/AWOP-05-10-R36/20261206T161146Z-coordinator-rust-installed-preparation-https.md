# AWOP-05-10-R36 実行Summary

- Worker: Coordinator
- Attempt: 通常起動のHTTPS検証
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-12-06T16:20:05Z

## 実行結果

Rust Runnerの修正候補を、試験用の実行ホストを渡さず `serve_installed_with_analysis` から起動した。ローカルHTTPSの応答で成立したセッションに対し、`COMPLETE_SETUP` と `RECONCILE_PREPARATION` がこの順で2巡届いた。通知のRunner、Project、Repository、Binding、セッション、復旧世代が試験の登録情報と一致した。通常のタスク受領要求は観測されなかった。

準備通知に既存の復旧世代チェックを適用した。変更前は古い世代の通知が資格情報の読み取りまで進んだ。変更後は `StaleSession` を返し、資格情報の読み取り前に拒否した。

## 変更Path

- `docs/migrations/rust/compatibility-matrix.md`
- Runnerの `crates/awop-runner/src/transport/production.rs`

## 検証

- Runner `6c62899` の候補差分は `availability.rs` `0531e5b`、`availability/installed.rs` `85dc55d`、`runtime.rs` `3acb291`、`transport/production.rs` `8366649`。試験に使った4ファイルと候補の内容が完全に一致した。Protocolの生成済みDTOは `c8d6f7f`。
- `normal_installed_runner_sends_current_session_preparation` と `preparation_transport_rejects_previous_restore_generation` の2件が成功。失敗・スキップ0件。通常起動試験では合成のDevice資格情報、登録、保存済み同意、実Git識別を使用。HTTPS試験サーバーは手動停止を返し、通常起動から `RECONCILE` やタスク受領が要求されると失敗する。
- 既存の一時検証環境で実行。`cargo fmt --all -- --check` と `git diff --check` は成功。

## Findings

- 試験サーバーから資格情報の正しい有効期間を返してからセッションの確立に成功した。
- この試験が確認した範囲はRunnerの通常起動から準備通知の到着まで。Control Planeの正式な受信処理、DBへの反映、署名済みRunnerとStagingの組み合わせは未検証。

## Follow-up

- Control Planeの受信処理と権限・復旧世代の検証を通し、Stagingの既存の読み取り専用依頼で確認する。
