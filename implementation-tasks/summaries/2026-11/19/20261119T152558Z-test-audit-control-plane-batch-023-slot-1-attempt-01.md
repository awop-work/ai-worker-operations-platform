# test-audit-control-plane-batch-023 実行Summary

- Task: test-audit-control-plane-batch-023
- Worker: slot-1
- Attempt: 0083daf3-2e7b-4ba8-b7f9-37000c808e81
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:25:58.156Z

## 実行結果

静的監査。テスト宣言10件、登録されるケース10件。主分類はA=3、D=7、B=C=E=F=U=0。Dは現在のCIで実行されないという実行状態であり、テストの回帰検出価値がないという意味ではない。Aの厳密な一意性、およびDケースをCIへ復帰させる際の代替有無は未確認。基準として指定された926772ffe2e8b13644de942190671860012db6c7の現在HEADとの一致は検証していない。テスト実行・変更・外部接続なし。

## 変更Path

- なし

## 検証

- 静的読取のみ: 対象3ファイル、CI workflow/action、package.json、compiled test discovery、tsconfigおよび関連正式Ticketを確認。テストやgitコマンドは実行していない。

## Findings

- 報告（未検証）: 宣言・生成数: 06-05は3宣言3ケース、06-06は3宣言3ケース、06-07は4宣言4ケース。いずれもループによるtest登録なし。06-05:163の3 Task、06-06:458の2 operation、同:463の2 user、同:533の2 Taskはfixture生成、同:957の2 turnは1ケース内の反復であり、動的テストパラメータはない。
- 報告（未検証）: CI: package.json:43-45,51-53 と scripts/quality/run-compiled-tests.ts:44-60,71-125 によりregular checkはcompiled testsを実行し、.github/workflows/ci.yml:33-39 はRUN_DATABASE_INTEGRATION=0。06-05は tsconfig.control-plane-tests.json:84 でcompile対象だが、全CI gate登録に該当名がなく、3ケースは通常CIでskip。直接実行時は専用ローカルawop_testとopt-inで実行可能（06-05:28-46）。
- 報告（未検証）: CI: 06-06はPR critical gateの .github/workflows/ci.yml:41-46,68-90 と手動workflow gateの .github/actions/run-workflow-database-gates/action.yml:89-95 に登録。 .github/actions/run-database-gate/action.yml:31-35,79-88 はopt-inして実行とTAP検証を行う。DB URLは .github/actions/setup-database-integration/action.yml:7-10,48-73 により設定される。実際のCI成功は未検証。
- 報告（未検証）: CI: 06-07は tsconfig.control-plane-tests.json:38-160、tsconfig.repository-remaining.json:33-105、tsconfig.repository-maintenance.json:28-38 の対象に見当たらず、tests内に当該ファイルのimportもなく、CI gateにも登録なし。4ケースは通常の宣言されたCI経路で発見されない。ただし直接Node testで実行できる可能性があり、ファイルそのものが到達不能とは断定しない。
- 報告（未検証）: tests/integration/awop-06-05-queue-ordering.test.ts:294 — D（CIでskip、価値はA候補）: 同時enqueueのsequence相違、サーバClockによるbackdate無視、一覧のsequence昇順を実DBで検出。FIFO・Clockは specの implementation-tasks/06-task-assignment/tickets/AWOP-06-05-R1-pr95-queue-contention-clock.md:28-35,52-56 の対象。
- 報告（未検証）: tests/integration/awop-06-05-queue-ordering.test.ts:331 — D（CIでskip、価値はA候補）: DBの依存TaskをDONE/CANCELEDへ変更後、待機解除と元時刻維持、手動保留の再queue時刻・sequence・旧新行、キャンセル理由を検査。先行ケース:294で作られるfixture行に依存し、単独実行では前提がない。
- 報告（未検証）: tests/integration/awop-06-05-queue-ordering.test.ts:393 — D（CIでskip、価値はA候補）: 既にactive行のあるTaskへの2並行enqueueが両方拒否され、active行1件、全行sequenceの相違、および部分indexの存在を検査。名前と異なりsequenceの連続性やsequence counter、孤立した非active行は直接検証しない。新規Taskへの同時2挿入で一方成功する競合も検証しない。
- 報告（未検証）: tests/integration/awop-06-06-waiting-lease-release.test.ts:915 — A: 不完全なWAITING projectionが別ProjectのQueue dispatchを妨げず、別ユーザーのTaskを選ぶことを実DBで検査。正常経路とProject間の隔離に価値があるが、全テスト集合中の厳密な唯一性は未確定。
- 報告（未検証）: tests/integration/awop-06-06-waiting-lease-release.test.ts:943 — A: resumable WAITING assigneeを別Projectでもfenceしつつ別assigneeのTaskとWAITING_RESUMEを2 turnで公平にdispatch、対象TaskとQueueの状態・version無変更を検査。実DBの横断的占有制約。
- 報告（未検証）: tests/integration/awop-06-06-waiting-lease-release.test.ts:994 — A: 別Projectで同一WAITING assigneeのclaimをINELIGIBLEで拒否し、Task・Queue無変更、claim/lease/reservation/execution/outboxが全て0であることを実DBで検査。Eligibility readは注入されるため、実Eligibility読取全体の検証ではない。
- 報告（未検証）: tests/integration/awop-06-07-runner-binding.test.ts:229 — D（CI未発見、価値はA候補）: 同一Userの2候補でPAUSEDを除外し、選択Runner、Lease・Execution binding、sessionを確認。実DBではなく選択関数の検査。
- 報告（未検証）: tests/integration/awop-06-07-runner-binding.test.ts:253 — D（CI未発見、価値はA候補）: Runner間にbindingとadapterの不一致を分散させ、条件の寄せ集めによる選択を拒否しbinding null・候補空を確認。仕様根拠は implementation-tasks/06-task-assignment/tickets/AWOP-06-07.md:22-29,37-42。
- 報告（未検証）: tests/integration/awop-06-07-runner-binding.test.ts:279 — D（CI未発見、価値はA候補）: 選択外Runner、古いexecution/session/restore generationを拒否し正しいbindingを受理する純粋関数判定を検査。実際のResult ingress認可は検査しない。
- 報告（未検証）: tests/integration/awop-06-07-runner-binding.test.ts:354 — D（CI未発見、価値はA候補）: 選択bindingをclaim transactionへ渡し、mock Prismaのlease/execution/outboxへのRunner・session・generation等の書込とbinding上の正当/他Runner/stale execution判定を検査。実DBのatomicityやResult ingress認可を検証するものではない。
- 報告（未検証）: B/Eとするには同一入力境界・観測結果・故障を検出する特定の実行可能な代替テストの照合が必要だが、今回確認できていない。06-07の:279と:354にはResult binding判定の部分重複があるものの、後者はreceiptからの伝播も含むためケース全体をBとしない。Fの互換性・動的参照の包括調査も未実施。

## Follow-up

- A候補としたDケースのCI復帰要否、および各Aケースの厳密な一意性を、同一境界を通る既存の実行可能テストと照合する。
- 06-05:393の連続sequence／孤立行の保証を残す必要がある場合は、現行assertionの不足を別途検討する。
- 指定baselineと実際のHEADの一致を、許可された読み取り手段で確認する。
