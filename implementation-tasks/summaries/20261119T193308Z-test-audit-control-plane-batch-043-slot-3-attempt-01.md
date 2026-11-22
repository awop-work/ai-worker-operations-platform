# test-audit-control-plane-batch-043 実行Summary

- Task: test-audit-control-plane-batch-043
- Worker: slot-3
- Attempt: de7a601e-03ce-4d77-8004-714fe7ee73ea
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:33:08.364Z

## 実行結果

静的調査で対象9ファイルの16件のtest宣言を確認した。登録を増やすループ・データ駆動の宣言はなく、実行時登録数も16件。分類はA 6、B 1、C 0、D 4、E 0、F 0、U 5。Aの一意性やUの代替テスト照合は網羅できていないため部分報告とする。Dは提示されたCI構成で実体が実行されないことを示し、テストの価値が低いことを意味しない。

## 変更Path

- なし

## 検証

- 静的なファイル閲覧・検索のみ: 対象9ファイル、CI設定、実行runner、関連unit test、要件を確認。テスト実行・外部接続・ファイル変更は行っていない。

## Findings

- 報告（未検証）: 基準: requirements/10-deployment-and-quality.md:79、:124-134とrequirements/12-acceptance-scenarios.md:225-235は5世代保持、復元順序、世代失効、WAITINGを要求する。以下のAは観測した重要境界に基づく暫定評価で、全リポジトリの同一境界の重複排除を証明したものではない。
- 報告（未検証）: tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:182 — U: 成功6世代目で最古g1だけを削除しg2〜g6を保持、計画の順序も検証。capture portとretention storeはメモリ実装であり実DB・外部ストレージの保証ではない。同一境界の代替との比較不足。
- 報告（未検証）: tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:216 — B: 6世代目の生成例外でFAILEDとBACKUP_GENERATION_FAILED、削除なし・5世代保持を確認。tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:140は同じcaptureAndPrepareBackupGeneration/createBackupCapturePort、同じrunScheduledBackupRetention、同じ生成例外と削除コールなし・成功5世代を確認する。実ストレージ操作はいずれも代用で、ここでのメモリ配列確認は追加的な観測。
- 報告（未検証）: tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:243 — U: LEGACY_SYNTHETICとして作られたg6を成功世代として採用せずFAILED、既存5世代と削除候補なしを確認。互換性を含む同等テストの有無は未確認で、Fとは判定しない。
- 報告（未検証）: tests/integration/awop-10-03-c1-backup-retention-integrity.test.ts:279 — U: 手動復元でDB→削除記録→Artifact提供の順とDB・Artifactのバイト列、成功を確認。tests/unit/awop-10-03-c1-backup-retention-integrity.test.ts:212にも順序検証はあるが、バイト列全体についての一致は未照合。実DB・Artifact storeではなくportで観測する。
- 報告（未検証）: tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:123 — A: 実Prisma transaction内の外部キー違反後、世代降格をロールバックし元の状態を維持、手動復元のproduction boundaryでunsafe化を確認。CI PRのcritical gate対象。
- 報告（未検証）: tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:219 — A: transaction内の現在世代をfenceが受理し前後世代を拒否、外部接続からのコミット済み状態は不変、例外後もrollback。入力配列はgeneration-1とgeneration+1で、別testを登録するループではない。
- 報告（未検証）: tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:275 — A: production Prisma boundaryが旧世代から次世代を発行し、現在世代が一つになることをDBで確認。テスト名と異なり実際のsnapshot復元は行わない。
- 報告（未検証）: tests/integration/awop-10-04-c0-restore-generation-invalidation.test.ts:302 — U: 入れ子fixtureで内部操作が失敗しても元の非ゼロ現在世代へ戻ることを確認。テスト基盤のDB保護として有用だが、製品回帰検出価値と代替の判定材料が不足。
- 報告（未検証）: tests/integration/awop-10-04-c1-restore-waiting-relogin.test.ts:423 — A: artifact提供失敗で復元がrejectしunsafe通知、世代更新portが呼ばれないことを確認。port eventsによる検証で、実DBのWAITING未公開を直接読んではいない。通常CIで実行対象。
- 報告（未検証）: tests/integration/awop-10-04-c1-restore-waiting-relogin.test.ts:468 — D（価値はA相当）: Prisma boundary後のTask WAITING・waitingInfo・version、Execution INVALIDATED・finishedAt、履歴を検証。通常CIはDB opt-inが0、対象database gateに登録なし。CI設定上は本体skip、ローカル専用DBでは実行可能。
- 報告（未検証）: tests/integration/awop-11-02-c0-project-read-503.test.ts:134 — A: 異なるJiti bundleの認可contextをdashboard/members/settingsが受け取り200、未認証・別Projectでは非200、別Project時には追加readなし。DB clientはfakeであり、未認証・他Projectの正確なstatusは検証しない。
- 報告（未検証）: tests/integration/awop-11-02-c1-demo-fixture-regression.test.ts:44 — A: 合成Git sourceでDB有効時に共有初期分析フローを呼び、同flowのtests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:301-575はProject作成、認可、分析、draft、公開応答の機密除外、confirmと別Project隔離を確認。CI PR critical gateに登録。
- 報告（未検証）: tests/integration/awop-11-02-c1-local-demo-initial-analysis.test.ts:5 — D（価値はA相当）: 正式Demo baseline commitをsourceとして上記共有フローに渡す。通常CIではDB opt-inが0でskipし、対象database gateにもない。package.json:32-33に明示的ローカルacceptance入口があり、source pathも必要。
- 報告（未検証）: tests/integration/awop-12-02-control-plane-fixture.test.ts:253 — U: 実DB fixtureを2回初期化しcounts、permission matrix、参照、変更後の再初期化、negative data、cleanupを確認。negativeDataの期待値を確認するだけでその参照を使った認可拒否を実行していない。workflow_dispatchのproduct database gateに登録される。fixture保証と他テストの比較不足。
- 報告（未検証）: tests/integration/awop-12-04-concurrency-faults.test.ts:192 — D（価値はA相当）: 実DBでACK失敗時のResult insertとoutboxのrollback、送信・ACK、その後の旧Execution結果の2回のreplay拒否、durable effects不変と各denial auditを検証。通常CIはopt-in 0でskip、対象gate未登録。2回のreadは同一ケース内であり2件の登録ではない。
- 報告（未検証）: tests/integration/awop-12-05-c0/offline-runner-binding.test.ts:215 — D（価値はA相当）: DBにWAITINGと元Runnerのclaim/execution/leaseを残し、別Runnerへの実体なしを確認、その後は手製入力を使うeligibility/result binding/resume predicateで別Runner拒否、同Runner再開可、offline拒否を確認。実際の別Runner receipt APIは呼ばない。通常CIはopt-in 0でskip、対象gate未登録。
- 報告（未検証）: CI根拠: .github/workflows/ci.yml:33-39はregular checkをRUN_DATABASE_INTEGRATION=0で実行し、同:41-96はPRでc0 restoreと合成Demoをcritical gateへ登録。workflow_dispatchのproduct gateは同:158-199と.github/actions/run-product-database-gates/action.yml:149-153で12-02 fixtureを実行。package.json:43-45,51-53、scripts/quality/run-compiled-tests.ts:71-125およびscripts/quality/database-gate-test-paths.ts:4-9,109-124はregular実行の収集とgate除外を定義する。各gateは.github/actions/run-database-gate/action.yml:31-35でDB opt-inを1にする。
- 報告（未検証）: 分類の限界: B以外について同一入力・結果・故障の安定代替を十分検証しておらず、EやFは根拠不足で未採用。Dの4件はCI実行条件と製品上の検出価値が重なるため両方記載した。指定baseline 926772ffe2e8b13644de942190671860012db6c7との現在HEAD照合は未実施で、後続変更の有無は断定しない。

## Follow-up

- Uの5件とAの一意性について、具体的な代替テストの入力・観測結果・故障を照合する。
- 現在HEADと指定baselineの一致を読み取り専用で確認し、Dの4件をCIで実行対象にするか、意図的なローカル専用とするか判断する。
