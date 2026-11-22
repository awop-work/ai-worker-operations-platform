# test-audit-control-plane-batch-076 実行Summary

- Task: test-audit-control-plane-batch-076
- Worker: slot-3
- Attempt: 84ca9b11-c2c5-449e-bd99-8f7ddd242f6a
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T20:10:28.949Z

## 実行結果

静的調査で13宣言・13登録ケースを確認。暫定の主分類はA:12、U:1、B/C/D/E/F:0。テスト実行はしていない。テスト全体の価値と、個別assertionの検出不足は重なり得る。

## 変更Path

- なし

## 検証

- 静的閲覧: 対象3ファイル、CI workflow、package.json、tsconfig、compiled test runner、関連仕様・ticket: 完了。テスト、コマンド実行、外部接続は依頼に従い実施していない。

## Findings

- 報告（未検証）: 根拠: specのrequirements/coordinator-worker-architecture.md:111はWorkerによる直接Worker起動を禁止し、requirements/07-conflict-and-gates.md:220は子TaskをSupervisorへ提案すると規定。specのimplementation-tasks/04-workflow/tickets/AWOP-04-03-R4-pr18-durable-proposal-reservation.md:55-61は耐久予約、原子性、再送と失敗時の安全性、同R5-pr18-production-ingress-composition.md:49-55はSupervisor入口の接続とfail-closedを要求する。以下のAは各ケースが検出する重要な境界に基づく暫定判断で、全リポジトリに同等テストが存在しないことの証明ではない。
- 報告（未検証）: tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:29 A — direct Worker launchをevaluate、launch、evaluateProposalで拒否し、lease取得・解放およびprocess起動が起きないことを確認。直接起動禁止の境界。
- 報告（未検証）: tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:135 A — サーバーのcurrent task version 4に対するproposal version 3をSTALEで拒否し、gateを呼ばないことを確認。
- 報告（未検証）: tests/unit/awop-04-03-d2-worker-task-proposal-integration.test.ts:179 A — 1ケース内でserver snapshot欠落、client snapshotのみ、current execution欠落、read例外、version欠落をSTALEで拒否する。generation mismatch部分は検出不足: :266-277ではserverSnapshotを設定せずclient snapshotだけを変更しており、src/control-server/request/supervisor/worker-task-proposal/worker-task-proposal-integration.ts:135-153とworker-task-proposal-integration-input.ts:95-97から、generation比較前のsnapshot欠落だけで同じ期待結果になる。ケース全体は他の有効なassertionがあるためDではない。
- 報告（未検証）: tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts:229 A — fake repository経由で初回予約、同一identityのduplicate、同proposal IDのfingerprint不一致、release後のstale fenceを検査。DB一意制約の実証ではない。
- 報告（未検証）: tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts:248 A — fake transactionで成功時のCOMMITTED/taskIdとhandoff例外時のエラーコード・RESERVED維持を検査。fakeClientの$transaction (:125-131) はrollbackを実装しておらず、テスト名にあるDB原子性・rollback自体は実証しない。
- 報告（未検証）: tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts:281 A — production factoryがin-memory許可などのoptionsでもdurable storage不在をRESERVATION_UNAVAILABLEで拒否。内部forは同一createWorkerTaskProposalIntegrationを2回実行するだけで、登録ケースは1件、異なるfactoryの検証ではない。
- 報告（未検証）: tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts:299 A — clientあり・task handoffなしのproduction factoryがHANDOFF_FAILEDを返し、reservation行を作らない。内部forの2要素はいずれも同一factoryで、登録ケースは1件。r5:257はSupervisor入口という異なる境界なので、これだけではBとしない。
- 報告（未検証）: tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts:319 A — transaction-aware completionのないreservationではHANDOFF_FAILEDとなりhandoffが起きない。
- 報告（未検証）: tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts:335 A — foreign projectとtask version不一致をそれぞれscope violation／STALEで拒否し、reservation行がないことを確認。
- 報告（未検証）: tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts:352 A — nonproduction submit経路でreservation commitのSTALEを安定したRESERVATION_STALE codeとreasonに変換する。
- 報告（未検証）: tests/unit/awop-04-03-r4-durable-proposal-reservation.test.ts:371 U — fake clientのprivate _engineを書き換え、接続前のacceptedから切断後RESERVATION_UNAVAILABLEを検査する。fail-closed自体は重要だが、Prismaのprivate engine表現に依存し、実接続障害への有効性や同等な代替の有無を静的証拠だけで判断できない。
- 報告（未検証）: tests/unit/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts:191 A — Supervisor production入口のaccepted結果とtask ID、同一compositionおよび再生成後のduplicate拒否、handoff一回を検査。fake Prismaであり、実DBの耐久性・transaction rollbackは証明しない。snapshot/gate/handoff呼出し回数のassertionも含む。
- 報告（未検証）: tests/unit/awop-04-03-r5-production-worker-task-proposal-ingress.test.ts:257 A — Supervisor入口でhandoff欠落、snapshot reader欠落、Prisma欠落の3条件をそれぞれ理由コード付きで拒否し、gate/handoff/予約行がないことを確認。
- 報告（未検証）: 動的登録: 対象3ファイルはすべてtop-levelのtest宣言のみで、loopによるtest登録やデータ駆動登録はない。r4:282,301のループはいずれも1テスト内の実行で、各配列パラメータは[createWorkerTaskProposalIntegration, createWorkerTaskProposalIntegration]。登録数の内訳はd2 3、r4 8、r5 2。
- 報告（未検証）: CIの静的経路: .github/workflows/ci.yml:18-39のcheckはPRとworkflow_dispatchでRUN_DATABASE_INTEGRATION=0のnpm run checkを実施。package.json:51-53のbuildとtest:run:regular、tsconfig.control-plane-tests.json:69のtests/unit/awop-*.test.ts、scripts/quality/run-compiled-tests.ts:44-60,71-85,98-125の探索と実行につながる。scripts/quality/database-gate-test-paths.ts:11-13,126-153の除外はintegration pathのみなので本3 unitファイルを除外しない。テストにskip条件は見当たらないが、CI実行・成功を確認したわけではない。D判定の根拠はない。
- 報告（未検証）: 比較の限界: B/Eを成立させる同一入力境界・結果・故障を検出する特定の安定代替は確認していない。いずれもfakeを使うunitであり、高価な実境界Eとは判断しない。Fと断定できる互換性・動的参照の証拠もない。
- 報告（未検証）: 基準commitは依頼指定の926772ffe2e8b13644de942190671860012db6c7。提供された開始時git statusは短縮ID 926772fと一致するが、現HEADの完全なハッシュや後続変更は独立検証していない。

## Follow-up

- d2:266のgeneration mismatchについてserver-owned snapshotを与え、generation比較を実際に通る検証を別途検討する。
- r4:248の原子性・rollbackは専用DB integrationで検証状況を確認する。r4:371は実Prismaの接続障害に対する有効性を確認する。
