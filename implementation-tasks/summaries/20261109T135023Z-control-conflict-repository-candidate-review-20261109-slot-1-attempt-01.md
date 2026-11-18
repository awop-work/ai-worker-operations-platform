# control-conflict-repository-candidate-review-20261109 実行Summary

- Task: control-conflict-repository-candidate-review-20261109
- Worker: slot-1
- Attempt: 27d3e696-7d2c-42c7-b788-87898186f6cd
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-09T13:50:23.728Z

## 実行結果

候補を現行実装とC0/R1要件に照合した。Project境界、Snapshot整合性、参照binding、generation fenceの主要な処理は維持されている。一方、listの例外サニタイズ漏れと、特殊な配列に対するJSON変換の挙動差がある。

## 変更Path

- なし

## 検証

- shasum -a 256: 現行repository source、候補patch、候補sourceのハッシュは契約に記載された値と一致した。
- テスト・DB検証: 契約に従い実行していない。Coordinator報告のbaseline 13件とcandidate in-process 67件の成功は独立に確認していない。追加された実DB rollback testも未実行。

## Findings

- 報告（未検証）: [P1] 候補sourceのsrc/control-server/persistence/conflict-decision-repository.ts:477では、findManyの戻り値に対するrows.mapがtry/catchの外へ移動した。例えば戻り値のmap getterや配列要素getterが内部情報を含む例外を投げると、その例外が呼び出し元へそのまま漏れる。現行実装ではlist全体のcatchがstore unavailableへ変換する。行ごとのtoRecord内のcatchだけでは、配列の取得・走査時の例外を捕捉できない。候補unit testのmalformed recordケースはreadのみで、この経路を検証していない。
- 報告（未検証）: [P2] 候補sourceのsrc/control-server/persistence/conflict-decision-repository.ts:148では、現行のvalue.mapを手動ループと通常のArray生成に変更している。Snapshotの追加フィールドに独自mapやSymbol.speciesを持つ配列がある場合、現行はそれらを使用するが候補は使用しないため、変換結果、例外、アクセサの副作用が変わり得る。穴と継承された添字は両方とも走査する一方、特殊な配列の互換性は候補テストで確認されていない。既存挙動の維持が必要なら、この差を明示的に解消または受け入れ判断する必要がある。
- 報告（未検証）: 観察: 候補はprojectIdを含む複合検索、Snapshot integrity validator、actor・Task・Nodeのbindingを維持している。generation fenceはJSON変換より先に同じtransaction内で実行され、認識済みfence errorのidentityも維持される。候補unit testはstale generationと不正Snapshot JSONの優先順、およびdatabaseと単一recordの例外秘匿を追加している。
- 報告（未検証）: 観察: 不正JSONでは候補のstandalone transaction callbackがinvalidを返して終了し、その後createが拒否する。fenceは読み取りでDecision write前のため、この経路自体にDecisionの部分保存はない。caller-owned transactionではcreateの拒否を外側へ伝播すれば先行writeもrollbackされる構造で、追加DB testはその条件を検証するが未実行。呼び出し元が例外を捕捉してtransactionを継続する場合のrollbackは保証されない。

## Follow-up

- listの配列走査時に発生する例外をサニタイズし、悪意あるmapまたは添字getterを使った回帰検証を追加する。
- 特殊配列のJSON変換差について既存挙動の要否を判断し、必要な互換性と短絡順を検証する。
- 最終 grouped validationで、専用test DBを使って追加されたcaller-owned transaction rollback testを実行する。
