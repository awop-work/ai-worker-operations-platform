# test-audit-runner-batch-032 実行Summary

- Task: test-audit-runner-batch-032
- Worker: slot-3
- Attempt: 6738a1ea-f956-48bf-859e-e88041f1bbda
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-19T15:42:17.470Z

## 実行結果

静的調査による分類: 宣言18件、登録される想定のNode testケース18件。A=16、U=2、B=C=D=E=F=0。ループはテスト登録ではなく各テスト本体内の反復であり、ケース数を増やさない。Aは指定された安全境界を検出する暫定評価であり、全リポジトリに重複が絶対にないという証明ではない。

## 変更Path

- なし

## 検証

- 静的読取: 対象4ファイル、package.json、tsconfig.test.json、.github/workflows/ci.yml、関連Ticketとstatus定義: 18宣言・想定18登録を確認。テスト実行、CI実績確認、gitによる現時点検証は行っていない。

## Findings

- 報告（未検証）: 実行状況: tsconfig.test.json:7 は tests/**/*.ts を含み、package.json:21-22 のコンパイルと unit glob が4ファイルを対象とする。.github/workflows/ci.yml:72-76 はコンパイル後に unit を実行する。対象に skip・条件付き登録は見当たらないが、前段失敗等で実行されない可能性はある。実際のCI実行・成功は未確認。実行状況とテスト価値は別軸で重なりうるため、CI対象であることだけをもってAやDとは判定しない。
- 報告（未検証）: 仕様根拠: specの implementation-tasks/05-local-runner/tickets/AWOP-05-06-C0-journal-schema-persistence.md:24-40 はidentity、5状態、不正入力拒否を、AWOP-05-06-C1-intent-result-lifecycle.md:24-41 はIntent先行・Result・UNKNOWNを、AWOP-05-06-C2-idempotent-receive-replay.md:24-40 は重複・payload mismatch・stale排除を要求する。AWOP-05-06-R1-pr76-review-correction.md:25-37 はlifecycle境界・不正保存データの拒否を規定する。
- 報告（未検証）: tests/unit/awop-05-06-idempotent-receive-replay.test.ts:69 「stale workflow reads follow the rejected effect path and retain uncertainty」 A: 実際のworkflow dispatchを挟み、読み取り待機中のcurrent失効でEFFECT_REJECTEDおよびUNKNOWN/null/NOT_NOTIFIEDを確認。内部反復はreason={STALE_SESSION,RESTORE_GENERATION_MISMATCH}×readFails={false,true}の4組で、独立登録は1件。
- 報告（未検証）: tests/unit/awop-05-06-idempotent-receive-replay.test.ts:113 「normalizes operation identity and serializes concurrent duplicate receives」 A: 並行receiveがNEW/STARTEDとDUPLICATEとなり保存1回、さらに大文字digestを不正として拒否する。
- 報告（未検証）: tests/unit/awop-05-06-idempotent-receive-replay.test.ts:128 「invalid operation identity is rejected before persistence or an effect」 A: invalid={空operationId、不正digest、空taskId、空executionId、空白sessionId、負restoreGeneration}の6反復で入力拒否、書込・副作用ゼロ、一覧空を確認。登録は1件。
- 報告（未検証）: tests/unit/awop-05-06-idempotent-receive-replay.test.ts:149 「returns the durable Result on replay without writing or re-running the operation」 A: 完了後receiveOperationとreplayResultのResult一式、保存内容と書込回数不変を検証。テスト名に反し、このケース自体はeffect callbackを実行して再実行回数を計測していない。
- 報告（未検証）: tests/unit/awop-05-06-idempotent-receive-replay.test.ts:193 「runs a received operation once even when the same receive is concurrent」 A: 並行receiveAndRunと後続runWithIntentの再送で副作用1回、NEW件数と再取得結果を確認。
- 報告（未検証）: tests/unit/awop-05-06-idempotent-receive-replay.test.ts:232 「rejects a different payload before changing the durable Journal」 A: 同一IDのdigest差異をPAYLOAD_MISMATCHとし、保存内容と書込数が不変。
- 報告（未検証）: tests/unit/awop-05-06-idempotent-receive-replay.test.ts:249 「does not replay a Result from an old Execution, Session, or restore generation」 A: replayResultで実行・セッション・復元世代をそれぞれ変化させ、対応する3種類のstaleエラーを検証。
- 報告（未検証）: tests/unit/awop-05-06-intent-result-lifecycle.test.ts:55 「persists Intent before invoking a side effect and then stores its Result」 A: callback内部でSTARTEDが保存済みでResult未設定であること、完了後のResult/pre/post/通知状態を検証。使用するメモリFSは実ディスク耐久性を証明しない。
- 報告（未検証）: tests/unit/awop-05-06-intent-result-lifecycle.test.ts:83 「requires an Intent and keeps an UNKNOWN Git result non-successful」 A: 未登録ResultのNOT_FOUND、Git UNKNOWN保存・読取、終端からSUCCEEDEDへの変更拒否を確認。
- 報告（未検証）: tests/unit/awop-05-06-intent-result-lifecycle.test.ts:111 「recordIntent preserves the Intent outcome and duplicate protection」 A: recordIntentのSTARTEDと同一IntentのDUPLICATE拒否を検証。receiveOperationの重複判定とは入口・観測結果が異なる。
- 報告（未検証）: tests/unit/awop-05-06-intent-result-lifecycle.test.ts:118 「records an uncertain effect as UNKNOWN when the effect throws」 A: dispatch後を想定するeffect例外を呼出側へ返しつつResultをUNKNOWNにする。
- 報告（未検証）: tests/unit/awop-05-06-operation-journal.test.ts:70 「validates the Journal identity schema and all lifecycle statuses」 A: identityの値・凍結と全lifecycle形状の受理を検証。内部反復はsrc/journal/operation-journal.ts:49-55 のRECEIVED、STARTED、SUCCEEDED、FAILED、UNKNOWNの5値で登録は1件。凍結だけは実装詳細の性質があるが、状態schema検証を含むため全体をAとした。
- 報告（未検証）: tests/unit/awop-05-06-operation-journal.test.ts:87 「rejects malformed status and missing execution identity before persistence」 A: 不正status、executionId欠落、負generation、逆行updatedAtのvalidationエラーと一部fieldを確認。実際に永続化を試みるケースではない。
- 報告（未検証）: tests/unit/awop-05-06-operation-journal.test.ts:98 「record validation does not trust a code thrown while examining input」 U: getter検査時に偽装されたjournal error codeと循環intentをINPUT_INVALIDへ変換する挙動を検証。外部入力としての到達性・互換性・同等検出の有無が未確定。
- 報告（未検証）: tests/unit/awop-05-06-operation-journal.test.ts:112 「creates, reads, and updates a Journal record without changing its identity」 U: create/read、recordIntent/recordResultでidentity・時刻維持、duplicate create・不正statusを検証。複数境界の混在につき各検出の一意性と削除可能性を立証できない。
- 報告（未検証）: tests/unit/awop-05-06-pr76-review.test.ts:87 「enforces the lifecycle field matrix at the parser boundary」 A: 正常形 {RECEIVED,STARTED,SUCCEEDED} と不正形 {RECEIVEDにIntent付き, STARTEDにoperationKindなし, STARTEDにintentなし, STARTEDにresult付き, terminalにresultなし} のfield別拒否を確認。内部8反復で登録は1件。
- 報告（未検証）: tests/unit/awop-05-06-pr76-review.test.ts:107 「requires Intent/Result lifecycle APIs and rejects backward transitions」 A: startedでのcreate拒否、IntentなしResult拒否、直接遷移・逆遷移拒否、正常Intent/Result、終端後の変更拒否を検証。
- 報告（未検証）: tests/unit/awop-05-06-pr76-review.test.ts:137 「rejects an invalid lifecycle shape when restoring durable storage」 A: 保存JSONにRECEIVEDとIntentを混在させ、readでSTORAGE_INVALIDを確認。メモリFSからの復元であり実ファイル境界は未検証。
- 報告（未検証）: 基準commit ceec19caf5a86c11c8bd5c9709473338aa5586ae はCoordinator提示。会話冒頭のGit状態は同じ短縮ID ceec19c・cleanを示すが、その後の状態や完全なcommit IDは独立確認していない。後続変更の証拠は観察していない。

## Follow-up

- Uの2件について、実運用からの入力到達性と他テストの同一入口・同一結果・同一故障検出を確認する。
- Aの全件について厳密な重複除去を検討する場合は、対象外テストも含めた網羅的な代替照合が必要。
