# test-case-audit2-cp-immediate-deletion-07 実行Summary

- Task: test-case-audit2-cp-immediate-deletion-07
- Worker: slot-2
- Attempt: d33ccc4d-aff9-4d7d-92d2-38f9ef003501
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T05:28:42.598Z

## 実行結果

指定コミットを確認し、旧台帳と対象宣言の一部を照合した。DB設定検査と一部の製品動作は現状維持と判定したが、残りは実装経路または同等の代替の確認が不足しているため未判定とした。DB操作、テスト実行、ファイル変更は行っていない。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; git cat-file -t e093d39b45979b5e05303a6bb7f6600b8e4b0c6f: HEADは指定コミットと一致し、対象オブジェクトはcommit。
- 旧台帳・対象テスト・package.json・CIの静的照合: 旧台帳の対象行を確認。実装経路と既存代替の照合は一部未完了。
- CASE|tests/integration/awop-09-06-policy-version-revocation-audit.test.ts|155|残す|DB検証を有効化した際の不正な接続先設定を失敗にする。同ファイルのDBケースは設定不正時にskipされる。|tests/integration/awop-09-06-policy-version-revocation-audit.test.ts:36,57,155,163: 静的照合
- CASE|tests/integration/awop-09-06-policy-version-revocation-audit.test.ts|163|未判定|Migration 24の適用履歴とsnapshot列を確認する。残存テーブルを使う現行経路と、代替の列・履歴・実行入口が同等か未確認。|tests/integration/awop-09-06-policy-version-revocation-audit.test.ts:163,170,181; tests/integration/prisma-table-definitions.test.ts:542: 静的照合は未完了
- CASE|tests/integration/awop-09-06-project-scoped-owner-audit.test.ts|340|残す|DB有効化時の不正設定を失敗にする。同ファイルのDBケースは設定不正時にskipされる。|tests/integration/awop-09-06-project-scoped-owner-audit.test.ts:42,185,340,348: 静的照合
- CASE|tests/integration/awop-09-06-project-scoped-owner-audit.test.ts|348|未判定|旧permissionテーブルのproject_id、機密列不在、索引等を確認する。現行利用と代替側の複合FK・索引の同等性を未確認。|tests/integration/awop-09-06-project-scoped-owner-audit.test.ts:348,364,370; tests/integration/prisma-table-definitions.test.ts:610: 静的照合は未完了
- CASE|tests/integration/awop-09-06-provider-permission-records.test.ts|102|残す|DB有効化時の不正設定を失敗にする。同ファイルのDBケースは設定不正時にskipされる。|tests/integration/awop-09-06-provider-permission-records.test.ts:32,53,102,110: 静的照合
- CASE|tests/integration/awop-09-06-provider-permission-records.test.ts|110|未判定|Migration 23の適用履歴とpermissionテーブルの機密列不在を確認する。残存スキーマの現行利用と履歴を含む同等代替を未確認。|tests/integration/awop-09-06-provider-permission-records.test.ts:110,117,128; tests/integration/prisma-table-definitions.test.ts:542: 静的照合は未完了
- CASE|tests/integration/awop-09-08-artifact-share-transaction.test.ts|426|残す|DB有効化時の不正設定を失敗にする。同ファイルの実DB共有テストは設定不正時にskipされる。|tests/integration/awop-09-08-artifact-share-transaction.test.ts:127,377,426,432: 静的照合
- CASE|tests/integration/awop-09-08-artifact-storage.test.ts|408|残す|DB有効化時の不正設定を失敗にする。同ファイルの実DB保存テストは設定不正時にskipされる。|tests/integration/awop-09-08-artifact-storage.test.ts:122,361,408,414: 静的照合
- CASE|tests/integration/awop-09-10-audit-event-store.test.ts|128|残す|DB有効化時の不正設定を失敗にする。同ファイルの監査DBテストは設定不正時にskipされる。|tests/integration/awop-09-10-audit-event-store.test.ts:33,87,128,136: 静的照合
- CASE|tests/integration/awop-09-10-audit-event-store.test.ts|136|未判定|適用済みMigrationと行・TRUNCATE用trigger名の存在を確認する。現行の監査保護における同等代替と実行入口を確認しきれていない。trigger名の存在は拒否動作そのものの検査ではない。|tests/integration/awop-09-10-audit-event-store.test.ts:140,154,254; prisma/migrations/00000000000010_awop_09_10_audit_append_only/migration.sql:146: 静的照合は未完了
- CASE|tests/integration/awop-09-14-C0/task-comment-repository.test.ts|231|残す|DB有効化時の不正な専用DB設定を失敗にする。後続のコメント永続化テストは設定不正時にskipされる。|tests/integration/awop-09-14-C0/task-comment-repository.test.ts:231,241; .github/workflows/ci.yml:82: 静的照合
- CASE|tests/integration/awop-09-14-I2/task-comment-browser-integration.test.ts|63|残す|DB検証要求時の不正設定を失敗にする。後続のHTTP・DB統合テストは設定不正時にskipされる。|tests/integration/awop-09-14-I2/task-comment-browser-integration.test.ts:63,68: 静的照合
- CASE|tests/integration/awop-09-19-c13-requester-private-request-list.test.ts|70|残す|DB有効化時の不正設定を失敗にする。後続のProject・Session分離テストは設定不正時にskipされる。|tests/integration/awop-09-19-c13-requester-private-request-list.test.ts:70,78: 静的照合
- CASE|tests/integration/awop-09-21-c14/conversation-delivery.test.ts|520|残す|DB有効化時の不正設定を失敗にする。後続の会話・承認テストは設定不正時にskipされる。|tests/integration/awop-09-21-c14/conversation-delivery.test.ts:520,532; .github/workflows/ci.yml:84: 静的照合
- CASE|tests/integration/awop-09-21-c16/plan-route.test.ts|442|残す|DB有効化時の不正設定を失敗にする。後続のPlan永続化テストは設定不正時にskipされる。|tests/integration/awop-09-21-c16/plan-route.test.ts:442,454: 静的照合
- CASE|tests/integration/awop-09-21-c2/request-plan-control.test.ts|284|残す|DB有効化時の不正設定を失敗にする。後続の会話・Plan永続化テストは設定不正時にskipされる。|tests/integration/awop-09-21-c2/request-plan-control.test.ts:284,294: 静的照合
- CASE|tests/integration/awop-10-03-c0-backup-generation.test.ts|219|残す|DB有効化時の不正設定を失敗にする。後続のbackup migrationテストは設定不正時にskipされる。|tests/integration/awop-10-03-c0-backup-generation.test.ts:219,227: 静的照合
- CASE|tests/integration/awop-12-06/git-reconciliation.test.ts|357|未判定|実Gitで異なるSHAのsquash・cherry-pickとRevert履歴を作る。確認関数に渡す証拠と現行製品経路の関係を十分に追えていない。|tests/integration/awop-12-06/git-reconciliation.test.ts:357,365,374,390,408,449: 静的照合は未完了
- CASE|tests/integration/migration-recovery.test.ts|56|残す|migrationディレクトリ名、各SQLの存在と非空を確認する。欠落や不正なファイルは配備・復旧を妨げる。旧台帳のbaseline側への移設は未実施。|tests/integration/migration-recovery.test.ts:56,63; tests/integration/prisma-baseline.test.ts:472: 静的照合
- CASE|tests/integration/request-intake-conversation.test.ts|423|残す|immutable Version書込み障害時にDraft、Request状態、Audit、APPLIEDが部分的に残る故障を実DBで検出する。代替側のAudit観測は確認できていない。|tests/integration/request-intake-conversation.test.ts:423,431,435,439,440,1637; .github/workflows/ci.yml:139: 静的照合
- CASE|tests/integration/runner-registration-removal.test.ts|162|残す|binding更新失敗時にRunner・credential・session・bindingが部分失効する故障を検出し、credentialが引き続き有効なことも確認する。自己解除側との同一入力・全観測の代替は未確認。|tests/integration/runner-registration-removal.test.ts:162,165,169,171; tests/integration/runner-self-revocation.test.ts:193; .github/workflows/ci.yml:79: 静的照合
- CASE|tests/invites/confirmation-code-route.test.ts|155|残す|公開HTTP入力resendがreissue handlerを一度呼び200を返すことを確認する。通常reissue入力のテストだけでは別名入力が壊れた故障を検出できない。|tests/invites/confirmation-code-route.test.ts:130,155,164; src/app/api/invites/[token]/confirmation-code/route-implementation.ts:91,98,242: 静的照合
- CASE|tests/load/artifact-completion-boundary.test.ts|72|残す|必要数2に対し保存済み一覧が空の場合にDONEを拒否する。必要数を満たした入力だけでは不足時の誤完了を検出できない。|tests/load/artifact-completion-boundary.test.ts:72,83,87; tests/unit/awop-04-01-D2-waiting-done-lifecycle.test.ts:230: 静的照合
- CASE|tests/load/authenticated-command-result-measurement.test.ts|37|未判定|認証付きResultのPOST、本文、送信回数を確認する。実DB測定の代替と通常PRの実行条件を十分に比較できていない。|tests/load/authenticated-command-result-measurement.test.ts:37,41,50; tests/load/database-fair-dispatch-measurement.test.ts:1128; .github/workflows/ci.yml:35,68: 静的照合は未完了
- CASE|tests/load/authenticated-command-result-measurement.test.ts|78|未判定|safe-stop Resultを測定送信する。実Route測定側のACK・単发送信・秘匿と通常PRでの実行条件の同等性を未確認。|tests/load/authenticated-command-result-measurement.test.ts:78,81; tests/load/database-safety-product-paths-measurement.test.ts:565; .github/workflows/ci.yml:35: 静的照合は未完了
- CASE|tests/load/authenticated-command-result-measurement.test.ts|182|未判定|Git operation reportの認証付き測定送信を確認する。実DB測定側の同じ観測と通常PRでの実行条件の同等性を未確認。|tests/load/authenticated-command-result-measurement.test.ts:182,185; tests/load/database-fair-dispatch-measurement.test.ts:1404; .github/workflows/ci.yml:35: 静的照合は未完了
- CASE|tests/load/database-fair-dispatch-cancel-diagnostics.test.ts|53|未判定|例外を投げるreason getterから生成した監査入力失敗について安全な診断値を確認する。実際の呼出元でこの入力が起こり得るかと、通常入力で必要な観測を確認できていない。|tests/load/database-fair-dispatch-cancel-diagnostics.test.ts:53,55,67; tests/load/database-fair-dispatch-cancel-diagnostics.ts:42; tests/load/database-fair-dispatch-measurement.test.ts:675: 静的照合は未完了
- CASE|tests/load/database-fair-dispatch-measurement.test.ts|929|未判定|認証Result受領後の永続化・重複・Task未完了を観測する。Safety測定がACK、受領時刻、測定境界を同一条件で観測するか未確認。|tests/load/database-fair-dispatch-measurement.test.ts:929,1128,1157,1175,1182,1218; tests/load/database-safety-product-paths-measurement.test.ts:695: 静的照合は未完了
- CASE|tests/load/http-api-measurement.test.ts|84|未判定|health測定入口が件数0と1001を通信前に拒否する。別入口の検査と共有パーサーの実行経路を十分に照合できていない。|tests/load/http-api-measurement.test.ts:84,223; scripts/load/health-api-measurement.ts:68,226,235: 静的照合は未完了
- CASE|tests/load/http-api-measurement.test.ts|145|未判定|件数上限での停止理由REQUEST_LIMITと時間上限前の停止を確認する。測定スクリプトの現行呼出元と固定代替を十分に確認できていない。|tests/load/http-api-measurement.test.ts:145,163,166; scripts/load/health-api-measurement.ts:132,206: 静的照合は未完了

## Findings

- 報告（未検証）: DB設定検査の判定は、当該ファイルを単独実行した場合も含む。同じ入口で設定不正を失敗させる固定代替は確認できていない。
- 報告（未検証）: 旧台帳の移設条件は提案として参照した。未判定の宣言について、削除可または残すと結論づけるための実装・代替・実行入口の照合は完了していない。

## Follow-up

- 未判定の各宣言について、現行呼出元、近接テストの実際のassertion、通常PRおよびDB Gateの実行対象を照合して判定を完了する。
