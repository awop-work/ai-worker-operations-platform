# Checkpoint・返信復旧・Finalizerの条件整理案

- Worker: Coordinator
- Outcome: partial（隔離環境での候補作成と局所検証。実Repositoryへの反映・正式受入前）
- Execution Repository: control-plane, runner
- Updated At: 2026-11-07T00:26:00Z

CheckpointのTask／Execution／Runner／Session／Binding／Contract／Command／Result照合、返信復旧のSession／所有者／権限／最新Command照合、Runner FinalizerのEnvelope／Project／Task照合を、変更前の評価順と拒否結果を保って整理する候補を作成した。製品の条件や作用は追加していない。

## 対象と変更前Source

- Control Plane `src/control-server/workflow/task-workflow-production-persistence.ts`: SHA-256 `76506f52583a4ea3458a0fc7c8607417d29d733af44c5ca35f7ca0ed5716b972`
- Control Plane `src/control-server/persistence/request-conversation-operation-repository.ts`: SHA-256 `96f4095b9249a80e7932034f3c815defffc6d42d339fced8fad527b6c9697cc9`
- Runner `src/execution/runner-finalizer-ingress.ts`: SHA-256 `39da8f00621a61b35506f28d103e06b5957b7a0c2e526d35c1748d715018df38`

## 候補の検証

- 上記3ファイルの候補について、元の86個の述語を構文木から抽出し、評価順と各guardの返却値またはErrorが一致することを確認した。この照合はDB競合や外部作用そのものの実行結果を代替しない。
- Control Plane候補の製品・テスト型検査と対象Lint、Runner候補の製品・テスト型検査は成功した。RunnerにLint設定・依存はない。
- 既存のWorkflow単体テストとReview観測テスト66件、Runner Finalizer単体テスト5件、同Integrationテスト2件が成功し、skipはなかった。
- 専用ローカルDBの独立schemaと固定Runnerを使用し、既存のRequest Conversation／Workflow Continuation統合テスト計158件が成功し、fail・skipはなかった。Checkpoint作成・再送・rollbackと返信復旧の認可・再送を含む。
- 候補の適用可能性を3件とも確認した。実Repositoryの対象3ファイルにはこの候補をまだ反映していない。

## Follow-up

独立レビューと割当・受入を進め、対象Sourceの変更がないことを再確認して反映する。最終Snapshotの横断検証はまとめて行う。
