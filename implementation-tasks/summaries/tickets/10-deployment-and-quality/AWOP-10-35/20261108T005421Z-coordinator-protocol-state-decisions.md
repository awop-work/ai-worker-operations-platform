# Protocolの期限・契約入力判定整理

- Worker: Coordinator
- Outcome: partial（直接反映。Consumerを含む最終横断検証は未了）
- Execution Repository: protocol
- Updated At: 2026-11-08T00:54:21Z

Result／Eventの失効状態と期限、Task Contractの文章・識別子の入力検査を、それぞれの判断ごとに整理した。拒否条件、評価順、エラーを維持した。

## 変更Path

- `common/result-event-delivery.ts`
- `runner-api/task-contract-schema.ts`

## 検証

- 関連テスト10件が変更前後とも成功し、skipはなかった。候補のProtocol全体Buildが成功した。
- 期限状態の組み合わせと契約の文字列入力94ケースで、変更前後の結果が一致した。
- 検証時のSourceと反映前の入力、反映後のファイルと候補が一致し、`git diff --check`が成功した。

## Follow-up

- 残るコード変更の後にProtocolをConsumerへ反映し、実DB・実Git・Native・Browserを含む最終横断検証を行う。
