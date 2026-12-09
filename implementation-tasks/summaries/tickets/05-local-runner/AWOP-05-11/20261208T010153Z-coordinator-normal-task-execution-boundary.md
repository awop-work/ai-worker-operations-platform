# AWOP-05-11 実行Summary

- Worker: `coordinator`
- Attempt: 署名済みRust Runnerの通常タスク実行境界の確認
- Outcome: `completed`
- Execution Repository: `runner`、`spec`
- Updated At: 2026-12-08T01:01:53Z

## 実行結果

現行の署名済みRust Runner 0.2.6のソース `70cb1fa` には、タスクの受領・再開を明示的に要求し、応答を記録するCLI処理がある。通常起動では一般Taskの命令を起動するTaskHostが構成されない。旧TypeScript `84ab9b8` でも通常起動で一般Taskの実行は無効だった。

## 変更Path

- specの `docs/migrations/rust/compatibility-matrix.md`

## 検証

- 稼働中のRust Runnerのプロセスを読み取り、試験用VMの指定がない `service` 起動と確認した。改めて起動・停止は行っていない。
- Runner `70cb1fa` の `src/main.rs`、`runtime.rs`、`runtime/task_cli.rs` と、旧版の `src/runtime/main.ts` の固定ソースを比較した。通常起動と明示的な試験用起動、手動の受領要求と命令の自動実行を分けた。対象パスはRunner crate相対。[実行ホストのレビュー](../../../2026-12/08/20261208T010105Z-review-g1-normal-runner-host-release-gaps-slot-1-attempt-01.md)
- 試験用Hostの `runtime/installed_vm_task.rs` と `native/vm-task-host.swift` は、固定のRepository Commandを通信装置なしのGuestで実行する。通常会話と初回解析には既存のCLI起動処理がある。一般Taskの許可通信を独立に強制する実行ホストには接続されていない。[Provider通信のレビュー](../../../2026-12/08/20261208T010104Z-review-g1-normal-provider-release-gaps-slot-2-attempt-01.md)

## Findings

- AWOP-05-11の既存受入は試験専用Transport。R11の資源制限は試験Guestで確認済み。一般提供には、対象OS・権限でTaskのファイル・資格情報・子孫停止・資源制限を強制する境界と、Provider通信とRepository Command通信を別々に制御して実接続を確認する作業が残っている。
- 利用者は通常起動の一般Task実行を第2フェーズに分けると決定した。G1は旧版にある受領・再開等と試験専用Transportの互換性を扱う。StagingでのFinalizer復旧と初期解析の停止・再接続はG1に残る。[現行Staging記録](../../09-interface-and-artifacts/AWOP-09-21-C12-D1/20261208T002003Z-coordinator-current-staging-cli-notification.md)

## Follow-up

- 第2フェーズで通常起動の実行ホストと通信境界を実装し、対象OSと権限で隔離と停止を検証する。
- G1で残る実機条件は、完了済み操作を繰り返さないFinalizer復旧と、初期解析で実行中のCodexの停止・再接続。新しいTaskの起票や配布設定変更は行っていない。
