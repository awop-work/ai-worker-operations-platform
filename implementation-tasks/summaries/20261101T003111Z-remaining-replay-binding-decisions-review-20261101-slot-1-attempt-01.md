# remaining-replay-binding-decisions-review-20261101 実行Summary

- Task: remaining-replay-binding-decisions-review-20261101
- Worker: slot-1
- Attempt: faa82d3d-5fdb-4b64-8352-d1f601623601
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T00:31:11.796Z

## 実行結果

Replay の必須フィールド検査と Task／Queue のバージョン検査には、依頼で対象とされた独立判定の分離漏れが残る。これは保守性上の指摘であり、確認した範囲で動作不具合は認められない。in-memory Binding 読取の条件は一体の検索規則として維持できる。

## 変更Path

- なし

## 検証

- shasum -a 256 対象2ファイル: 両ファイルの内容ハッシュは契約指定値と一致。
- 静的調査: 対象実装、呼び出し元、関連テスト、要件および指定スキルを確認。契約に従いテスト、DB、ネットワークは使用していない。

## Findings

- 報告（未検証）: 【保守性】src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:225–279 の null guard は Execution、Claim、Lease、Reservation ごとに分かれているが、各 guard 内では ID、Task、Runner、Generation など独立したフィールドの欠落を結合している。型の絞り込みと fail-closed な完全性検証は必要だが、独立フィールドを同じ OR 式にすることは必須ではない。依頼の明示条件と、末尾の一部だけを分離する修正が拒否された経緯を踏まえると、各必須フィールドを現在の並びのまま個別 guard にするのが最小の整合的修正となる。共通の persistence error と、最初に null が見つかった時点で後続を読まない挙動を維持する。
- 報告（未検証）: 【保守性】同ファイル:237–245 の expected/result Task・Queue version の null 検査と、:281–293 の数値・増分検査は独立する Task／Queue 軸を混在させる。null 検査は各フィールドに分け、値の検査は Task と Queue の規則を別 guard として表す。元の読取順は expected Task、expected Queue、result Task、result Queue なので、Task の全検査を先にまとめて順序を変えない。各フィールドの safe integer と非負性、または result と対応 expected の +1 関係は同じ値・同じ軸の妥当性規則としてまとめられる。Date の型確認と有効時刻確認 (:294–299) も同じ値の妥当性検査として維持できる。
- 報告（未検証）: 【維持すべき挙動】replayResult (:361–381) は完全性の確認後に INVALIDATED または入力不一致を replay conflict とするため、欠落・不正な永続値の persistence error を conflict より優先する。照合では全 identity、payload、version および予約範囲の完全一致を維持する。呼出元 claim-reservation-transaction.ts:423–484 にはロック前後および Eligibility 失敗後の replay 読取があり、同 transaction と receipt boundary、更新・snapshot 保存の原子性を変えない。要件 requirements/06-task-assignment.md:37–43 は古い再送による受領復活の防止と Claim／Lease／Reservation の原子性を要求する。
- 報告（未検証）: 【現状維持】src/control-server/persistence/cancel-revert-binding-repository.ts:1367–1384 は Project を必須とし、指定された optional identifier をすべて満たす単一 Binding を探す論理積である。各 `(未指定 || 一致)` は同じ検索規則の一部で、複数の独立した承認・状態決定ではない。preparedReadInput (:1037–1069) は selector の最低条件を検証し、DB 側 readRows (:484–513) も Project と指定フィルタを AND で結び、2件以上を invariant error とする。機械的な分割は不要。変更する場合も Project、bindingId、revertRequestId、operationId、sourceTaskId、sourceSnapshotId、repositoryId の短絡評価順、0件 null、2件目で invariant error を維持し、OR 検索や最初の一致での早期 return に変えない。DB 側は取得後に source の再検証を行う (:1221–1238)。
- 報告（未検証）: 【既存テストと不足】tests/unit/awop-06-03-claim-reservation-faults.test.ts:274–489 は replay、ロック後の再読取、retry、payload と expected Task version の不一致を扱う。tests/integration/awop-06-02-claim-reservation-transaction.test.ts:309–487 は receipt の commit、rollback、version conflict 等を扱う。確認したテストには各必須フィールドの欠落、Task／Queue 双方の不正増分、および欠落と INVALIDATED の同時発生による error 優先順位を直接保証する例が見当たらない。変更時には重要な欠落と両 version 軸、優先順位を代表例で確認する。
- 報告（未検証）: tests/unit/awop-07-12-r5-integrated-cancel-revert-binding.test.ts:555–614 は create retry、duplicate、post evidence と他 Project の読取を扱うが、指定 selector の組合せによる AND、部分的不一致、複数一致時の invariant を直接保証する例は確認できなかった。今回は Binding の変更を推奨していないため、テスト追加を必須とはしない。
- 報告（未検証）: 対象の限定レビューではファイル分割や不要コード削除を裏付ける具体的な必要性は確認できなかった。差分全体、公開契約の全利用者、正式 Ticket と ADR は指定範囲外のため、全体的な不要コードや要件適合性の保証には至らない。

## Follow-up

- なし
