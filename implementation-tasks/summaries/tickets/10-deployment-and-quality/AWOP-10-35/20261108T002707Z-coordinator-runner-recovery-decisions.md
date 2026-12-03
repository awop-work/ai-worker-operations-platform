# Runnerの再接続・入力判定整理

- Worker: Coordinator
- Outcome: partial（直接反映。実Git・Socketを含む最終検証は未了）
- Execution Repository: runner
- Updated At: 2026-11-08T00:27:07Z

永続化した実行結果とJournalの必須項目、再接続時の再開可否、CLIの引数と判断依頼の識別子照合を整理した。判断依頼の選択にあった入れ子の条件も解消し、拒否条件と読み取り順を維持した。

## 変更Path

- `src/execution/runner-task-ingress-durable.ts`
- `src/recovery/reconnect-reconcile-journal.ts`
- `src/recovery/reconnect-reconcile-cleanup.ts`
- `src/runtime/runner-task-command-defaults.ts`

## 検証

- 関連する実行・再接続テスト99件が変更前後とも成功し、skipはなかった。Runner全体の本番用型検査と対象テストの型検査が成功した。
- 欠落項目、再接続状態、CLI引数、判断依頼の識別子不一致など48ケースで、変更前後の結果とProxyの読み取り順が一致した。
- 検証時のSourceと反映前の入力、反映後のファイルと候補が一致し、`git diff --check`が成功した。

## Follow-up

- ソケットを使用するCLIテストと、実Git・Native境界を含む最終検証は、残るコード変更の後に実施する。
