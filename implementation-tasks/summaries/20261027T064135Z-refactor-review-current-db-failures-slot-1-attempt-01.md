# refactor-review-current-db-failures 実行Summary

- Task: refactor-review-current-db-failures
- Worker: slot-1
- Attempt: ca8cbfd9-b3a7-49f5-80af-cdb03c579509
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-27T06:41:35.812Z

## 実行結果

調査した失敗は、現時点の証拠ではリファクタリングによる製品挙動の回帰ではなく、送信状態を満たさないfixture、現行要件に合わない期待値、またはfixture内のID衝突で説明できる。ただし、Coordinatorの診断ファイルのパスが提示されていないため、実DBログと旧候補の実行結果は独立確認できていない。コード変更やDB実行は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git status --short; git diff; git show HEAD:<対象source>; shasum -a 256; rg; sed; nl: 指定された読み取り範囲でsource、fixture、要件、差分およびハッシュを確認。Control Plane HEADは93ca4c41936eb79ef1723899abe3c2238b3f7de、spec HEADは2584ffb7330d2a5588c901ccf4c4fff5111。対象テストには未コミット差分があるため、下記ハッシュは現在の作業ツリーを示す。
- 実DBテスト: 契約に従い未実行。失敗の診断は依頼文の観測と静的なコード照合に基づく。

## Findings

