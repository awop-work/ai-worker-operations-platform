# Runnerの起動・通信・接続先判定整理

- Worker: Coordinator
- Outcome: partial（直接反映。実Socket・Nativeを含む最終検証は未了）
- Execution Repository: runner
- Updated At: 2026-11-08T00:49:40Z

CLIの接続先選択、仕様意図のNode識別子、通信メッセージ、Egressの接続先を検査する条件を判断ごとに整理した。拒否条件と読み取り順を維持した。

## 変更Path

- `src/runtime/main.ts`
- `src/runtime/specification-intent-supervisor.ts`
- `src/security/egress-policy.ts`
- `src/transport/transport-session-protocol.ts`

## 検証

- Egress、仕様意図、通信、CLIの関連テスト49件が変更前後とも成功し、skipはなかった。Runner全体の本番用型検査と対象テストの型検査が成功した。
- 接続先URL、Node識別子、通信scope、CLI設定のgetterを含む49ケースで、変更前後の結果と読み取り順が一致した。比較では実Socketへ接続していない。
- 検証時のSourceと反映前の入力、反映後のファイルと候補が一致し、`git diff --check`が成功した。

## Follow-up

- 実Socket・Nativeを含む最終検証は、残るコード変更の後に実施する。Protocolの最終変更もConsumerへ反映する。
