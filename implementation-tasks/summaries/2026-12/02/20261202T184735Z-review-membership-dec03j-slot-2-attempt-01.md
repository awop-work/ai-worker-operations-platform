# review-membership-dec03j 実行Summary

- Task: review-membership-dec03j
- Worker: slot-2
- Attempt: 37fdcf31-eeb9-42b6-9016-7f7a55d5effe
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T18:47:35.510Z

## 実行結果

固定版の製品呼出経路を両ファイルとも特定した。メンバー一覧は既存の直接比較で対象条件の一致を確認できた。担当者読取りは旧・Rustの実装と試験アサーションを対応付けたが、旧DB試験が既存結果では全件skipであり、同一条件の直接比較も確認できなかったため、全体の一致は未確定。

## 変更Path

- なし

## 検証

- git rev-parse --verify 26d9455; git rev-parse --verify 81a55d6: 両固定コミットの存在を確認。実装と試験はgit show/git grepで固定版を読み取った。新たな試験や環境作成は行っていない。

## Findings

- 報告（未検証）: 観測：メンバー一覧の旧製品経路は 26d9455 の src/auth/server-bootstrap.ts:1049,1071-1076 が製品Prismaに createMembershipReadRepository を接続し、src/app/api/projects/[projectId]/members/route-implementation.ts:501-525 の管理者認可後に projectContext を渡して list を呼ぶ。同:569 は解除前スナップショットにも同一覧を使う。src/control-server/persistence/membership-repository.ts:594-625 は projectId で限定し、createdAt・userIdの昇順で全状態を取得する。
- 報告（未検証）: 観測：Rust 81a55d6 の crates/awop-control-plane/src/browser_members.rs:90-124,140-152 は認証、MembershipManageおよびPROJECT_ADMIN確認後、同じprojectIdと順序で所属・ユーザー・作成者を読み、membersまたはACTIVEのみの解除前スナップショットを返す。対応箇所は docs/migrations/rust/2026-11-30-parity/source-branch-observations.tsv:340 にも記録されている。
- 報告（未検証）: 直接証拠：project-read-access.md:33-42 は同じ試験DBの公開API比較で所属一覧29条件と解除前確認29条件を含み、HTTP、JSON全文、キャッシュ指定の一致を報告する。project-membership-parity.tsv:2,8,14 では管理者対象のACTIVE・LEFT・REVOKEDそれぞれで両版200、members 2件と記録されている。project-role-input-boundaries.tsv:30-43,86-99 はクエリ形式に対し管理者200、MEMBER 403の比較を示す。旧 tests/project-members/awop-09-19-c16-membership-read.test.ts:140-186 は projectId限定、並び順、表示名null時のGitHub名、作成者判定を直接assertし、legacy-suite-results.tsv:204 は5成功・skipなしと記録する。
- 報告（未検証）: 観測：担当者読取りの旧製品経路は 26d9455 の src/auth/server-bootstrap.ts:1788-1798 で製品Prismaに createTaskAssigneeOperation を接続し、src/app/api/projects/[projectId]/tasks/[taskId]/assignment/route-implementation.ts:39-55,68-80 が認証・project認可後、projectContext、taskId、sessionを read に渡す。src/control-server/persistence/task-assignee-repository.ts:103-139,253-256 は有効セッション・現行generation・在籍を再検査し、対象タスクとACTIVEかつleftAt nullのPROJECT_ADMIN/MEMBER候補をuserId順で読み、現在担当者、候補、編集・受領可否を返す。
- 報告（未検証）: 観測：Rust 81a55d6 の crates/awop-control-plane/src/browser_assignment.rs:17-18,185-211,218-270 は同じGETを受け、認証・ProjectView認可の後、Repeatable Read内で対象タスク、同条件・同順序の候補と担当者を読み、同じ主要表示項目を構成する。表示名は同:175-180 で空白除去後にアカウント名へフォールバックする。source-branch-observations.tsv:227 は旧ファクトリとRustモジュールの位置を対応付けるが、挙動一致の証拠とはしていない。
- 報告（未検証）: 担当者の試験アサーション：旧 tests/task-assignment/manual-assignment.test.ts:38-46 は初期version 7、canEdit true、候補が本人1件、同:111-114,157-164 は未開始受領の解除予定trueと進行済み編集不可をassertする。Rust crates/awop-control-plane/tests/browser_auth_http.rs:508-558,651-671 はREADYで担当者null・本人候補1件・編集と本人受領可、受領済みで解除予定true、開始済みで編集不可、VIEWERで候補空・FORBIDDENをassertする。ただし旧 legacy-suite-results.tsv:205 は成功0・失敗0・skip 10であり、これらを旧試験の実行成功と扱えない。
- 報告（未検証）: 未確認：担当者GETについて、旧とRustを同じ初期データで直接比較した結果は今回確認できていない。特に候補の複数件・並び順、空白表示名、失効・世代不一致、各受領状態の応答全文は、実装の対応や個別アサーションだけでは一致を確定できない。assignment-web-handover.tsv:4,10 などはPOSTと保存状態の比較であり、GETの直接証拠ではない。メンバー一覧も上記台帳に含まれない入力やDB異常時の全挙動までは確定しない。

## Follow-up

- 担当者GETの未確認条件について、既存の同一DB・同一入力による直接比較結果があれば提示する。なければ、別途許可された環境で両固定版の応答全文と対象DB状態を比較する。
