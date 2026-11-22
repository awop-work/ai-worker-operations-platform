# test-audit-control-plane-batch-040 実行Summary

- Task: test-audit-control-plane-batch-040
- Worker: slot-1
- Attempt: fa2ece47-1f15-4d50-8258-7f10d4011c13
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-19T19:30:08.830Z

## 実行結果

静的調査で7ファイル、16宣言・実行時16ケースを確認。一次分類は A=5、D=10、U=1、B/C/E/F=0。Dは現行CI構成で本体が実行されないことを示し、個々の検出価値がないという意味ではない。Aの厳密な唯一性・代替網羅および指定baselineの実HEAD一致は検証できていないためpartial。テスト実行・変更・外部接続は行っていない。

## 変更Path

- なし

## 検証

- 静的調査のみ（対象7ファイル、package.json、CI workflow/actions、test runner、関連Ticket）: テスト実行なし。16宣言と16登録ケースを確認。CIの実行可否は設定からの静的判定であり、実際のCI結果は未取得。

## Findings

- 報告（未検証）: CI: .github/workflows/ci.yml:33-39 は通常checkでDBを無効化。package.json:44-45,52 と scripts/quality/run-compiled-tests.ts:44-60,98-123、scripts/quality/database-gate-test-paths.ts:4-9,109-123 の選別を確認。C5は .github/actions/run-product-database-gates/action.yml:97-102 に登録され workflow_dispatch のproduct gateで実行、C14は .github/workflows/ci.yml:68-85 のPR critical gateで実行。C1/C10/C12-D2/C13-D1/C15は通常checkでopt-inが無くskipされ、foundation/workflow/product gateおよびCIの指定対象に登録なし。よって10ケースをCI実行状態Dとする。ローカルで正しいopt-inと専用DBを与えれば実行可能。run-database-gate/action.yml:31-43 は明示的opt-in、setup-database-integration/action.yml:90-145 は専用DB検証・migration。
- 報告（未検証）: tests/integration/awop-09-19-c5-automation-settings-api.test.ts:356 A — 1ケース。STANDARD/DEMO初期値、Admin更新と永続version、Member/Viewer拒否、CSRF、stale 409、監査失敗時の設定/バージョンrollback、越境拒否、監査2行をDB付きAPI経路で検出。明示的workflow_dispatch product gateで実行される設計。Aは重要境界に基づく暫定評価で、全代替を走査して唯一性を確定したものではない。
- 報告（未検証）: tests/integration/awop-09-21-c1-fixed-role-auth.test.ts:29 D（価値重複: 認可・永続化）— Role付与/廃止Role拒否/Project越境、降格時の割当削除、再昇格を確認。実際には追加Role剥奪後もMemberのREQUEST_CREATE/TASK_PLAN_REVIEWは200であり、追加Role剥奪自体によるアクセス拒否は検出しない。DB gate未登録。
- 報告（未検証）: tests/integration/awop-09-21-c1-fixed-role-auth.test.ts:235 D（価値重複: 固定権限）— DB上の旧custom permission値を変えてもMemberの許可とViewerの拒否が固定Matrixに従うことをBrowser GETで確認。DB gate未登録。
- 報告（未検証）: tests/integration/awop-09-21-c1-fixed-role-auth.test.ts:315 D（価値重複: Runner認可/Project分離）— persisted bindingを用いたRunner認可、Viewer付与拒否、grant/revoke後のMember許可および越境拒否。grant前後とrevoke後はすべてALLOWEDであり、Role取消が権限を失わせることの検出ではない。DB gate未登録。
- 報告（未検証）: tests/integration/awop-09-21-c10/control-provider-policy.test.ts:426 D（価値重複: DB監査・冪等・分離）— Provider/Adapter監査の保存・読戻し、同一入力再送で1行、異なるProviderの衝突拒否、Project越境拒否と読取分離。DB gate未登録。
- 報告（未検証）: tests/integration/awop-09-21-c10/control-provider-policy.test.ts:528 D（価値重複: production transport・冪等）— Task claimから旧permission envelopeが欠落し、Result ingressが監査保存、再送1行、異なる結果を拒否しResultと監査各1行を維持。DB gate未登録。
- 報告（未検証）: tests/integration/awop-09-21-c12-d2/cli-availability.test.ts:340 D（価値重複: 認証・失効・復旧）— 本人Runner状態投影、再送、別Runner拒否、credential期限切れUNKNOWN、旧session拒否、新session報告、切断後UNKNOWN。DB gate未登録。
- 報告（未検証）: tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts:479 D（価値重複: 保存・冪等）— intent unknownの作成、同一結果再送、operation/requestからの読取、異なるresult IDの衝突拒否と行数維持。DB gate未登録。
- 報告（未検証）: tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts:525 D（価値重複: 永続結果）— SPECIFICATION_CHANGEとINDEPENDENT_CONFLICTそれぞれを保存し、REPLAN_EXISTING_CONTRACT/DISABLE_NEW_TASKを読戻す。単一test内の2反復であり2ケース登録ではない。行数3は先行ケースの共有fixtureと実行順に依存。DB gate未登録。
- 報告（未検証）: tests/integration/awop-09-21-c13-d1/specification-intent-review.test.ts:563 D（価値重複: 認可・stale・無部分保存）— actor不正、越境、古いrequestVersionを拒否し既存3行を保持。行数3は先行ケースの状態に依存。DB gate未登録。
- 報告（未検証）: tests/integration/awop-09-21-c14/conversation-delivery.test.ts:520 U — 専用loopback awop_test URLをopt-in時にassertする安全ガード。PR database gateで実行されるが、setup-database-integration/action.yml:90-134 にも同条件の検証があり、同一テスト境界での代替とは限らないためBと断定しない。
- 報告（未検証）: tests/integration/awop-09-21-c14/conversation-delivery.test.ts:532 A — Web/CLI送受信、再起動後claimと再送、越境・owner fence、offline待機、stale session拒否と再claim・再配送、generation拒否、承認/初期Task作成の一回性を実DBで検証。historyのfind回数1も同一ケース内の追加assertion。認証/target等にfixture注入あり、完全E2Eとは主張しない。
- 報告（未検証）: tests/integration/awop-09-21-c14/conversation-delivery.test.ts:999 A — Result handler失敗後FAILED、別composition再生成で同一Result受入/APPLIED、Command/Result各1行かつ承認/Task Plan/Group/Taskなしを確認し回復と副作用境界を検出。
- 報告（未検証）: tests/integration/awop-09-21-c14/conversation-delivery.test.ts:1098 A — Web POSTの冪等、DB対象選択、claim/Result、stale session/別owner/衝突拒否、履歴、回答、再起動後重複、PAUSED/OFFLINE/closed session待機、退会後アクセス拒否を確認。認証と認可はfixture注入で完全な認証E2Eではない。
- 報告（未検証）: tests/integration/awop-09-21-c14/conversation-delivery.test.ts:1301 A — SAFE_STOPPED結果の受理・再起動後重複・履歴への一度だけの表示、pending解除、別requesterへの非開示。
- 報告（未検証）: tests/integration/awop-09-21-c15/additional-role-read.test.ts:26 D（価値重複: Admin専用GET・越境・Role更新）— 管理者の追加Role取得、revoke後空、Member/Viewer・越境拒否、LEFT時空を確認。LEFTへ変更する前にRoleを既に解除しているため、割当が残る非Active参加者の除外をこのassertionだけでは検出できない。DB gate未登録。
- 報告（未検証）: 登録時ループ・データ駆動登録は0。宣言数・ランタイム登録数とも16。test内部の反復は別ケースではない: C5 member/viewer、C1 member/viewer fixture、C13 decisions SPECIFICATION_CHANGE/INDEPENDENT_CONFLICT、C14 R55重複POST 2回およびRunner status PAUSED/OFFLINE、C15 member/viewer。複数assertionを上記各ケース内に記載。
- 報告（未検証）: 要件の根拠: spec側 implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-21-C10-control-provider-policy.md:25-45 は監査/配送/冪等、AWOP-09-21-C12-D2-control-cli-availability.md:23-43 は現在Session・他人/古い状態遮断、AWOP-09-21-C13-D1-control-spec-intent-ingress.md:27-46 はstale/越境/保存、AWOP-09-21-C14-control-runner-conversation-delivery.md:34-57 は再送・fence・rollback、AWOP-09-21-C15-control-additional-role-read.md:27-45 は管理者取得と非Active除外を要求。個々のAについて全suite中の唯一性は未確定。
- 報告（未検証）: baselineは依頼で指定された926772ffe2e8b13644de942190671860012db6c7。提示された開始時git情報の短縮HEAD 926772fと整合するが、現在の完全HEAD・後続変更は読み取り可能なgit実行ツールがなく独立検証できない。

## Follow-up

- Aの唯一性、B/Eへの移行候補は、同じ入力境界・結果・故障を検出する具体的な代替ケースを比較してから確定する。
- Dの10ケースについて、CIで実行する必要性を正式Ticketと現行仕様に照らして判断する。過去Ticketの履歴だけで現行契約の変更を推定しない。
- C15のLEFT除外とC1のrevoke時権限に関するassertionの不足は、現行の正式要件・互換条件を確認してから対処を検討する。
