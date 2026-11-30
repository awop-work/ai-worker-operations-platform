# request-plan-impact-matching-design-review-20261101 実行Summary

- Task: request-plan-impact-matching-design-review-20261101
- Worker: slot-1
- Attempt: 5ffbe452-75ae-4881-ae30-6643c95a1e4b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T00:52:18.713Z

## 実行結果

現行の本番再生では、属性と依存関係が同じ履歴 Task が複数あり、ID を省略して別の履歴 ID に対応付ける必要がある場合、Impact を検証する前に照合が失敗する。Planned Impact を使った限定的な照合は設計可能だが、同一属性・同一依存関係かつ異なる有効 Impact を持つ 2 Task の実入場例は既存 fixture で確認できず、本番で成立すると断定するには証拠が不足する。

## 変更Path

- なし

## 検証

- shasum -a 256 src/control-server/persistence/task-plan-repository-storage.ts src/control-server/request/request-plan-control.ts: それぞれ指定された 9cd93bba4c03、8d96b89a5d8a に一致。テスト、DB、ネットワークは実行していない。
- git diff -- src/control-server/request/request-plan-control.ts; git show HEAD:src/control-server/request/request-plan-control.ts: 変更前の service と現在の service を静的に比較した。

## Findings

- 報告（未検証）: 観察: [request-plan-control.ts](../../[local path omitted] は省略 Task ID を project、request、contract、配列 index から生成し、全 Task に承認済み Contract の scope を設定する。依存先は proposal 内で明示された Task ID に限られる。Runner 結果入口は restore generation と proposal を渡し、同 transaction 内の createWithReplay を使う（同ファイル :1909、:1958、:2718）。[supervisor-proposal-contract.ts](../../[local path omitted] は Impact をパースするが、必須化は本番 admission 側で行う。
- 報告（未検証）: 観察: [task-plan-repository-storage.ts](../../[local path omitted] は project・plan・request・承認 Contract に限定した Task 属性と依存関係で候補を作り、複数候補なら null を返す。生成 ID が既存 ID と一致する候補は先に固定するため、その固定が誤って Impact を入れ替える場合も後続 admission で拒否される。通常の曖昧候補は同ファイル :998 で admission 前に失敗する。
- 報告（未検証）: 観察: 変更前 HEAD の request-plan-control.ts :790 付近の planMatchesProposal は各入力に対して最初の属性一致 Task を検索し、使用済み Task を追跡していなかった。現在の同ファイル :836 は明示 ID を先に処理して一対一性を確認する。さらに現在の local fallback の graph 照合（:872）は Impact を見ない。これは workflowSource と transaction を持つ本番 admission の経路とは別であり、local fallback の結果を本番での再生成功の証拠にはできない。
- 報告（未検証）: 観察: [task-plan-workflow-impact.ts](../../[local path omitted] は Task の repository、承認 Contract の evidence、current Map・Repository・root・generation、Map node と関連証拠を確認する。Impact ID と生成 Evidence ID は projectId・永続 taskId・Impact 配列 index の hash であり、内容の hash ではない。生成 Evidence の contentDigest は draft 全体、解決済み proof、Contract、Plan、revision、generation の hash である（:72）。再生では保存済みの各フィールド、生成 Evidence ID、digest、generation と Impact 件数・ID 集合を照合する（:79）。したがって ID だけや draft の hash だけでは同一性を証明できず、Impact 配列の順序も現行契約上重要である。
- 報告（未検証）: 観察: [request-intake-conversation.test.ts](../../[local path omitted] の実経路 fixture は、同一 scope の READ/READ と同一 Impact、同一属性・依存の省略 ID 2 Task の入場を扱う。別の [awop-04-13-initial-plan-admission.test.ts](../../[local path omitted] は異なる Impact の実 producer 入場を扱うが、Task 属性と scope も異なる。前者を基に READ の有効な semantic state を変える案は、[conflict-physical-overlap.ts](../../[local path omitted] と [conflict-semantic-impact.ts](../../[local path omitted] の静的条件から有望だが、その正確な組合せの実 DB 入場結果は未確認である。
- 報告（未検証）: 条件付き提案: 本番 source がある再生 transaction に限り、既存の属性・明示 ID 制約で絞った候補について、同じ index の保存済み Impact と生成 Evidence を読み、draft の保存可能な全フィールドと source evidence 参照を使って候補を絞る。候補ごとに生成 ID は永続候補 taskId と index から算出し、件数・順序・完全一致を要求する。明示 ID は固定し、省略 ID の生成値はそれだけで優先固定しない。一意な候補だけを選び、使用済み候補を除外し、最後に依存関係全体と一対一対応を検証する。ゼロ件、複数件、循環的に解決できない候補、重複、変更 Impact は conflict とし、全順列探索を行わない。
- 報告（未検証）: 条件付き提案: 候補照合は admission の代替にしない。候補を確定した後、既存の persistPlannedTaskImpacts による source proof の再解決と contentDigest の完全検証、現行の属性・依存・Queue・競合検査を必ず実行する。既存の project 行ロックと request・Contract・approval の share lock の下で実施し、admission の membership・権限・generation、Map・Evidence・関連 edge と node のロックおよび currentness 検査を維持する。project、request、Plan、承認 Contract 以外の候補を参照しない。
- 報告（未検証）: 必要な検証案: [request-intake-conversation.test.ts](../../[local path omitted] に実 producer で入場した同一属性・同一依存・異なる有効 READ Impact を作り、履歴の明示 ID を省略した再生と並べ替え、変更 Impact、同一 Impact による曖昧性、明示 ID 混在、依存変更を検証する。成功時は既存 Task と Impact の対応、Queue・Evidence・結果 receipt の重複なしを確認し、拒否時は原子的に副作用がないことを確認する。source evidence の変更、generation・権限失効と並行 replay の既存実 DB 検証も維持する。候補解決の局所ケースは既存 graph テストを利用できる。
- 報告（未検証）: 未解決: 既存実 DB fixture には、目的の同一属性・同一依存で異なる Impact の入場実績がない。特に semantic state の変更が、実際の snapshot 構築、自己比較、peer 比較、Queue admission をすべて通ることは未検証である。許可された作業は静的レビューのみのため、実 DB での確認は行っていない。

## Follow-up

- 実装判断前に、専用テスト DB で提案した同一属性・同一依存・異なる READ Impact の入場と再生ケースを確認する。
