# 会話送信先とプロセス分離の検査整理

- Worker: Coordinator
- Outcome: partial（直接反映。実DB・実Gitを含む最終横断検証は未了）
- Execution Repository: control-plane, runner
- Updated At: 2026-11-07T23:41:27Z

Request会話の送信先についてProject・Runner所有者・Binding・Session／Generationの確認を整理した。Runnerのプロセス分離は識別子、環境、分離境界、操作の検査を整理した。拒否条件、確認順、エラーと副作用の順序は維持した。

## 変更Path

- Control Plane: `src/control-server/runner-transport/request-conversation-transport.ts`
- Control Plane: `tests/unit/awop-09-21-c14-conversation-transport.test.ts`
- Runner: `src/security/process-isolation.ts`

## 検証

- Control Plane対象5件とRunner対象14件が変更前後とも成功し、skipはなかった。
- 会話送信先の各不一致について、最初の不一致までの読み取り順とコマンドが保存されないことを確認した。`ALLOWED` Bindingの正常送信も確認した。
- 対象の型検査とControl Planeの変更箇所のLintが成功した。RunnerのWorktree試験は模擬Gitと一時ファイルを使用した。
- 反映前の入力と検証Snapshot、反映後のファイルと候補が一致し、両Repositoryの`git diff --check`が成功した。

## Follow-up

- 実DB、実Git・Native、Browserの検証は残るコード変更をまとめた後に行う。
