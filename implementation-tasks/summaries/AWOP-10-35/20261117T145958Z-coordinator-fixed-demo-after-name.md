# エラー名整理後の固定Demo検証

- Worker: coordinator
- Outcome: fixed-Demo local database flow passed; synthetic CI fixture unrun
- Execution Repository: control-plane、protocol、demo
- Updated At: 2026-11-17T14:59:58Z

## 検証

- 既存の固定Demo checkoutを読み取り、初期解析からProject作成までの製品フローを専用PostgreSQL 16で実行した。既存テスト1件が成功し、fail／skip／cancel／todoは0。共通TAPガードも成功した。
- 実行前後のDemo HEADは `504a6944aec65b5cf4e03c5cf47ed052c132bc58`、作業ツリーは変更なし。Git履歴の作成・変更や外部通信は行っていない。
- 実行時のControl Plane入力は `938064a4c889fa904c46fbecebcbca4b23480b388a50fce5f97d31db9b2195b2`、Protocolは `7a5c4015e383fd0f8a7314b696945045c755499c1c05d3add04746330c2d58ce`。実行前後の実ソースと隔離コピーの一致を確認した。

## 留保

- CIの合成Demo fixtureとは別テストであり、Critical全22ファイルの成功とは扱わない。正式受入は別途必要。
