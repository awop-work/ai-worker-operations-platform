# Protocolの入力条件整理

- Worker: Coordinator
- Outcome: partial（直接反映。Consumerを含む最終横断検証は未了）
- Execution Repository: protocol
- Updated At: 2026-11-08T00:14:17Z

Worktreeのブランチ名、リポジトリ範囲の文字列・パス、RunnerのCLI可用性メッセージを検査する条件を、入力書式と対象フィールドごとに整理した。受理・拒否と検査順、既存のエラー文言は維持した。

## 変更Path

- `runner-api/task-worktree-identity.ts`
- `runner-api/task-transport.ts`
- `common/repository-scope-assessment.ts`

## 検証

- 関連テスト45件が変更前後とも成功し、skipはなかった。候補のProtocol全体Buildが成功した。
- ブランチ名、パス、説明文、可用性メッセージ76ケースについて、変更前後の結果とProxyのプロパティ確認順が一致した。
- 検証時のSourceと反映前の入力、反映後のファイルと候補が一致し、`git diff --check`が成功した。

## Follow-up

- 残るコード変更の後、ProtocolをConsumerへ反映し、実DB・実Git・Native・Browserを含む最終横断検証を行う。
