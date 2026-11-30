# request-plan-replay-prototype-review-20261101 実行Summary

- Task: request-plan-replay-prototype-review-20261101
- Worker: slot-1
- Attempt: 15bef5c2-55b7-478f-b02c-c60a731b9ff7
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-10-31T15:54:24.560Z

## 実行結果

レビューの結果、既存Planでadmissionを通らない経路、旧IDを持つ同一Taskのreplay拒否、replay結果の誤表示を確認した。指定された4ファイルのprototype SHAは一致した。ファイル変更とテスト実行は行っていない。

## 変更Path

- なし

## 検証

- 指定された4ファイルのSHA-256とliveファイルとの差分を読み取り専用で確認: prototypeの4つのSHA prefixはいずれも契約に一致。
- 関連実装、要件、prototype内テストを静的に確認: テスト・DB・ネットワークは契約に従い未実行。

## Findings

- 報告（未検証）: [P1] 既存Planのadmissionは常には実行されない。prototypeのsrc/control-server/request/request-plan-control.ts:1858、1870、1884ではrestoreGenerationが省略されるとworkflowSourceがundefinedとなり、localまたはrepositoryの既存PlanをadmissionなしでREPLAYとして返す。公開createInitialTaskPlan型も同ファイル:874でrestoreGenerationを受け取らない。この経路ではtask-plan-workflow-admission.ts:120以降のRequest状態、Membership、Restore Generation、ImpactおよびQueueの再検証を通らない。requirements/12-acceptance-scenarios.md:19、65は操作時のMembership、本人関係、状態・Version・競合の検査を要求する。admissionが必要な経路ではsourceを必須にし、既存Planもtransaction内のadmissionへ到達させる必要がある。
- 報告（未検証）: [P1] 旧IDを持つ複数の同一Taskは、同じグラフでもreplayできない。prototypeのsrc/control-server/persistence/task-plan-repository-storage.ts:849-871は属性が同じ候補を集め、現在の生成IDに一致しないTaskについて候補が2件以上なら依存関係を比較する前にconflictを返す。たとえば旧形式の異なるIDを持つ同属性Taskが2件あり、同じ依存関係で再送された場合が該当する。依存関係やadmission側のImpactとの対応を含めて一意に安全な対応を決められる場合を扱い、決められない場合は明示的に拒否する設計が必要。
- 報告（未検証）: [P2] 生成IDへの先行固定は、旧IDとの対応を誤って拒否し得る。prototypeのtask-plan-repository-storage.ts:861-865は、属性が一致するだけで生成IDと同じ既存IDを先に固定し、その後:877-885でグラフを検査する。提案順序が変わり、同属性のTaskの生成IDが別の既存TaskのIDと一致した場合、別の対応なら同じ依存グラフになる場合でもconflictになる。生成IDの一致を優先することと、その対応が依存関係・提案順のImpactに整合することを併せて検証する必要がある。
- 報告（未検証）: [P2] replay結果を返す新APIが任意であるため、既存PlanがCREATEDと報告され得る。prototypeのsrc/control-server/persistence/task-plan-repository-contract.ts:45はcreateWithReplayをoptionalとし、request-plan-control.ts:1907-1915はそれがないrepositoryで既存のcreateへフォールバックするが、replayedはfalseのままである。createが既存Planをadmission後に返す実装なら、同ファイル:1939はREPLAYではなくCREATEDを返す。該当経路のport契約でreplay状態の返却を必須にするか、欠落時は失敗させる必要がある。
- 報告（未検証）: [観測] workflowSourceがある経路のconflict catchは、request-plan-control.ts:1916-1928で既存Planとグラフを読み直すものの、REPLAYを返す前に元のerrorを再送出するため、このcatch自体はadmissionのconflictを成功へ変換しない。ただし、比較不一致時は元のrepository conflictをcontrol conflictに置き換える。workflowSourceがない経路では同catchからREPLAYを返し得る。
- 報告（未検証）: [テスト不足] prototype内のtests/integration/awop-09-21-c2/request-plan-control.test.ts:487-590は同一・異なるグラフ、旧ID、重複省略IDを扱うが、planRequestにrestoreGenerationがなく新しいtransaction-bound経路を検証していない。tests/integration/awop-04-13-initial-plan-admission.test.ts:274-317、449-456はrepositoryのadmissionと並行replayを確認するが、Request Plan controlのcreateWithReplayとCREATED/REPLAY結果を検証しない。新経路での同一・異なるグラフ、旧IDと同一Task、生成ID優先、競合時のadmission失敗伝播、失効・世代変更、rollbackおよび並行時の結果表示を追加確認する必要がある。

## Follow-up

- なし
