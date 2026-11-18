# request-plan-impact-candidate-independent-review-20261101 実行Summary

- Task: request-plan-impact-candidate-independent-review-20261101
- Worker: slot-1
- Attempt: fd81bcff-2e52-4491-8ef8-e4c8274487e0
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T01:07:36.961Z

## 実行結果

候補は指定されたハッシュと一致し、既存のAdmissionによる最終検証を維持しています。一方、曖昧な候補が多い場合の照合コストに具体的な問題があり、候補テストだけではID衝突やグラフの曖昧性を十分に評価できません。読み取り専用レビューのため、実DBでの挙動と実行時間は未検証です。

## 変更Path

- なし

## 検証

- shasum -a 256: 現行storage、候補storage、候補testのハッシュはいずれもTASK_CONTRACTの指定値と一致。
- diff -u: 候補storageと候補testをそれぞれ現行作業ツリーの対応ファイルと比較。
- テスト・DB検証: 指示に従い未実行。候補テストの成功は確認していない。

## Findings

- 報告（未検証）: [P2] 候補照合の計算量が大きい。候補storageのresolvePersistedTaskGraph、特に873〜893行と922〜928行では、曖昧なタスク候補ごとに取得済みImpact全件をfilterし、各draftについてさらにfindする。proposal parserは配列を最大256件まで受け付ける（src/control-server/request/supervisor/supervisor-proposal-contract.ts:302, 494）。多数の同属性タスクとImpactがある入力では照合が繰り返され、Project行ロックを保持するトランザクション（候補storage:977）を長時間占有し得る。ImpactをTask IDとImpact IDで一度索引化し、現実的な上限ケースで実DBの処理時間とロック保持時間を測ることを推奨する。実際の遅延量は未測定。
- 報告（未検証）: 候補テストのhistorical impact IDsケースは、異なるbeforeStateを持つ2タスクの逆順再送と、一方のImpactを変えた拒否を確認する（候補test:551〜613）。生成された省略IDと既存IDの衝突、同一Impactを持つ複数候補、依存先の解決前後、Impact順序変更、Evidence／Map proof変更はこの追加ケースでは確認していない。特に候補storage:931〜934は複数候補でも生成IDとの一致を優先し、最終的な依存検査は945〜957行で行うため、候補選択順に依存する再送を実DBテストで確認する必要がある。
- 報告（未検証）: 観察事実: 候補のImpact検索はProject IDと、同じProject・Request・承認済みContractのPlanから得たTask IDに限定される（候補storage:834〜842, 924〜926）。新しい検索はProject、Request、Contract、Approvalのロック後に実行され、既存ロック順を変更しない。検索結果を直接返す処理は確認範囲で見られないが、認可失効時の応答・タイミングを実測していない。
- 報告（未検証）: 観察事実: 候補は照合後も既存のadmitPersistedTaskPlanを呼び、Request、Membership、Restore Generation、MapとEvidenceの現在性、およびdraft・proof・Contract・Plan・generationから作るcanonical digestを再検証する（src/control-server/persistence/task-plan-workflow-admission.ts:123〜159、src/control-server/persistence/task-plan-workflow-impact.ts:39〜85）。候補の部分比較だけで再送を受理する設計ではない。配列順はdigestとImpact IDのindexに反映される。
- 報告（未検証）: 未解決: 候補storage:892〜893はsafeSummary.sourceEvidenceIdを新たな候補絞り込み条件とする。現在の新規作成経路はこの値を保存する一方、既存Admissionの再送比較はsafeSummary自体を確認せずcontentDigestを照合する（src/control-server/persistence/task-plan-workflow-impact.ts:77〜103）。この値が欠落・変更された既存データでは、従来Admissionが受理できる場合でも候補が先に拒否し得る。ただし、そのようなデータを通常運用で生成・更新する経路は確認できておらず、実在する回帰とは断定できない。永続データの移行履歴と保持保証の確認が必要。
- 報告（未検証）: 保守性: 新しい照合規則は既存のImpact作成・再送検証と同じID導出やフィールドを別箇所で再構築するため、将来の規則変更時には両方の同期が必要。今回の追加は既存のグラフ解決に局所化されており、ファイル分割やClass追加を必須とする根拠は確認していない。差分によって明確に不要になった旧経路も確認範囲では見つからなかった。

## Follow-up

- 候補を適用する前に、ID衝突、同一Impactの曖昧性、依存関係、source evidence・Map proof・Impact順序の変更を含む対象実DBテストを実行し、成功・拒否と副作用を確認する。
- safeSummary.sourceEvidenceIdの既存データに対する保証と、上限に近いPlanでの照合時間・Projectロックへの影響を確認する。
