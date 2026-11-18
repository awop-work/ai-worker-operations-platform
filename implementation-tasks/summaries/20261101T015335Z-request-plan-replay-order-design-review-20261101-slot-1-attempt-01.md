# request-plan-replay-order-design-review-20261101 実行Summary

- Task: request-plan-replay-order-design-review-20261101
- Worker: slot-1
- Attempt: 4d326ba0-4776-4208-8b24-911be0bdb3e4
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T01:53:35.081Z

## 実行結果

読み取り専用で旧スナップショット、現行実装、指定候補を比較した。生成IDの優先を、認可済みと推定するためではなく対応付けのヒントとして扱い、最終 admission に検証を残す方針を提案する。ただし、全ての曖昧な graph について同値性と安全性は証明できていない。

## 変更Path

- なし

## 検証

- shasum -a 256 request-plan-impact-candidate.ts: 指定候補の SHA-256 は a0167c5e94cf4874aa59bfcc10d7babfff0d8eb50f6f452b4a95cf747a476141 と一致。
- 旧スナップショットと現行 source の読み取り・差分比較: 新しい graph 対応付け、候補の Impact 絞り込み、admission 内の認可・Impact 検証順、および transaction-bound 呼び出しを確認。テスト、DB、外部接続は依頼に従い実行していない。

## Findings

- 報告（未検証）: 観察: 旧スナップショットの request-plan-control.ts は、生成 Task ID を proposal の index から導出し、workflowSource のない replay では Task の属性を照合するが依存 graph を照合しなかった。現行の src/control-server/request/request-plan-control.ts:872、:1937 と src/control-server/persistence/task-plan-repository-storage.ts:825、:1016 は graph の一対一対応と依存辺の検証を追加している。旧照合は同じ保存 Task を複数の候補に再利用し得たため、単純に旧実装へ戻すと重複防止や変更された依存関係の拒否を弱める。旧実装が入れ替えられた Evidence 付き workflow replay を受理していたことまでは、この比較から証明できない。
- 報告（未検証）: 観察: 同属性・生成IDの Task A、B がそれぞれ異なる承認済み source Evidence を持つ場合、並べ替え後も生成 ID は位置に追随する（src/control-server/request/request-plan-control.ts:796）。現行 graph 解決は候補が複数でも同じ生成 ID を優先する（src/control-server/persistence/task-plan-repository-storage.ts:901）。その結果、Evidence が A と B の間で取り違えられ、src/control-server/persistence/task-plan-workflow-impact.ts:77 の保存済み contentDigest の照合で、実質的に同じ replay が conflict となり得る。
- 報告（未検証）: 観察: 指定候補 request-plan-impact-candidate.ts:886–925 は保存 Impact の一部属性と safeSummary.sourceEvidenceId を使う。:970 は複数候補を Impact 属性で事前に絞り、候補がなくなると admission 前に conflict を返し得る。一方、src/control-server/persistence/task-plan-workflow-admission.ts:129–159 の既存順序は Request、Membership、Generation、Policy、Planned Impact である。したがって変更済み Impact と失効 Membership が同時にある場合、候補案は Membership の failScope より先に graph conflict を返し得る。Runner result 入口では request-plan-control.ts:2666–2683 の外側 transaction 内でも Membership を先に検査するが、同関数の直接呼び出しや repository 入口まで同じ優先順位とは限らない。
- 報告（未検証）: 提案: graph の属性・明示ID・依存辺・一対一性の検証は保持し、生成IDの優先より前に、保存 Impact の source Evidence が候補を一意に識別する場合だけ対応付けのヒントとして使う。ヒントが不一致または曖昧なだけで早期 conflict とせず、既存の生成IDなどによる解決へフォールバックし、確定後は既存 admission を必ず実行する。Evidence ID は認可や replay 完全一致の証明には使わない。source Evidence が異なる上記の入れ替えでは対応付けを修正でき、変更済み Impact と失効 Membership の場合も、対応付け可能なら admission 内の Membership 判定を先に保てる。
- 報告（未検証）: 提案の制限: 保存済み sourceDigest は draft、現在の map・Evidence proof、contract、plan、revision、generation を含む（src/control-server/persistence/task-plan-workflow-impact.ts:77）。その digest の完全照合は現在の authoritative state と lock を使う既存 admission に残す。safeSummary や部分属性の一致だけで成功を返したり、不一致だけを理由に admission より前に拒否したりしない。digest の事前計算や全順列探索は、この修正の必要条件ではない。
- 報告（未検証）: 未解決: ヒントによる貪欲な選択が複雑な依存 graph の唯一の正しい対応を常に発見するとは証明できない。候補を一意に絞れない場合は既存の fail-closed を維持し、一般の graph 同型探索や新たな永続 identity は追加しない。この制約下で全ての順序変更 replay を受理することは保証できない。
- 報告（未検証）: 検証上の境界: persistPlan は Project lock の下で graph を解決し、その同じ transaction で admission を呼ぶ（src/control-server/persistence/task-plan-repository-storage.ts:943、:1016、:1104）。transaction-bound repository は外側 transaction を再利用する（src/control-server/persistence/task-plan-repository.ts:366）。提案では lock、認可、現行世代、Impact digest、Queue replay と rollback を維持する必要がある。source がない経路には admission が実行されないため、同経路で Impact ヒントを認可根拠にしてはならない。

## Follow-up

- 実装修正時に、同属性・異なる承認済み source Evidence の Task の並べ替え replay が既存 Task・Impact・Queue を再利用すること、変更済み Impact と失効 Membership の同時発生で既存の優先エラーが返ることを、該当入口と実DB transaction で確認する。
- 併せて、変更された依存辺、明示 Task ID、重複候補、変更済み・失効済み Evidence、曖昧な対応、失敗時の部分書き込みなしを確認する。以前の DB テストは指定された二つのケースを立証していない。
