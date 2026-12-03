# Protocolのブランチ・URL検査整理

- Worker: Coordinator
- Outcome: partial（直接反映。Consumerを含む最終横断検証は未了）
- Execution Repository: protocol
- Updated At: 2026-11-07T23:55:48Z

Remote CancelとFinalizerの識別子、ブランチ名、Pull Request URLを、型・長さ・書式・経路などの判断ごとに整理した。拒否条件、評価順と既存のエラーメッセージを維持した。

## 変更Path

- `runner-api/remote-cancel-transport.ts`
- `runner-api/runner-finalizer-contract.ts`

## 検証

- 関連するProtocolテスト104件が変更前後とも成功し、skipはなかった。候補のProtocol全体Buildが成功した。
- ブランチ名・識別子・URLの88ケースで変更前後の受理・拒否とエラーメッセージが一致した。
- 検証時のSourceと反映前の入力、反映後のファイルと候補が一致し、`git diff --check`が成功した。

## Follow-up

- Protocolの変更をConsumer側の最終Buildへ反映し、残るコード変更の後に実DB、実Git・Native、Browserを含む横断検証を行う。
