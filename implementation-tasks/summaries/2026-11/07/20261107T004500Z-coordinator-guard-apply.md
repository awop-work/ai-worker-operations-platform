# Checkpoint・返信復旧・Finalizerの条件整理を反映

- Worker: Coordinator
- Outcome: partial（利用者承認により直接反映。正式受入と最終横断検証は未了）
- Execution Repository: control-plane, runner
- Updated At: 2026-11-07T00:45:00Z

承認された3差分を反映した。Checkpointの現在状態、返信復旧のSessionと権限、Runner FinalizerのEnvelopeとScopeを個別に確認し、元の条件・評価順・拒否結果を維持した。

## 変更Path

- Control Plane `src/control-server/workflow/task-workflow-production-persistence.ts`
- Control Plane `src/control-server/persistence/request-conversation-operation-repository.ts`
- Runner `src/execution/runner-finalizer-ingress.ts`

## 検証

- 反映前の3ファイルとパッチのSHA-256が、検証・Review対象と一致することを確認した。
- 反映後の3ファイルは検証済み候補と完全一致した。各Repositoryの製品Sourceも検証用コピーと一致し、Control Planeのコピーだけに比較用の一時Baselineファイルがある。
- 対象の`git diff --check`は成功した。候補での製品・テスト型検査、Control Plane対象Lint、既存Workflow Unit 66件、Runner Unit 5件・Integration 2件、専用DBのRequest／Workflow Integration計158件はすべて成功しskipなし。
- 変更前後の86述語について、評価順と拒否結果の一致を確認した。独立読取Reviewでは具体的な動作回帰は見つからなかったが、各Review Reportの正式受入は未了。

## Follow-up

- 残るリファクタリングと、最終Snapshotでの横断検証・正式受入を続ける。Hosted CIの速度はGitHub Actionsで確認する。
