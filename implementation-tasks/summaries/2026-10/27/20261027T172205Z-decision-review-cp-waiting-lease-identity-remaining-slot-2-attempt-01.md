# decision-review-cp-waiting-lease-identity-remaining 実行Summary

- Task: decision-review-cp-waiting-lease-identity-remaining
- Worker: slot-2
- Attempt: 53ef09b8-6c86-49f2-b859-6f0b6e9e6440
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-10-27T17:22:05.572Z

## 実行結果

静的比較では、保存済み Command／Result と bridge の identity 判定は分離され、比較順序と既存の副作用は維持されています。ただし、proof 自体では Project と Task／Execution が同じ判定に残っているため、前回指摘の解消は完全とは確認できません。指定された revision の同一性も検証できていません。

## 変更Path

- なし

## 検証

- 指定された旧・現行 source の diff、指定 unit test の比較と静的読取: 実施。source の差分は identity 判定の分割のみ。旧・現行 unit test は同一。
- 指定 integration test の静的読取: 実施。安全停止前後の Lease、Claim、Reservation および stale Lease の検証ケースを確認。
- Git revision 確認: 比較用ディレクトリは Git リポジトリとして利用できず、指定 SHA とファイル内容の対応を独立に確認できなかった。
- テスト、ビルド、DB: 依頼の制約により未実行。静的読取は実 DB の原子性やテスト成功を証明しない。

## Findings

- 報告（未検証）: 未解消の保守性指摘: src/control-server/task-assignment/queue/waiting-lease-release.ts:262 の proofSubjectMatches は proof.projectId、taskId、executionId を一つの判断にまとめたまま。保存済み Command は同ファイル:313–319 で Project、Command／Operation、Task／Execution に分かれ、bridge も:571–577 で Project、Command／Operation、Execution に分かれている。proof 側も Project と Task／Execution を別の guard にすると、各 identity 軸の変更理由を追える。比較順序と stale 優先を維持する必要がある。
- 報告（未検証）: 観察: 差分の各分割は元の左から右への短絡評価を保つ。commandKind の反復 getter、bridge の早期 safeSummary 読取と後の再読取も変更されていない。両 record の null は STOP_ACK_REQUIRED、Command の不一致は stale、Result の不一致は STOP_ACK_REQUIRED、bridge の identity 不一致は null のまま。
- 報告（未検証）: 観察: lock、query、Lease の status／version を含む CAS は差分外。Claim、Execution、Reservation は読み取りで、Lease のみ更新する。unit test の persisted proof getter 順序と bridge の早期 safeSummary 読取は tests/unit/awop-06-06-waiting-lease-release.test.ts:571、:710 に直接記載されている。成功・拒否・保持のケースも同ファイル:487、:535、:689 にある。
- 報告（未検証）: 提案: proof の Project guard と Task／Execution guard を分ける場合は、既存の短絡評価、stale 優先、getter 順序を維持し、対象 unit test と必要な専用 DB integration gate で確認する。今回の差分から新たな実行時欠陥は確認していない。

## Follow-up

- 対象 acceptance は別途判断する。指定 revision の対応を確認できる Git snapshot または同等の証拠を用意し、実行制約が解除された担当が必要なテストと専用 DB gate を検証する。
