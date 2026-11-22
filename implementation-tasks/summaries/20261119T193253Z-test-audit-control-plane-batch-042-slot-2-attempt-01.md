# test-audit-control-plane-batch-042 実行Summary

- Task: test-audit-control-plane-batch-042
- Worker: slot-2
- Attempt: 97fc028e-4df7-419b-84ba-e2693ec82d49
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:32:53.251Z

## 実行結果

静的調査で18宣言・登録時18ケースを確認。一次分類は全18件D（提示CIでは各テストの実行条件が成立しない）。ただしDは実行状況であり価値と重複するため、価値評価を別記：A 15件、U 3件。ローカル専用DBでの実行可能性や価値の存在は、CI未実行を意味するDと矛盾しない。テスト実行・変更なし。

## 変更Path

- なし

## 検証

- 静的読取：対象4ファイル、package.json、CI workflow、DB gate actions、compiled test discovery、関連正式Ticket: 18登録を確認。実行・DB接続・外部接続なし。CIの条件は設定の静的分析であり、実ジョブの成功や実行履歴を検証していない。

## Findings

- 報告（未検証）: CI根拠：.github/workflows/ci.yml:33-39 は通常checkで RUN_DATABASE_INTEGRATION=0 を設定し、package.json:43-45,52 の通常テストはコンパイル済みテストを探索する。scripts/quality/run-compiled-tests.ts:44-60,81-86,98-125 と scripts/quality/database-gate-test-paths.ts:4-9 は登録済みDBゲートを除外する仕組み。対象4ファイルはいずれも workflow のPR critical gateおよびworkflow_dispatchのfoundation/workflow/product/intake各リストに登録されていない（.github/workflows/ci.yml:41-105,112-151,158-199、および .github/actions/run-{foundation,workflow,product}-database-gates/action.yml）。通常ジョブで発見されても対象ファイルのDBテストは全てskip。専用DB条件での手動ローカル実行は可能であり、過去の実行結果や外部CI設定は調査していない。
- 報告（未検証）: 以下、各項目の一次分類はD、括弧内は別軸の価値評価。Aは検査対象と実DB境界の重要性に基づく保持候補であり、他の全テストに対する厳密な唯一性を証明したものではない。B/Eは同一境界・結果・故障を検出する具体的代替を確認できず採用しない。
- 報告（未検証）: tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1176 D（A）：STARTING時の無効safe-stop拒否、結果永続化・Lease解放、重複と古い結果の拒否、未回答resume拒否、回答後の新Executionと新Lease、START claimを一連の実DB経路で検査。
- 報告（未検証）: tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1410 D（A）：Safety Queue経由で無効結果を拒否し、dispatch前のLease保持、dispatch後解放、結果再送の重複排除と新規結果拒否を確認。直送経路:1176とは境界が異なる。
- 報告（未検証）: tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1522 D（A）：通知のPENDING保存、未回答resume／不正選択拒否、回答の同一要求再送、同Session明示再開、回答・Execution・START outboxのDB状態を検査。正式Ticket implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-22-C5-D1-control-task-decision-resume.md:32-38 に対応。
- 報告（未検証）: tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1781 D（A）：1登録の内部でTask Impact変更、reservation range変更、別Task追加の3シナリオを順に実行。各々resume拒否、期待provenance不一致、WAITING維持、追加Executionなし・held Leaseなしを検査（同ファイル:1105-1151）。3ケース登録ではない。
- 報告（未検証）: tests/integration/awop-09-22-c5-d1/task-decision-answer.test.ts:1836 D（A）：他者と古いSession拒否に加え、同一登録内の6 rollback probeでRunner REVOKED、binding REVOKED、session OFFLINE、membership REVOKED、assignee null、execution RUNNINGを個別に変更し拒否理由とPENDING維持を検査（:1899-1932）。6つの別登録ではない。
- 報告（未検証）: tests/integration/awop-09-23-member-removal/member-removal.test.ts:537 D（A）：本番routeとDBで履歴競合による503とmembership/binding rollback、成功後の対象Projectの退出・Task WAITING・binding失効、別Project維持、重複409を確認。
- 報告（未検証）: tests/integration/awop-09-23-member-removal/member-removal.test.ts:778 D（A）：非Admin 403、古いProject versionとparticipant versionの409、および対象membershipとProject versionの不変をroute経由で確認。
- 報告（未検証）: tests/integration/awop-09-23-member-removal/member-removal.test.ts:899 D（A）：本番role mutationで最後のactive Project Adminの降格を拒否し、DB上のrole/status/versionが維持されることを確認。
- 報告（未検証）: tests/integration/awop-09-23-member-removal/member-removal.test.ts:955 D（A）：2 Adminからの同時削除について成功1・409拒否1、最終membership LEFT/version 1を確認。拒否理由はSTALE_VERSIONまたはDUPLICATE_REQUEST。
- 報告（未検証）: tests/integration/awop-09-23-project-deletion/project-deletion.test.ts:429 D（A）：偽造audit削除・直接UPDATE/TRUNCATE拒否、対象Projectとartifactの削除、別ProjectのauditとProject・users保持、再削除拒否を確認。artifact volume自体はMap実装であり実ストレージ境界の保証ではない。
- 報告（未検証）: tests/integration/awop-09-23-project-deletion/project-deletion.test.ts:592 D（A）：実行中TaskがあるとPROJECT_BUSYでProjectとTaskを残し、READY変更後に削除できることを検査。
- 報告（未検証）: tests/integration/awop-09-23-project-deletion/project-deletion.test.ts:641 D（A）：Map volumeで削除後ack失敗を注入し、DB行とbodyの復元、FAILED recovery記録、期限切れlease後の再試行成功を検査。実外部ストレージ障害ではない。
- 報告（未検証）: tests/integration/awop-09-23-project-deletion/project-deletion.test.ts:710 D（A）：同時削除のdurable winnerが1件、他方はduplicateまたはretry-required、Project消失を実DBで確認。
- 報告（未検証）: tests/integration/awop-10-03-c0-backup-generation.test.ts:219 D（U）：opt-in時に専用loopback awop_test設定をassertする設定ガード。通常CIはopt-inなしでskip。環境保護としての必要性と他のCI入口の同等保証は未確認。
- 報告（未検証）: tests/integration/awop-10-03-c0-backup-generation.test.ts:227 D（A）：完全／不完全backupの成功・失敗と候補選別、DBに格納した整合点・暗号化・宛先metadata・manifest・削除記録・payloadおよび読戻しを検査。capture入力はstubで、実snapshot取得や外部送信は検証しない。対応要件は implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-03-C0-backup-generation-checksum.md:13-28。
- 報告（未検証）: tests/integration/awop-10-03-c0-backup-generation.test.ts:328 D（A）：別Project contextで同じbackup IDを読むとscope拒否されることを実DB repositoryで確認。
- 報告（未検証）: tests/integration/awop-10-03-c0-backup-generation.test.ts:348 D（U）：trusted captureを平文objectへspreadするとcreate拒否、DBに行なし。tests/unit/awop-10-03-c0-backup-generation.test.ts:620-645 にメモリDBでの非trusted・改竄capture拒否はあるが、この正確なspread入力と実DB行なしの同等保証を確認できずE/Bとはしない。
- 報告（未検証）: tests/integration/awop-10-03-c0-backup-generation.test.ts:375 D（U）：保存結果のNOT_APPROVED、external data scope定数、S3 provider・region・非公開metadataを確認。暗号化や外部送信そのものの検証ではない。:227は一部のdestination属性を再検査するが、全assertionについて同一結果の代替とは未確認。
- 報告（未検証）: 登録数の内訳：decision 5、member removal 4、project deletion 4、backup 5。ループでtest()自体を登録する箇所は対象4ファイルにはない。:1781の3操作、:1836の6変更、project-deletion:483の2 Projectは既存テスト内の反復であり登録数を増やさない。一次D 18、A/B/C/E/F/U 0；別軸の価値評価A 15、U 3。
- 報告（未検証）: 基準commit 926772ffe2e8b13644de942190671860012db6c7 は依頼側の提示値であり、現在のHEAD・作業差分を独立検証する手段は使っていない。後続変更の有無は未確認。

## Follow-up

- CIで必要な専用DBゲートとしてどの保持候補を復元するか検討する。Dを削除根拠とせず、対象境界とテストコストを確認する。
- backupの設定ガード、plain capture、外部宛先metadataのUについて、対応する同入力・同結果・同故障の安定した代替を調査する。
