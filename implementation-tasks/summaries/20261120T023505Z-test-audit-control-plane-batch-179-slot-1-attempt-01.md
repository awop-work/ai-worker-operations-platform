# test-audit-control-plane-batch-179 実行Summary

- Task: test-audit-control-plane-batch-179
- Worker: slot-1
- Attempt: a0cfdc14-42b4-4c86-9a34-af6afdd5c151
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-20T02:35:05.863Z

## 実行結果

静的監査: 13宣言、通常の登録時13実行ケース。一次分類はA 11、U 2、B/C/D/E/F 0。各Aは重要な境界・故障を検出する暫定評価であり、全テストとの重複不存在を証明したものではない。実行条件とテスト価値は別軸で、未実行でも価値があり得る。テスト実行・ファイル変更・外部接続はしていない。指定baseline 926772ffe2e8b13644de942190671860012db6c7について、提供された開始時情報は短縮ID 926772fと一致するが、現在のHEADを独立確認していない。

## 変更Path

- なし

## 検証

- 静的読取: target test、package.json、tsconfig.repository-remaining.json、CI workflow、compiled runner、関連要件: 完了。テスト・ビルド・実DBの実行は契約上禁止のため未実施。

## Findings

- 報告（未検証）: 実行経路: .github/workflows/ci.yml:18-39 のPR・手動起動のcheckは npm run check を実行。package.json:22-23,45,51-53 がrepository-remainingをコンパイルしregular runnerへ渡す。tsconfig.repository-remaining.json:89 は対象を明示包含し、scripts/quality/run-compiled-tests.ts:44-60,80-86,119-125 は出力された.test.jsを発見してnode --testに渡す。scripts/quality/database-gate-test-paths.ts:11-13,126-151 のDBゲート除外はintegrationパスに限定され、対象unitを除外しない。通常CIで実行予定だが実行成功は未確認。各宣言にskip条件なし。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:550 A — invalid Role inputs are rejected before authorization or writes: userId='invalid/user'、roleKey='NOT_A_ROLE'、kind='unknown'、expectedVersion=-1、createdAt=undefinedを1登録内で順次検証し、INVALID_INPUT、認可呼出・transaction・membership auditなしを確認。途中失敗時は以後の入力を検証しない。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:566 A — role API rejects an invalid session generation without writing: restoreGeneration=-1nの認証済みPATCHが400とROLE_PERMISSION_REQUEST_INVALIDを返し、transactionとmembership auditを行わないことを検証。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:593 A — Project Admin changes a Membership Role through the existing audit port: MEMBER→VIEWERのACCEPTED、保存されたRole、ROLE_CHANGE audit、権限auditなし、MEMBERSHIP_MANAGE認可要求を確認。DBはfakeで永続化実証ではない。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:610 U — demoting a member revokes all additional roles in the same mutation: ACCEPTEDとadditionalRole削除呼出1回を確認するが、fakeは削除対象を確認せず常にcount=2を返し、実際の削除もtransaction原子性も検証しない。tests/integration/awop-09-21-c1-fixed-role-auth.test.ts:29-31 はViewer降格と実DBを扱うが、同一故障境界・CI実行の完全一致を未確認のためBとはしない。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:619 A — a non-Admin authorization result and a cross-Project result are denied without a write: MEMBER認可結果と別Projectの2経路でDENIEDかつtransactionなし、前者はauditなしも検証。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:634 A — multiple Project Admins permit demoting one Admin while retaining the other: 二人のAdminから一人をMEMBERに変更可能、audit、残存有効Admin数1、Serializable指定を検証。実並行性はfakeでは検証しない。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:657 A — Project creator role lock becomes a no-side-effect safety rejection: 作成者本人によるVIEWER変更と他AdminによるMEMBER変更の両方でPROJECT_CREATOR_ROLE_LOCKED、409、Role保持・更新/auditなしを検証。前者は応答bodyも検証。requirements/02-project-access.md:77 が両主体の保護を要求。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:713 A — the last Project Admin demotion is REJECT_NO_SIDE_EFFECT: 最後のAdmin降格でNO_ACTIVE_PROJECT_ADMIN、membership全体不変、更新とauditなしを検証。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:735 A — a Membership Version conflict is rejected without an audit: expectedVersion=4と現version=0の不一致にVERSION_CONFLICT、auditなし、version不変を検証。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:753 A — a Membership Audit failure rolls back the Role update: audit port例外時のエラーとfake transactionによるmembership復元・auditなしを検証。実PostgreSQLのrollback保証は別途必要。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:771 A — a serializable transaction conflict is a no-side-effect version rejection: transaction開始時にP2034を注入しVERSION_CONFLICT、membership不変、auditなしを確認。実競合は再現しない。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:793 A — fixed Project permissions reject the former Permission mutation: changePermission直接呼出がFIXED_PERMISSIONS、permission不変、transaction・認可・両auditなしを返す。requirements/02-project-access.md:69,81 はpermission固定を規定し、src/app/api/projects/[projectId]/roles/route-implementation.ts:61-76 は依然changePermission依存を保持するため、旧名だけを根拠にFとはしない。
- 報告（未検証）: tests/unit/role-permission-mutation.test.ts:903 U — Project creation seeds all standard Roles and Permissions in its transaction: fake project.createに渡されたrole数、operation数、各値がDEFAULT_PROJECT_PERMISSION_MATRIXとversion 0に一致することを検証。配列の重複・欠落の組合せ、独立した期待matrix、実DB保存・原子性は保証しない。重要な初期設定の検出価値はあるが、独自性と十分性は未確認。
- 報告（未検証）: 動的登録はなし。:550 の5入力および :903 のPROJECT_ROLES×PROJECT_OPERATIONSの反復は登録済みケース内のassertionであり別ケースではない。:619と:657の複数シナリオも各1ケース。分類は実行状態との重複を許すが、今回Dと判定する根拠はない。

## Follow-up

- Uの2件は期待する保証と代替テストの実行境界を追加照合してから統合・削除を判断する。
- 実際のHEADとCI実行結果は本監査では独立検証していない。
