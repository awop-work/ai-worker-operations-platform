# remaining-replay-identity-decisions-review-20261101 実行Summary

- Task: remaining-replay-identity-decisions-review-20261101
- Worker: slot-1
- Attempt: 14e52870-0f8f-4b34-8dad-72b02c85f6ce
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T00:33:27.962Z

## 実行結果

読み取り専用レビューを完了した。INVALIDATED と入力不一致は独立した判断として分離する価値がある。照合条件にも異なる変更理由を持つ項目の混在が残るが、現在の実行結果に関する正しさの欠陥は確認していない。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts: 指定された SHA-256 8712d14ab416f99e19624a46f0d386201013eeb0d13fd93c0cef0edf8bcd602f と一致。
- 対象ソース、指定テスト、requirements/06-task-assignment.md、decision-state-maintainability の静的確認: 実施済み。契約に従いテスト、DB、ネットワークは実行していない。

## Findings

- 報告（未検証）: 【保守性】src/control-server/task-assignment/claim-reservation/claim-reservation-replay.ts:366 は INVALIDATED という保存済み状態と、入力が元の操作に一致するかという独立した判断を同じ guard に置く。requirements/06-task-assignment.md:37 は解除済み受領を古い再送で復活させないことを要求する。最小案は assertReplayRowComplete の後に INVALIDATED の guard、続いて !replayMatchesInput の guard を置き、双方とも既存の replay conflict を返すこと。現在は INVALIDATED なら照合関数を呼ばないため、その短絡と、完全性エラーが conflict より先になる優先順位を維持する。
- 報告（未検証）: 【保守性】同ファイル:303-311 の commandIdentityMatches は project・operation・command の識別に task・execution・session・restore generation を混在させる。:323-355 の各レコード照合も、それぞれの ID と task／claim の関連、runner／session／generation の binding、実行契約・attempt または reservation の内容を一つの名前の下に含める。呼出元 transaction.ts:425-429、475-484 はいずれも既存 receipt を再利用できるか一度だけ判定するため、各レコードが入力に一致すること自体は一貫した業務不変条件である。一方、レコード名だけでは異なる identity・binding・内容の変更理由が隠れる。ユーザーの分離指示に照らし、同じ順序のまま意味の異なる小さな連続 guard または局所的な名前付き条件に分けるのが候補。単なる比較数を理由に全フィールドを個別 helper 化する必要はない。
- 報告（未検証）: 【各比較の評価】:312-317 は command kind・schema version・digest・safe parameters が同一 command 内容を表すまとまりだが、kind／schema と digest／実 payload は変更理由が異なるため、必要なら元の順で境界を示す。:318-322 の expected task／queue version は receipt 時点の version 組としてまとまる一方、sequence は command 順序であり version 組から独立して示す価値がある。:323-332 の execution は execution／task／claim の関連、contract version、runner／session／generation、attempt を区別する。:333-339 の claim は claim／task、assignee、runner／generation を区別する。:340-346 の lease は lease／task／claim と runner／session／generation を区別する。:348-355 の reservation は reservation／task／claim、repository、kind／range／base commit を区別する。これらはすべて最終的には同じ replay 一致判定に属するため、各フィールドを独立した異なるエラーに変える根拠はない。
- 報告（未検証）: 【順序のリスク】現状 :357-358 は command identity → payload → versions → execution → claim → lease → reservation の順で短絡し、各式も左から右へ評価する。特に sameJsonValue は transaction-input.ts:389-400 で JSON を再帰評価し、getter や例外が生じ得る。条件の事前計算、順序変更、JSON 比較の移動、property の重複読み取りは結果や例外優先順位を変え得る。分離後も元の比較順・評価回数・短絡位置を保つ必要がある。
- 報告（未検証）: 【既存カバレッジ】tests/unit/awop-06-03-claim-reservation-faults.test.ts:423-489 は成功 replay、payload digest 不一致、expected task version 不一致を確認し、:274-420 は eligibility と retry に対する replay の順序を扱う。同 fixture :149-197 は command_status を設定せず、指定 unit テストには INVALIDATED、個々の execution／claim／lease／reservation 不一致、複数条件同時失敗や getter／例外順序を直接保護するケースが見当たらない。変更時は INVALIDATED と不一致の短絡、完全性エラー優先、後段 getter が評価されないこと、および各意味グループの代表的不一致を対象に、必要最小限の characterization を検討する。
- 報告（未検証）: 【Integration の範囲】tests/integration/awop-06-02-claim-reservation-transaction.test.ts は receipt の commit、競合、rollback と予約制約を扱うが、指定ファイル内に replay identity や INVALIDATED の直接的な検証は見当たらない。DB 条件未充足時は :296-310 以降で skip される。今回これらの実行結果は確認していない。
- 報告（未検証）: 【限界】assertReplayRowComplete 自体の既受理指摘は再評価していない。指定範囲の証拠から、比較分離の必要性は主に保守性とユーザー指示への適合に関するものであり、既存照合が入力不一致を誤って受理する具体的な correctness defect は確認できない。

## Follow-up

- なし