- 報告（未検証）: 【stale-duplicate／Finalizer restart：fixture不整合】依頼文の診断は、Result保存時にCommandOutboxRepositoryError invariantが発生したというもの。tests/integration/awop-04-12/stale-duplicate-workflow-faults.test.ts:383はPENDING・sent_at NULLを挿入し、:607でResultを保存する。tests/integration/awop-04-12/finalizer-restart-snapshot-faults.test.ts:800-815もPENDINGを作り、Runnerの模擬実行後にResultを保存している。src/control-server/persistence/command-outbox/command-result-repository.ts:277-402は同一transaction内でACKし、command-outbox-delivery.ts:320-340はSENTかつsentAt非NULL、ACK時刻が送信時刻以降であることを要求する。delivery sourceのHEADと作業ツリーはともにSHA-256 efd53067c9dffdd453a03545c1dd5aa5207e0ecec2cf25a1419bb60bcda5261cで一致し、Result側の差分も該当ACK処理を削除・追加していない。最小修正案は、Result保存前に実際の配送claimでSENTとsentAtを確立し、時刻順序を整えること。再送・重複・順序・ACKの既存assertionは維持する。restartケースでは保存後の期待statusをACKNOWLEDGEDに合わせ、Resultと復旧のassertionを残す。旧candidateそのものの版と実行結果は提示されておらず、HEAD一致だけで全履歴を証明したものではない。
- 報告（未検証）: 【done-condition：旧期待値】spec requirements/04-workflow.md:249-251の2026-10-09 Phase 1は、Map未同期だけではDONEを止めずbaselineMapUpdated=falseと既存Map Versionを保持すると明記する。tests/integration/awop-04-12/done-condition-fault-evidence.test.ts:337-357はbaselineMapUpdatedを他の条件と同じ拒否ループに含め、:407-420も同じ値でdoneEligible=falseを期待する。これは依頼文の2件の失敗と整合する。修正案はbaselineを必須拒否条件の列挙から外し、DB Evidenceの不足条件を依然必須の条件に置き換えること。Verifier、Evaluator、Commit／Remote一致、Finalizer、統合確認、未解決Human Gateの各否定検査とEvidenceの識別子・digest・安全な内容の検査は維持する。別途baselineMapUpdated=falseでDONE可能、かつ実際のBaseline状態と既存Versionが変わらないことを検証する。既存のtests/integration/awop-04-13-continuity-validation.test.ts:1026-1032はこの後者を実DB経路で確認する。
- 報告（未検証）: 【taskless Dashboard：旧期待値】tests/integration/awop-09-03-c0-i1-project-dashboard-read.test.ts:503-506はACTIVEだがclaimedAt=null、進捗報告なしのBindingを作り、:564でRUNNINGを期待する。spec requirements/09-interface-and-artifacts.md:97はACTIVEや委譲受付だけを解析中の根拠にしないと定める。src/control-server/persistence/project-dashboard-read-model-map-mapping.ts:271-294では報告なしの有効なBindingはQUEUED、報告ありでRUNNINGとなる。最小修正案はこのfixtureの期待をQUEUEDにし、Taskが作成・一覧表示されないこととrepositoryのassertionを維持すること。RUNNINGを検証するなら別に有効な進捗報告を用意する。
- 報告（未検証）: 【C5 automation：fixture内の衝突】依頼文のPostgreSQL 23505は、tests/integration/awop-09-19-c5-automation-settings-api.test.ts:175-184で4人分のIDを先に生成した後、:121-125で各github_numeric_idに同じfixtureSequenceを使うことと整合する。同一ミリ秒なら値が重複する。環境に既存データがあったと断定する必要はない。最小修正案は各user挿入で衝突しない数値を割り当て、テスト固有schema内でも一意性を確保すること。エラー詳細そのものは未確認。
- 報告（未検証）: 【C11 Finalizer：旧Audit期待値】依頼文のactual undefined／expected USERは、tests/integration/awop-09-19-c11-finalizer-settings-execution.test.ts:938-950が再送後にaudit.events末尾のactorKindを期待する一方、src/control-server/workflow/finalizer/finalizer-safety-audit.ts:728-770はAudit入力を検証するがappendしないことと整合する。HEAD版もappend呼出しがコメントアウトされており、現行refactorで新たに保存を止めたわけではない。spec implementation-tasks/04-workflow/tickets/AWOP-04-13-C9-finalizer-audit-continuation.md:14-18はPhase 1でこの保存呼出しを停止し、存在しない記録を捏造しないと指定する。最小修正案は当該期待を未保存の事実に合わせ、HTTP成功、同じ操作の再送でRemote呼出しが増えないこと、認可と安全停止のassertionを維持する。これは他のAudit要件を廃止する提案ではない。
- 報告（未検証）: 【補足】Cancelが別の新しいDBで以前のエラー後に成功したこと、parent／child予約の重複失敗がユーザー指定の別作業であることは依頼文の報告として扱う。独立した診断ファイルがないため再確認していない。重複ポリシーの緩和は提案しない。
- 報告（未検証）: 【SHA-256：Control Plane】command-result-repository.ts f5de6e31c1d061a533daf07a2861dbd9d03627c3e1bc3ce68b48e8c37f4f5e0b；project-dashboard-read-model-map-mapping.ts 87e999e8ff44e2827759eb010f61763b2952acc8124af09336c6948f5f004eeb；finalizer-safety-audit.ts 11eccd03313d7b06488eb819c89b81cbbeb5289dff1611d18c5b05aed6c2fc47。いずれも上記のsrc/control-server配下。
- 報告（未検証）: 【SHA-256：tests/integration】awop-04-12/stale-duplicate-workflow-faults.test.ts 56a5f5652668bea23df2b5cce3e88881b4d7ac0a6eaa7f7a55bade0eb50fb1ca；awop-04-12/finalizer-restart-snapshot-faults.test.ts f443961c7e93ba0f58424da9ebac5d03d960b1537392d66d6c7ef999bc0ec767；awop-04-12/done-condition-fault-evidence.test.ts 44c642f72c1de0993555ee33ee2865a7cbd18131adec51df8515b9607671933e；awop-09-03-c0-i1-project-dashboard-read.test.ts 03be457e46616ab1285c0ef8a194291cba354c079763c52ecd4c22812dbd83e7；awop-09-19-c5-automation-settings-api.test.ts be02ce5981791116a89fde8cc181e3a1ee51b456b78d9147060edef3e7117a22；awop-09-19-c11-finalizer-settings-execution.test.ts 9c28228363d4d395b5e349b6e280724f38d393b185d1cdb7d1bd1005c326ae62。
- 報告（未検証）: 【SHA-256：spec】requirements/04-workflow.md ebe625aeecd3e47e67ed3709d3568794372f8ac11aa97a4a69d6b9aa0304dddc；requirements/09-interface-and-artifacts.md 55d97d4e317d91a6a71052aba4cb347b33af81752bbd5c7cc7cd401f29b8f565。

## Follow-up

- 実DBの失敗行と旧候補の正確なsource versionを独立確認するには、Coordinatorが言及したローカル診断ファイルの対象パスと旧候補の識別子が必要。提示されていないため、原因分類は依頼文の観測と現在の静的証拠に限定する。
