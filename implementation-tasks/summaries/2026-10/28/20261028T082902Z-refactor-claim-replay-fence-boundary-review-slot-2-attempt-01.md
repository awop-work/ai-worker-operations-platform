# refactor-claim-replay-fence-boundary-review 実行Summary

- Task: refactor-claim-replay-fence-boundary-review
- Worker: slot-2
- Attempt: 82f56878-9331-42b8-ad8c-3ef77c51c84c
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-28T08:29:02.070Z

## 実行結果

指定された3ファイルのSHAはすべて一致した。リプレイと契約フェンスの処理順、および既存テストを確認した。2件のmixed-decision observation自体は提示されていないため、その具体的な指摘との照合は未完了。

## 変更Path

- なし

## 検証

- shasum -a 256 on the three specified source files: 3件ともタスク契約のSHAと一致。
- 関連ソース、要件、スキル、テストの読み取りと検索: 読み取りのみ。指示に従いテスト、DB、ネットワーク接続は実行していない。

## Findings

- 報告（未検証）: 観察: requirements/06-task-assignment.md:33-43 は二重受領の防止、受領時の認可・依存・競合・Runner条件の再確認、部分的な受領を残さない原子性を要求する。
- 報告（未検証）: 観察: src/control-server/task-assignment/claim-reservation/claim-reservation-transaction.ts:418-450 では、preflight PRESENTでtransaction内の既存receiptが見つかると、admission、receipt lock、eligibility、contract fenceより前にreplayResultを返す。この関数内ではその経路で現在の認可・eligibilityを再評価しない。呼出元の認可は指定されたソース範囲外なので確認していない。
- 報告（未検証）: 観察: 同transaction.ts:441-505 では、fast pathが返らない場合、設定済みadmission lock、project等のreceipt boundary lock、対応可能な場合のwaiting admissionを通る。durable clientのABSENT preflightではeligibilityを先に読み、INELIGIBLEなら同じlock下でreplayを再読して存在すれば返し、なければ元のエラーを返す。他のエラーは再読せず伝播する。eligibility成功後もauthoritative replayを読む。UNKNOWNまたは非durableのABSENTではlock後にreplayを先に読み、存在しなければeligibilityを読む。PRESENTだったのに両読取で見つからなければPERSISTENCEとなる。狭いtest doubleはdurable ABSENT経路と異なる。
- 報告（未検証）: 観察: 新規受領はeligibilityの後、contract fence、conflict decision、admission capacity、reservation overlapの順に検査し、taskとqueueの条件付き更新、Claim、Lease、Reservation、Execution、Outbox、必要なworkflow evidence、replay snapshotの順に同一transactionで書く（transaction.ts:502-678）。transaction conflictは通常のclientではretry、caller-owned transactionでは外側に伝播する（同:703-726）。
- 報告（未検証）: 観察: claim-reservation-replay.ts:221-300,302-367 は完全性を先に検査する。nullの必須Execution・snapshot・Claim・Lease・Reservation、無効なversion incrementまたは日時はPERSISTENCE。完全なrowがINVALIDATEDならmatcherを短絡しREPLAY_CONFLICT、それ以外の不一致もREPLAY_CONFLICT。matcherはcommand identity、payload、versions、Execution、Claim、Lease、Reservationの順に短絡し、各generation、reservation kind、JSON range、base SHAを比較する。rangeは必須null検査ではなくJSON一致で扱う。
- 報告（未検証）: 観察: claim-reservation-contract-fence.ts:45-53,56-182 はdelegate欠落時に既存の狭いtest double向けにreturnする。delegateが揃う場合、Task→Plan→APPROVED Request→PlanのContract Version→同root・requesterによる最新approved Versionの順で読み、各identityとinputを検査する。不一致はINELIGIBLE、transaction conflictと既存のclaim errorは伝播し、その他の読取エラーはPERSISTENCE。最新versionはversionNumber降順、createdAt降順、ID昇順で選ぶ。
- 報告（未検証）: 既存テスト: tests/integration/awop-06-03-same-task-concurrency.test.ts:892 の「replaying one operation ID keeps one receipt set and one outbox row」は同一replay、件数、eligibility呼出数、およびpayload・execution ID・expected task version変更を検証する。tests/unit/awop-06-02-C2-claim-failure-recovery.test.ts:504,537 の「a duplicate request replays the persisted receipt without duplicating side effects」「invalidated receipt cannot be resurrected by replaying its original operation」は同一replayと完全なINVALIDATED rowを検証する。
- 報告（未検証）: 既存テスト: tests/unit/awop-06-03-claim-reservation-faults.test.ts:229,274,296,327,345,370 の各テストはlock・replay・eligibilityの経路を扱う。ただし:296のtest doubleではeligibility呼出数が0であり、durable ABSENTのeligibility失敗後の再読そのものの証明として扱えない。実DB側には同integration test:1038の「a retry with an empty preflight replays after the first receipt commits」がある。
- 報告（未検証）: カバレッジの限界: 検索したClaim replayテストでは、generationの各保存先不一致、reservation kind・range・base SHAの個別不一致、また不完全snapshotとINVALIDATEDの同時成立時のPERSISTENCE優先を直接assertするケースは見つからなかった。正常fixtureに値があることは不一致テストの証拠ではない。
- 報告（未検証）: 既存テスト: tests/unit/awop-06-02-C1-command-outbox-transaction.test.ts:362,377 の「receipt rejects a READY Task while its Request awaits reapproval」「receipt rejects a Task Plan that points at an older approved Contract Version」はINELIGIBLEとtask・queue更新ゼロをassertする。tests/integration/awop-06-02-claim-reservation-transaction.test.ts:309 の「claimTaskInTransaction commits every receipt and workflow transition」は現在のapproved fixtureで受領成功を確認し、同:340の「a reapproval-first Project lock rejects an old receipt before side effects (caller-owned: false/true)」はRequestを承認待ちへ変える競合とreceipt行ゼロを確認する。後者は新旧approved versionの切替そのもののDB検証ではない。DBテストは環境条件によってskipされ、今回は実行結果を確認していない。
- 報告（未検証）: 評価・提案: replay matcherは既にidentity、payload、version、各receiptの局所predicateに分かれ、fenceも依存するDB読取ごとにfail-closed guardを置いている。提示されたコードだけでは、構文の混在を理由に新たな抽象化が必要な具体的な保守上の欠陥は確認できない。変更する場合もpropertyの評価順と短絡、完全性→INVALIDATED→matcherのエラー順、fenceの読取・例外順、delegate欠落時のdouble挙動を維持する必要がある。不足する境界テストは、実際にその条件を変更する場合に既存テストを拡張するのが最小の検証候補。
- 報告（未検証）: 制限: 対象の2件のmixed-decision observationの本文や位置が契約に含まれていないため、上記評価をその指摘の解消判定に代用できない。今回の限定範囲では不要コードの削除候補も確定していない。

## Follow-up

- 2件のsource-versioned mixed-decision observationの本文と対象行を提示してほしい。提示後、それぞれの具体的な保守負担と最小修正の要否を照合できる。
