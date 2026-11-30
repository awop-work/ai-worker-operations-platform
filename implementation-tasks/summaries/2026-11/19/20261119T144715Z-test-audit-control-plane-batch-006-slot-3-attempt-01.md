# test-audit-control-plane-batch-006 実行Summary

- Task: test-audit-control-plane-batch-006
- Worker: slot-3
- Attempt: 893b0769-cc06-4e2b-a1ce-317756d90c49
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T14:47:15.448Z

## 実行結果

静的監査: 宣言10件・登録されるケース10件。主分類はA=10、B=0、C=0、D=0、E=0、F=0、U=0。動的登録・パラメータ展開はない。実行状態は価値分類と重なり、issue-and-revocationの4件には現行CIでDB本体が実行されないD相当の問題がある。テストは実行していない。

## 変更Path

- なし

## 検証

- 静的読取のみ: 対象3ファイル、fixture、CI workflow/actions、compiled test discovery、関連requirementsと正式Ticket: 10宣言10ケースを確認。テスト・CI実行なし。

## Findings

- 報告（未検証）: 分類根拠: requirements/02-project-access.md:48-61、implementation-tasks/02-project-access/tickets/AWOP-02-05-D3-invite-api-db-integration.md:34-41、D2-invite-acceptance-transaction.md:23-28、D0-invite-persistence-contract.md:27-32。Aは記載された実境界での重要な検出価値を示し、リポジトリ全体に類似テストがないことの証明ではない。B/Eに必要な同一入力・観測結果・故障を網羅する代替は確認できなかった。
- 報告（未検証）: tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:23 「Accept consumes the Code, creates one Membership, and returns a minimal result」 A: HTTP受諾200と応答、DBのACCEPTED・ACTIVE MEMBER一件・Code消費、再実行404とAudit種別を検査。注意: 73-75行の秘密非開示確認は実応答ではなく固定オブジェクトのシリアライズを検査するため独立した漏洩検査としては無効。ただし46行の実応答完全一致は余分な応答フィールドを検出する。tests/integration/awop-invite-production-composition.test.ts:127-169は近い代替だがCodeのDB状態、正確な再実行404等が一致しないためBにしない。
- 報告（未検証）: tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:89 「Accept denies when the issuing Admin is no longer an Admin before verification」 A: 発行者をMEMBERに降格後、404、InviteとCodeがPENDING、Membershipなし、受諾Auditなしを検査。権限失効と副作用防止のDB境界。
- 報告（未検証）: tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:144 「Invite acceptance Audit failure rolls back Invite, Code, and Membership」 A: Audit失敗を注入し503と安全な実エラー応答、Invite・CodeのPENDING維持、Membership未作成を確認。実DBの原子性と失敗時非開示。
- 報告（未検証）: tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:194 「concurrent Accept requests create exactly one Membership」 A: 並行2要求の勝者1件・敗者404または409、Membership1件、Invite ACCEPTED、Code CONSUMEDを確認。DB競合に対する一回性。
- 報告（未検証）: tests/integration/awop-02-05-invite-lifecycle/acceptance-and-concurrency.test.ts:254 「expiry equality and cross-Project selectors fail closed」 A: 実DBの期限と同時刻でToken Read 404、他Projectへの発行403とProject情報非開示、未知Token 404を一ケースで検査。複数境界をまとめている点に注意。
- 報告（未検証）: tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:20 「the dedicated migration keeps Invite token material opaque」 A、CI実行状態D相当: 適用済みmigration履歴および実DBのinvites列にtokenなし・token_hashとexpires_atありを検査。平文保存禁止の実スキーマ境界を支えるが、全データ経路で平文が保存されないこと自体までは証明しない。migration名の固定は付随する内部詳細。
- 報告（未検証）: tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:58 「Admin issue accepts an unregistered recipient and Token Read stays minimal」 A、CI実行状態D相当: 未登録先への発行、応答・mailの非開示、mail tokenに対応するDB hash、Token Readの厳密な公開フィールドと非開示を検査。
- 報告（未検証）: tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:112 「reissue revokes the old Token and item DELETE revokes only the current Invite」 A、CI実行状態D相当: 大文字小文字の異なる同一宛先を再発行し旧行REVOKED・新行PENDING、旧Token 404、itemの公開内容、DELETE後の新Token 404とAudit種別を検査。
- 報告（未検証）: tests/integration/awop-02-05-invite-lifecycle/issue-and-revocation.test.ts:192 「Decline transitions a matching Invite once and does not expose Project data」 A、CI実行状態D相当: 拒否の最小応答、DB DECLINED、再要求404、拒否Auditが1件を検査。
- 報告（未検証）: tests/integration/awop-02-05-invite-lifecycle/runtime-and-token-read.test.ts:17 「process-owned runtime forwards Invite bridge to exported Token Read」 A: process-owned runtimeからexported handlerへ注入したToken Read bridgeが届き、hash入力、最小応答、呼出しを確認。DBはモックだがproduction wiringと公開handlerの境界を検出する。
- 報告（未検証）: CI静的経路: .github/workflows/ci.yml:33-39 のregularはRUN_DATABASE_INTEGRATION=0でnpm run check、package.json:45,52とscripts/quality/run-compiled-tests.ts:44-60,98-122でcompiled testを発見。fixtures.ts:73-75,92-113によりDBテスト9件はregularではskip、runtime 1件はskip指定なし。PR時のcritical gateはci.yml:41-95でacceptanceファイルを指定し、.github/actions/run-database-gate/action.yml:31-35でopt-in、setup-database-integration/action.yml:7-10,69-73で専用ローカルDBを設定する。issue-and-revocationは.github内のどのDB gateにも登録が見当たらず、workflow_dispatch側も各gateの指定ファイルだけを実行するため、現行CIでは4本のDB本体が実行されない。外部のCI設定やローカル明示実行まで不可能とは主張しない。
- 報告（未検証）: ユーザーの基準DはCI未実行と無意味なassertionを含むため、主分類を価値Aに維持しながらissue-and-revocationの4ケースにD相当を併記した。acceptance先頭ケースの一部assertionも無効だが、残りの実応答・DB検査は有効であるためケース全体をDとはしない。
- 報告（未検証）: 基準baseline 926772ffe2e8b13644de942190671860012db6c7は提供された開始時git statusと整合する短縮IDだが、独立したHEAD検証は実施していない。後続変更を示す証拠は今回の読取範囲では見つかっていない。

## Follow-up

- CI未実行の4ケースについて、既存の適切なDB gateへの登録を検討する。判断・変更は本監査の範囲外。
