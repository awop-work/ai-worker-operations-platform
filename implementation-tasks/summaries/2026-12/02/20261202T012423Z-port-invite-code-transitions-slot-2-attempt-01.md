# port-invite-code-transitions 実行Summary

- Task: port-invite-code-transitions
- Worker: slot-2
- Attempt: ef5fddf7-8656-4282-bfde-9fce55c90f2b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-12-02T01:24:23.117Z

## 実行結果

26d9455の確認コードRepositoryの9関数と81a55d6の通常発行・受諾経路をソース照合した。通常の有効な保存状態では、発行、再発行時の取消し、5回目までの試行、期限切れの主要な状態変化は対応する。一方、Rustには旧Repositoryと同じ独立した9関数のAPIは確認できず、異常な保存状態や全入力・競合時の等価性は未確認。

## 変更Path

- なし

## 検証

- git show / git grep 26d9455, 81a55d6: 指定版のソースを読み取り専用で照合。Gitは一時キャッシュを作成できない警告を出したが、参照したソースは取得できた。テスト、DB、実行プロセスは起動していない。
- 既存 parity 記録の参照: additional-http-cases.tsvには確認コード発行の通常HTTP条件で両版200と保存状態一致の記録がある。legacy-suite-rechecks.tsvでは旧確認コード結合試験の再実行は成功1・失敗1であり、全成功の根拠にはできない。

## Findings

- 報告（未検証）: 呼出経路: 旧版の発行は src/app/api/invites/[token]/confirmation-code/route-implementation.ts:278 → src/auth/invite-production-composition.ts:116,159 → src/control-server/confirmation-code/confirmation-code-lifecycle.ts:469。受諾は src/control-server/invite/invite-acceptance.ts:287 → confirmation-code-verification-port.ts:575 → lifecycle.verify。Rustは crates/awop-control-plane/src/http.rs:173 → browser_invites.rs:39,45,46 → invite_issue.rs:133 または invite_accept.rs:323,271,108。
- 報告（未検証）: 9関数の照合表（旧行は src/control-server/persistence/confirmation-code-repository.ts、Rust行は crates/awop-control-plane/src/ 配下）:
  | 旧関数・行 | 通常経路と入出力・状態 | Rustの対応 |
  |---|---|---|
  | issue :390 | 発行・再発行で呼ぶ。スコープ、招待、本人、世代、digest等からPENDING・試行0のレコードを返す。期限は発行時刻+10分 | invite_issue.rs:192,204。INSERTは同じ初期状態と10分期限。戻り値はレコードではなく配送用データ :216 |
  | read :452 | projectとコードIDでレコードまたはnull。通常発行・受諾での呼出しは特定できず | ID指定の独立読取関数は、調査した製品Rustソースで未確認 |
  | findByGeneration :467 | project・招待・世代でレコードまたはnull。通常経路での呼出しは特定できず | 世代指定の独立読取関数は未確認 |
  | findLatest :486 | 発行・再発行・受諾で呼ぶ。project・招待の最新レコードまたはnull | invite_issue.rs:249、invite_accept.rs:115。世代降順で最新行をロックして取得するが、用途別の列を返し独立APIではない |
  | findByDigest :511 | project・招待・本人・世代・digest・環境等でレコードまたはnull。通常経路での呼出しは特定できず | digest指定の独立検索は未確認。受諾では最新行を読んでdigestを比較する invite_accept.rs:141,152 |
  | consume :545 | 受諾のdigest一致時に呼ぶ。条件一致ならCONSUMED、試行数・versionを各+1、consumedAtを設定しレコードを返す。それ以外はnull | invite_accept.rs:153–177。照合成功時に同じ状態変化を行うが、was_consumedはboolを返す |
  | recordFailedAttempt :551 | 受諾のdigest不一致時に呼ぶ。試行数・versionを+1し、5回目未満はPENDING、5回目はEXHAUSTED。更新レコードまたはnull | invite_accept.rs:153–177。通常状態では同じ変化。独立関数はなく受諾処理に統合 |
  | revoke :557 | 再発行時にproject・コードID・expectedVersionを渡す。PENDING→REVOKED、version+1、更新レコードまたはnull | invite_issue.rs:241,270。再発行時のみ最新PENDINGをロックしてREVOKED、version+1。単独操作は未確認 |
  | expire :563 | 受諾時に期限切れなら呼ぶ。PENDINGかつexpiresAt <= now、expectedVersion一致でEXPIRED、version+1。更新レコードまたはnull | invite_accept.rs:132–139。受諾時にnow >= expiresAtでEXPIRED、version+1。単独操作は未確認 |
- 報告（未検証）: 境界の根拠: 旧 confirmation-code-contract.ts:11,14,388 は10分、上限5回、PENDINGかつattemptCount < 5かつnow < expiresAtを要求する。5回目の正しい入力はCONSUMED、5回目の不一致はEXHAUSTEDとなり、期限ちょうどは使用不可でEXPIREDとなる。Rust invite_accept.rs:131–166も通常のPENDING・試行数0〜4では同じ分岐となる。
- 報告（未検証）: 差異・未解決: 旧更新はexpectedVersion、試行数、digest、本人、世代、環境、期限等を条件に含み、競合時nullを返す（confirmation-code-repository.ts:313–337,380）。Rustは最新行をFOR UPDATEでロックしてから更新し、SQLの更新条件はprojectとIDである（invite_accept.rs:115–119,165–168）。同じ競合結果を保証するかは実行未検証。またRustの受諾分岐にはattemptCount < 5の明示チェックがなく、不一致のEXHAUSTED判定は増分後 == 5である。PENDINGかつ試行数5以上の保存状態の到達可能性やDB制約は今回未確認のため、通常経路の不具合とは判定しない。
- 報告（未検証）: 既存の比較記録 docs/migrations/rust/2026-11-30-parity/invite-lifecycle.md:3,12,33 は通常入力の一部とBOM付き本文の差を記録し、旧確認コード結合試験の失敗を明記する。これらは9関数の全境界・競合の実行検証を意味しない。

## Follow-up

- 完了判定には、許可された専用テスト環境で期限直前・ちょうど・直後、4回失敗後の正誤入力、同時受諾・再発行、および保存不変条件を両版で確認する必要がある。
