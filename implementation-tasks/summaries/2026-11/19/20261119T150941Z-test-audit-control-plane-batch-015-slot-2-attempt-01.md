# test-audit-control-plane-batch-015 実行Summary

- Task: test-audit-control-plane-batch-015
- Worker: slot-2
- Attempt: 16aeea52-b090-490c-a888-2bff620247ad
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T15:09:41.892Z

## 実行結果

静的調査で17宣言・17登録ケースを確認。主分類はD 7、U 10、A/B/C/E/F 0。Dは現行の設定済みCI経路で未実行という意味で、個別実行不能やテスト価値の欠如を意味しない。残りは他テストとの一意性・重複の確認が不十分なためU。実行や変更はしていない。指定ベースラインの現在HEADとの一致は検証していない。

## 変更Path

- なし

## 検証

- 静的読取のみ: テスト未実行。CI到達性は設定とソースから推定し、実CIログ・現HEAD・生成物は検証していない。

## Findings

- 報告（未検証）: 実行経路: package.json:43-45,51-54 はcompiled testを実行し、scripts/quality/run-compiled-tests.ts:44-60,71-85,119-125 はdist内の.test.jsを発見する。tsconfig.control-plane-tests.json:114,141 は04-10対象と04-12の下位ディレクトリ対象を含むが、04-11の2ファイルは該当する明示include・下位ディレクトリglobに含まれない。tsconfig.repository-remaining.json:33-104にもない。現行CIに04-11 2ファイルを個別実行する登録も見つからず、Dとした。動的importや別の未調査経路による実行は未証明。
- 報告（未検証）: CIの通常checkはRUN_DATABASE_INTEGRATION=0（.github/workflows/ci.yml:33-39）。04-12対象はDB gate登録から通常checkで除外され（scripts/quality/database-gate-test-paths.ts:4-13,109-123,141-153）、workflow_dispatchのworkflow DB gateで実行される構成（.github/workflows/ci.yml:158-166,193-195、.github/actions/run-workflow-database-gates/action.yml:64-73）。04-10対象は通常checkの候補。04-11 D0は直接実行されてもRUN_DATABASE_INTEGRATION=1でなければskip（tests/integration/awop-04-11-d0-integration-evidence-content.test.ts:172-175、tests/integration/awop-08-01-map-integrity/database.ts:7,79-80）。実際のCI結果は未確認。
- 報告（未検証）: tests/integration/awop-04-10-d2-finalizer-safety-audit.test.ts:265 U — ordered operations: mock上でCOMMIT/PUSH/DRAFT_PR呼出順、成功結果、監査未保存を検証。順序自体はテストが直接呼び出すため実際のsequencerによる順序保証は検出しない。他の観測と代替の網羅関係は未確認。
- 報告（未検証）: tests/integration/awop-04-10-d2-finalizer-safety-audit.test.ts:283 U — mode欠落とpayload digest不一致を拒否、remote呼出・audit保存なし。安全境界として価値があるが一意性未確認。
- 報告（未検証）: tests/integration/awop-04-10-d2-finalizer-safety-audit.test.ts:300 U — 成功PUSHの異なるcommit SHAをUNKNOWNとして拒否、dispatch後・auditなしを検証。一意性未確認。
- 報告（未検証）: tests/integration/awop-04-10-d2-finalizer-safety-audit.test.ts:314 U — malformed成功PUSHをUNKNOWN、dispatch後・auditなしと検証。名前と異なりaudit保存は検証していない。:300とは入力欠陥が異なりBと断定しない。
- 報告（未検証）: tests/integration/awop-04-10-d2-finalizer-safety-audit.test.ts:328 U — COMMITのSHA欠落とDRAFT_PR番号欠落をUNKNOWNとしauditなしを検証。1登録内の2入力であり各operation固有の欠陥、重複未確認。
- 報告（未検証）: tests/integration/awop-04-10-d2-finalizer-safety-audit.test.ts:346 U — FORCE_PUSHをMANUAL/AUTOMATICの2入力で評価・実行拒否、MERGEを同2モードで評価拒否、remote/audit無呼出。MERGEのboundary.executeは呼んでいない。一意性未確認。
- 報告（未検証）: tests/integration/awop-04-10-d2-finalizer-safety-audit.test.ts:370 U — PUSH lost-resultのreconciliation要求が外部retryなし・指定actionとなり、FORCE_PUSH commandを拒否。recoveryの価値あり、実際のremote retry実行までは見ていない。
- 報告（未検証）: tests/integration/awop-04-10-d2-finalizer-safety-audit.test.ts:384 U — FAILED remote statusを維持し、remote例外をUNKNOWNへ安全停止、audit保存なし。複数境界を含み代替未調査。
- 報告（未検証）: tests/integration/awop-04-10-d2-finalizer-safety-audit.test.ts:405 U — FORCE PUSH拒否に似た外部例外文言をPUSHのUNKNOWNに変換し、偽の拒否結果と区別。一意性未確認。
- 報告（未検証）: tests/integration/awop-04-11-d0-integration-evidence-content.test.ts:172 D — Prisma DBから一致するCOMMIT/REMOTE manifest、commit SHA、確認日時を読み、remote manifest改ざん後はnull。DB境界固有の価値はあり得るがCI未登録と価値は別軸。単体テストへの置換可能性は未確認。
- 報告（未検証）: tests/integration/awop-04-11-d3-done-negative-integration.test.ts:252 D — 1登録で7条件を反復: verifierPassed、evaluatorPassed、verifiedChangeMatchesCommit、verifiedChangeMatchesRemote、finalizerCompleted、integrationConfirmed、noUnresolvedHumanGate。前6相当のうちintegrationConfirmed以外は確認後もDONE不可、integrationConfirmedは確認後にtrueとなりeligibleだが未確認の直接遷移は拒否。CI未登録とは別にDONE安全条件に価値。
- 報告（未検証）: tests/integration/awop-04-11-d3-done-negative-integration.test.ts:289 D — 未同期Map事実を保持しつつ確認結果からPhase 1 DONE適格、入力・impact・snapshot不変を検証。現行要件との位相差はrequirements/04-workflow.md:232-239とテスト内のPhase 1注記:297を照合する必要があり、obsoleteと断定しない。
- 報告（未検証）: tests/integration/awop-04-11-d3-done-negative-integration.test.ts:345 D — SQUASHとCHERRY_PICKの2入力でin-memory evidence、digest、confirmationおよびDONE適格を検証。1登録。requirements/04-workflow.md:228-230に関連。
- 報告（未検証）: tests/integration/awop-04-11-d3-done-negative-integration.test.ts:374 D — PR候補が確認されてもfinalizer未完ならREVIEW再検査、eligible false。候補種別を含むため単一条件検査との同等性は未確認。
- 報告（未検証）: tests/integration/awop-04-11-d3-done-negative-integration.test.ts:407 D — REVERT拒否、evidence欠落WAITING、remote content改ざんとsnapshot digest不一致拒否、強制DONE拒否を1登録で検証。:465-475の直接遷移はallDoneConditionsのintegrationConfirmedをtrueに上書きしており、別の条件・state guardも関与する可能性があるため原因を断定しない。
- 報告（未検証）: tests/integration/awop-04-11-d3-done-negative-integration.test.ts:486 D — OFFLINEならREVIEWとeligible false、stale remote contentはrepository read null、baselineはintegration-requiredで拒否。in-memoryであり実DBのatomicityは証明しない。
- 報告（未検証）: tests/integration/awop-04-12/done-condition-fault-evidence.test.ts:207 U — 1登録で7条件（verifierPassed、evaluatorPassed、verifiedChangeMatchesCommit、verifiedChangeMatchesRemote、finalizerCompleted、integrationConfirmed、noUnresolvedHumanGate）を反復し、確認/WAITING、DONE不可、遷移拒否を検証。Evidenceは:166-205のテスト内recordFaultEvidenceで生成した配列であり、製品によるEvidence生成・永続化・秘匿を検証しない。DB接続hookはあるが本体にDB操作はない。tests/integration/awop-04-11-d3-done-negative-integration.test.ts:252は6条件で似た評価を行うが、通常CI未登録でありintegrationConfirmed分岐やassertionが異なるため安定した同一境界のB代替ではない。
- 報告（未検証）: 登録数の内訳: 04-10 9、04-11 D0 1、04-11 D3 6、04-12 1。ループはすべて登録済みtestの本体内で実行され、動的な複数test登録はない。:346のMANUAL/AUTOMATIC、:252の7条件、:345のSQUASH/CHERRY_PICK、:207の7条件は独立したruntime test件数ではない。

## Follow-up

- Uの10件について、同一入力境界・観測結果・faultを持つCI実行済み代替を個別比較し、A/B/C/Eを判断する。
- 04-11 2ファイルが意図的にCI対象外か、またPhase 1 Map条件の正式な決定を確認する。
