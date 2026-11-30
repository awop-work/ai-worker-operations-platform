# test-audit-control-plane-batch-111 実行Summary

- Task: test-audit-control-plane-batch-111
- Worker: slot-2
- Attempt: d9fb1bdd-e781-4f3f-b0e3-3ad4f82faa7e
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-20T01:31:17.586Z

## 実行結果

静的調査で対象5ファイルの17宣言・通常登録17テストを確認。暫定分類はA 15、U 2、B/C/D/E/F 0。動的登録はなく、テスト内ループは追加テストを登録しない。重複の網羅的確認と実際のHEAD照合は未完了のため部分報告。

## 変更Path

- なし

## 検証

- 静的ファイル閲覧・検索: 対象5ファイル、CI、package scripts、テストコンパイル・発見・DB除外、関連要件を確認。実行・変更なし。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:18-39 のPR・手動実行のcheckは npm run check を呼び、package.json:45,51-53 はコンパイル後 test:run:regular を実行する。tsconfig.control-plane-tests.json:69 は5ファイルを含み、scripts/quality/run-compiled-tests.ts:44-60,81-86,119-125 はコンパイル済み .test.js を発見して node --test に渡す。DB gate除外は tests/integration のみが対象（scripts/quality/database-gate-test-paths.ts:11-13,126-151）。対象にskip指定や条件付き登録は見当たらない。ただしCIの実行成功は確認していない。実行状態とテスト価値は別軸であり、重なり得る。
- 報告（未検証）: tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:183 — A: WAITING再開時、変更前のSnapshotは許可、Task version変更後はSTALEとCONFLICT_INPUT_CHANGEDを返す。古い判定の再利用拒否を検出する。
- 報告（未検証）: tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:233 — A: CONFLICT待機からdecision IDなしで遷移すると指定field付きエラーになり、Task更新数は0。再開ガードと非更新を検出する。
- 報告（未検証）: tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:300 — A: HUMAN_GATE待機でもdecision IDなしの再開を拒否し、Task更新数0を確認。前ケースと待機理由が異なる。
- 報告（未検証）: tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:367 — A: 2種類のSnapshot readerに外部DBエラーを与え、共通の安全なメッセージで隠し、DB固有コードを露出しないことを検出。ループはトランザクション内readerと通常readerの2入力であり1テスト。
- 報告（未検証）: tests/unit/awop-07-05-c1-conflict-reevaluation-races.test.ts:388 — A: Task欠落、Map version参照欠落、Map node RETIREDの3入力で異なるエラーを、それぞれ2種類のreaderで確認する。計6呼出しだが1テスト。
- 報告（未検証）: tests/unit/awop-07-07-c0-human-gate-domain.test.ts:19 — U: 作成時OPEN、blocker ID、Gateとevidence配列のfreezeを確認。重要な待機参照に関係する一方、freezeの独自性・利用側契約および他テストとの同一境界の比較が不十分。
- 報告（未検証）: tests/unit/awop-07-07-c1-approver-resubmission.test.ts:18 — A: RETURNの任意要件をcurrentとhistory両方に保存し、入力と履歴を独立コピーする。入力ループは {}、requiredWorkのみ、空requiredEvidence、missingInformation/requiredWork/requiredEvidence/resubmissionCondition全部の4種類。配列変更が履歴や元入力に波及しないことも確認する。全体で1テスト。requirements/07-conflict-and-gates.md:303 は不要な差し戻し項目を強制しない要件を示す。
- 報告（未検証）: tests/unit/awop-07-07-c1-approver-resubmission.test.ts:96 — A: judgment別の最初の承認者とrole/schemaVersionを確認。5入力はRUNNING_TECHNICAL_SCOPE_ADDITION→TASK_ASSIGNEE、REMOTE_INTEGRATION_EVIDENCE_SELECTION→TASK_ASSIGNEE、MAP_CHANGE_SET_BEFORE_DONE→TASK_ASSIGNEE、CLAIM_BEFORE_FOLLOW_UP_TASK_CONTROL→REQUESTER、MULTI_REQUESTER_TASK_PRIORITY→PROJECT_ADMIN。1テストであり、requirements/07-conflict-and-gates.md:286-295 の承認者選択に関わる。
- 報告（未検証）: tests/unit/awop-07-07-c2-gate-authorization.test.ts:20 — U: 利用不能ストレージのエラー型、コード、名前、メッセージ、field、および偽造オブジェクト・Proxy拒否を確認。失敗表現・識別の外部契約と低価値な内部表現の切り分けに追加根拠が必要。
- 報告（未検証）: tests/unit/awop-07-07-c2-gate-authorization.test.ts:83 — A: PROJECT_VIEWを持つ現在の有効な承認者をTASK_EXECUTEなしで許可し、scope、actor、membership/permission versionを返すことを確認。
- 報告（未検証）: tests/unit/awop-07-07-c2-gate-authorization.test.ts:96 — A: authorization拒否と別Project membership拒否の理由、および入力の非変更を確認する。純粋評価関数の確認であり、実DB mutationの不在を直接検証してはいない。
- 報告（未検証）: tests/unit/awop-07-07-c2-gate-authorization.test.ts:116 — A: 呼出側がPROJECT_VIEWの代わりにTASK_EXECUTEを与えた場合のAUTHORIZATION_DENIEDを確認。
- 報告（未検証）: tests/unit/awop-07-07-c2-gate-authorization.test.ts:126 — A: role不一致、VIEWER、LEFT、REVOKEDの4入力でMEMBERSHIP_DENIEDを確認。
- 報告（未検証）: tests/unit/awop-07-07-c2-gate-authorization.test.ts:163 — A: 古いversion、異なるactor、承認済みGateをそれぞれSTALE_VERSION、APPROVER_MISMATCH、GATE_NOT_OPENで拒否する。
- 報告（未検証）: tests/unit/awop-07-09-c0-scope-expansion-proposal.test.ts:39 — A: Contract内の追加範囲をHuman Gate／Task Assigneeに送り、依存範囲と継続可能範囲、追加範囲の書込み禁止を確認。requirements/07-conflict-and-gates.md:196-198 に対応する。
- 報告（未検証）: tests/unit/awop-07-09-c0-scope-expansion-proposal.test.ts:63 — A: Contract外のdocs追加をRequester再承認に振り分け、scope変更と書込み禁止を確認。
- 報告（未検証）: tests/unit/awop-07-09-c0-scope-expansion-proposal.test.ts:78 — A: 現在の実行範囲に含まれる子パスを追加要求すると重複エラーを返す。
- 報告（未検証）: Aは検出対象が重要で、今回確認した範囲では同一の代替境界を確定できなかった暫定判定。B/Eに必要な同一入力・結果・faultを持つ特定代替テストは確認しておらず、削除推奨はない。全テストは静的検査のみ。ループはfail-fastのため先行アサーション失敗時に後続入力に到達しない。
- 報告（未検証）: 指定baseline 926772ffe2e8b13644de942190671860012db6c7 は依頼側の提示値。利用可能な読み取りツールではGit HEADを照合できず、baseline以降の変更有無は未確認。

## Follow-up

- 対象HEADをbaselineと照合し、各A/Uについて同じ入力境界・観測結果・faultを検出する代替テストの網羅的比較を行う。
