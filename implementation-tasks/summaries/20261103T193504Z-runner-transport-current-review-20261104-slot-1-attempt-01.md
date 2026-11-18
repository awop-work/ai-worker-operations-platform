# runner-transport-current-review-20261104 実行Summary

- Task: runner-transport-current-review-20261104
- Worker: slot-1
- Attempt: 4a0a60f5-bd27-4368-957a-c618cdda32cc
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-03T19:35:04.540Z

## 実行結果

現行の認可・再送・復旧経路で3件の安全性・整合性上の不備を確認した。いずれもHEADに同じ、または類似の挙動があり、今回新たに生じた回帰とは確認できなかった。指定された依存6ファイルは確認したが、所有者と最終スナップショットへの包含、一部の範囲外依存は未確認。

## 変更Path

- なし

## 検証

- git diff、git show HEAD、rg、対象ファイルの静的読取: HEADは7ca261cbe1279c317f675046edb637a188f043cc。指定範囲のtracked差分のSHA-256は5e2179a693a5a2caaf00728db061aaab3ad6b2c1c36aa55419b060b8d29c264a。ファイル変更なし。
- package.json と .github/workflows/ci.yml の確認: 現行CIはtest:compile後にUnitとIntegrationを実行する設定。Integrationの指定globは変更済みテストの配置を含むが、生成物・実行結果は未確認。
- テスト、型検査、ネットワーク、DB、ソケット: 依頼の制約に従い実行していない。先行Workerのテスト成功報告は独立検証していない。
- 参照範囲の確認: 誤ってsrc/cancel/内の指定外ファイルの一覧と検索一致行を参照した。編集や実行はしていない。

## Findings

- 報告（未検証）: P2・既存不備を引き継いだ可能性: src/transport/transport-session.ts:750 と src/artifacts/artifact-secret-send-retry.ts:374。Artifact送信で一度invalidateSession:trueが返っても、その後の試行を続け、後続のfalseで失敗を上書きするか、成功時には先の失効要求を確認せず成功を返す。有効なConnectorがその結果列を返すと旧Sessionが残る。HEADも先行失敗を最終結果まで遅延して分類していた。標準HTTPS Connectorは認証失敗時に自身のChannelを閉じるため、その経路での同じ結果列は確認していない。失効要求を即時または累積して扱い、失効後の再送と成功を拒否することが必要。
- 報告（未検証）: P2・HEADにも存在: src/artifacts/artifact-secret-send-retry.ts:173 と :322。同じArtifact ID・認可Scopeで本文またはMetadataが変わっても、完了キャッシュはIDだけで照合し、再検査・再送せず以前のSENTを返す。src/transport/transport-session.ts:765 はこれを新しいPayloadの送信成功として扱うため、必須Artifactが実際には更新されていないまま完了可能になる。保存済み内容またはDigestと入力を照合し、不一致を拒否する必要がある。
- 報告（未検証）: P2・HEADにも存在: src/runtime/task-workflow-dispatch.ts:52。結果読取中にSessionまたはGenerationが古くなると、明示的なREJECTEDを返さず通常のFAILED結果を返す。src/execution/runner-task-ingress.ts:440 と src/execution/runner-task-ingress-durable.ts:198 を通るとJournalにFAILEDとして確定され、他のstale経路のUNKNOWNと異なる。通常のTransportは旧Sessionの送信を拒否するため、Server側に受理されるとは確認していない。tests/unit/awop-04-13-runner-workflow.test.ts:74 は現在このFAILEDを期待している。stale結果を拒否として伝播し、Journalの復旧状態を検証する必要がある。
- 報告（未検証）: 依存6ファイル: credential-rotation.tsとcredential-validation.tsはphase・理由コードを明示した変更で、確認したLifecycle経路では停止・再試行の分岐を維持している。task-execution.tsは旧Lifecycleを統合しており、比較した停止計画に明白な意味差は見つからなかった。削除された別名の範囲外Consumerは未確認。
- 報告（未検証）: artifact-secret-scanner.ts、artifact-secret-send-retry-support.ts、execution-slots-queue.tsはScanner証明、Queue認可と再送結果の現行実装を支える変更で、単独の差分だけでは移行を完結できない。上記Artifact不備を除き、指定範囲で明白な追加回帰は確定できなかった。6ファイルの所有者と統合予定は不明。

## Follow-up

- Artifactの失効要求と異なる内容による同一ID再送、Workflow結果読取中のstaleを、それぞれ既存テストに反映して確認する。
- 最終スナップショットの担当者が依存6ファイルの所有者・包含を確認し、範囲外の移動先やManual Integrationの実装を含むConsumer整合性を確認する。
- 最終スナップショットで対象UnitとCIが収集するIntegrationを実行し、実境界の結果とskipを確認する。
