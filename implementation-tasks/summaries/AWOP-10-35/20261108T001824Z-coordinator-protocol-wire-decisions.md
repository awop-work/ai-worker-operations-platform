# Protocolのメッセージ検査整理

- Worker: Coordinator
- Outcome: partial（直接反映。Consumerを含む最終横断検証は未了）
- Execution Repository: protocol
- Updated At: 2026-11-08T00:18:24Z

CLI Taskの要求・応答の識別子照合を対象フィールドとしてまとめ、Remote Cancel、Impact、登録・接続、Checkpointの入力検査を判断ごとに整理した。受理・拒否、検査順、エラー文言は維持した。

## 変更Path

- `runner-api/runner-cli-task-contract.ts`
- `runner-api/remote-cancel-post-revert-confirmation.ts`
- `runner-api/planned-task-impact.ts`
- `runner-api/runner-protocol-contract.ts`
- `runner-api/runner-transport-contract.ts`
- `runner-api/task-checkpoint-receipt.ts`

## 検証

- 関連テスト101件が変更前後とも成功し、skipはなかった。候補のProtocol全体Buildが成功した。
- 識別子の不一致、URL、入力文字列、Proxyを含む84ケースで、変更前後の結果と読み取り順が一致した。
- 検証時のSourceと反映前の入力、反映後のファイルと候補が一致し、`git diff --check`が成功した。

## Follow-up

- 残るコード変更の後、ProtocolをConsumerへ反映し、実DB・実Git・Native・Browserを含む最終横断検証を行う。
