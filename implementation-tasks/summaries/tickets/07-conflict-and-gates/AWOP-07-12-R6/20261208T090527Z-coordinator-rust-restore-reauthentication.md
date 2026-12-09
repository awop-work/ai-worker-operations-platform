# AWOP-07-12-R6 復元後のRunner再認証

- Task: AWOP-07-12-R6
- Worker: Coordinator
- Attempt: 既存試験のRust実DBへの移植
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-08T09:05:27Z

## 実行結果

`f9c1ecf` を基準に、認証済みOwnerによる登録、復元世代更新、現行のBrowserセッションでの再認証、Runner接続を既存Rust HTTP試験へ追加した。同じRunner IDを維持し、再認証コードの再送と旧Credentialによる接続を拒否した。保存行はRunner 1件、失効Credential 1件、有効Credential 1件、現行接続1件だった。

## 変更Path

- `crates/awop-control-plane/tests/runner_session_http.rs`
- `.github/workflows/ci.yml`

## 検証

- `restore_reauthentication_preserves_runner_identity_and_revokes_old_credential` を既存PostgreSQLイメージの専用DBで実行し、1件成功。CI候補も移行直後のDBを複製する。
- 関連RustテストのClippy、対象CIステップのYAMLと `bash -n`、固定版へのバッチ差分の適用確認は成功。GitHub CIは未実行。

## Findings

- Workerの実行は隔離候補の書き込み権限がなく停止した。Coordinatorが同じ候補で試験を実装した。[Workerの報告](20261208T085853Z-slot-1-attempt-01.md)
- 旧試験は初期登録状態のRunnerを使う。実際に運用したRunnerの再認証に初期状態を要求する制約は旧TSとRustの両方にあり、今回は変更していない。[確認した条件と判定](../../../2026-12/08/20261208T090527Z-coordinator-g2-runner-project-review-decisions.md)

## Follow-up

- 待機中のタスク受領、招待受諾、Project作成の回帰とまとめたローカル候補を一度のCIで確認する。Browserの登録解除の巻き戻し・競合は別途照合する。
