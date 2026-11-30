# test-audit-normalize-runner-032-037 実行Summary

- Task: test-audit-normalize-runner-032-037
- Worker: slot-1
- Attempt: c0daa1c6-2b82-4dc9-a4b2-7920ea936998
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-20T03:11:40.898Z

## 実行結果

Runner 032–037の受理済み6報告に限る読み取り専用部分台帳。12ファイル、静的test呼出し97か所、最大潜在登録108ノード（親を含む）、うちリーフ107。報告の一次分類を潜在ノード単位で集計するとA=103、U=5、B/C/D/E/F=0。登録・実行・成功は同義ではなく、特に035の子3件は親の実行と前段成功に依存する。全リポジトリの重複不存在やテスト価値についての結論ではない。

## 変更Path

- なし

## 検証

- 読み取り専用の対象報告・テスト・CI設定の静的検索と閲覧: 宣言数・生成ループ・主要importとCI選択を照合。テスト、外部接続、ファイル変更は実施していない。実際の実行件数と成功は未検証。

## Findings

- 報告（未検証）: 【含有報告】spec: implementation-tasks/summaries/2026-11/19/20261119T154217Z-test-audit-runner-batch-032-slot-3-attempt-01.md:1、../19/20261119T154345Z-test-audit-runner-batch-033-slot-2-attempt-01.md:1、../19/20261119T154508Z-test-audit-runner-batch-034-slot-2-attempt-01.md:1、../19/20261119T155151Z-test-audit-runner-batch-035-slot-2-attempt-01.md:1、../19/20261119T155453Z-test-audit-runner-batch-036-slot-2-attempt-01.md:1、../19/20261119T192642Z-test-audit-runner-batch-037-slot-2-attempt-01.md:1。いずれもOutcome completed。以下のテストパスはrunner相対、分類は各報告の一次評価を保持する。
- 報告（未検証）: 【032：18宣言／最大18登録、A16 U2】tests/unit/awop-05-06-idempotent-receive-replay.test.ts:69 は7／7 A7、intent-result-lifecycle.test.ts:55 は4／4 A4、operation-journal.test.ts:70 は4／4 A2 U2、pr76-review.test.ts:87 は3／3 A3。省略した3パスの共通接頭辞は tests/unit/awop-05-06-。Uはoperation-journal.test.ts:98の偽装エラー入力の到達性と:112の複合検出の独立価値。stale理由×read失敗の4反復（idempotent-receive-replay.test.ts:70）やライフサイクル形状の反復（pr76-review.test.ts:88）はテスト本体内であり追加登録ではない。
- 報告（未検証）: 【033：13宣言／最大13登録、A13】tests/unit/awop-05-08-egress-policy.test.ts:12 は3／3 A3、tests/unit/awop-05-08-process-group.test.ts:88 は10／10 A10。後者の7件はWindows上で登録後skipされる（同:16、:155-156以降）。実子プロセスを使用するケースはあるが、子孫観測には模擬PIDがあり、複数メンバーへのシグナルや実子孫列挙の保証を単独で証明しない。
- 報告（未検証）: 【034：15宣言／最大15登録、A14 U1】tests/unit/awop-05-08-process-isolation.test.ts:21 は11／11 A10 U1、tests/unit/awop-05-08-resource-limits-probe.test.ts:12 は4／4 A4。Uは前者:81の実ファイル・不存在パスのパーサ拒否。credentialキー等の反復（同:171-172）やpath反復（同:81-84）はそれぞれ1ケース内であり、失敗すれば後続入力が実行されないことがある。
- 報告（未検証）: 【035：21宣言／最大31登録、A31】tests/unit/awop-05-08-runner-boundary-composition.test.ts:103。4つのトップレベル生成呼出しは同:655-656で4、:699-700で3、:748-749で3、:854-855で2登録。:993の親1件は:1033-1034でcleanup／lease／cancelの子を逐次最大3登録するため31には親1と子3が含まれ、リーフ最大30。親の準備や先行子で失敗すれば子の一部は登録されない。:139、:154、:279等のテスト本体内ループは新規ノードではない。実Gitと子プロセスは使用するがOS仮想化境界・transport認証はfixtureであり実境界の実証ではない。
- 報告（未検証）: 【036：18宣言／最大19登録、A18 U1】tests/unit/awop-05-08-runner-entrypoint.test.ts:191 は8／8 A7 U1、tests/unit/awop-05-08-runner-installation-lifecycle.test.ts:123 は10／11 A11。後者:193-194のcleanupFails=false／trueは別登録、:123-137の8不正manifestは単一ケース内反復。Uはentrypoint:244のnormalized adapter入力が同等テストにより代替可能か未確定。署名・公証、Keychain、LaunchAgentおよびサーバ失効はstub等のため実境界を実証しない。
- 報告（未検証）: 【037：12宣言／最大12登録、A11 U1】tests/unit/awop-05-09-checkpoint-state.test.ts:110。Uは:176-184の11内部フィールド別診断で、ループは1登録。:213と:234は模擬FSの書込み・rename障害であり実FSの原子性を証明しない。:248のケース名にchecksum-invalidが含まれるが入力は不完全JSON、保存checksumの改ざんは別ケース:263。
- 報告（未検証）: 【インポート・生成経路】対象にはnode:testを直接importするファイルがあり、032のjournal系および035は tests/unit/journal-outcome-assertions.ts:1 を共有、034・035・036の一部は tests/unit/issued-worktree-fixture.ts:1 を共有する。両helperの静的読取ではtest登録は見当たらない。対象を含むawop-05系の直接的な .test.js importは検索で見つからなかったが、一般的な推移的・動的import全体の不存在は証明していない。035の tests/unit/awop-05-08-runner-boundary-composition.test.ts:103-117 はregisterHooks後に実装モジュールを動的importしており、別テストファイルのimportとは区別する。
- 報告（未検証）: 【重複と不確実性】032のjournal U2、034のpath parser U1、036のadapter U1、037の診断 U1を維持。034のGit観測と tests/unit/task-worktree-observation-fake.test.ts:9、035のOS境界と tests/unit/awop-05-11-c6-r10-vm-task-os-boundary.test.ts:128、036のentrypointと tests/integration/awop-07-12-r6-production-entrypoint.test.ts:112 は報告上の部分的重複候補であり、同一入力・結果・故障検出の完全代替とは未確定。対象12ファイルは異なるためファイル重複による単純集計の二重計上はないが、検出内容の重複は残る。
- 報告（未検証）: 【CIと実行】runnerのtsconfig.test.json:7、package.json:15-16、:21-23、.github/workflows/ci.yml:72-76から12ファイルはコンパイル後unit globに選択される設計。CI前段の成功や実際の実行・成功は未確認。Windows skip、親の逐次子登録、個々のassertionによる早期終了は潜在登録数と実行数を分ける理由であり、CI選択の有無自体は価値分類の根拠ではない。開始時に提示されたclean・ceec19c以降の状態は独立検証していない。

## Follow-up

- U5件について、利用経路・診断の契約と同一入力／結果／故障を検出する代替の有無を必要な範囲で確認する。
- 実CI履歴や実OS・署名・Keychain・ネットワーク境界の検証が必要な場合は、この静的部分台帳とは別の証拠を確認する。
