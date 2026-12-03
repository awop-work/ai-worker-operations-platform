# Runner通知の実行相関整理

- Task: AWOP-10-35
- Worker: coordinator
- Outcome: 実装・局所検証済み
- Execution Repository: runner

## 変更

Workflow通知を受理する際の照合を、Owner、実行、割当Runner、現在のSession、Repositoryの境界ごとに整理した。比較する項目、短絡順序、不一致時の拒否は維持した。

## 検証

隔離環境で製品・テストのTypeScript検査が成功し、関連するRunner WorkflowとCLI Coordinatorの87テストが成功した。Owner、各実行識別子、Runner、Session、Generation、Repositoryの不一致と正常系を確認した。適用後の2ファイルが検証済み内容と一致し、差分の空白チェックも成功した。

現行ローカル生成物のProtocolを使った局所検証であり、固定されたProtocol revisionとの依存不一致は別途残る。実DB、実Git、Native、Browserの横断検証は最終段階に行う。
