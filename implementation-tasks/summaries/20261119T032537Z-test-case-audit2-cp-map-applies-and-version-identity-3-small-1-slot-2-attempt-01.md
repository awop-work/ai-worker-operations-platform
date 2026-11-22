# test-case-audit2-cp-map-applies-and-version-identity-3-small-1 実行Summary

- Task: test-case-audit2-cp-map-applies-and-version-identity-3-small-1
- Worker: slot-2
- Attempt: 0fbfb3ca-4d25-4ff9-8885-22f3cb626229
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-19T03:25:37.807Z

## 実行結果

固定コミット e093d39b45979b5e05303a6bb7f6600b8e4b0c6f の19宣言を判定した。対象の増分適用・Node分類は保存処理を持つ一方、調査範囲の製品入口から当該関数への呼び出しは見つからず、対象ケースは現行の製品入力を直接検証していない。Map同期はPhase 1で延期されているため、現行回帰の観点では19宣言を削除可と判断する。将来その経路を接続する際には、該当要件と実際の入力・永続化経路に対するテストが必要になる。

## 変更Path

- なし

## 検証

- git rev-parse HEAD; 対象テスト、src、近接テスト、requirements の読み取り・参照検索: HEADは指定コミットと一致。読み取り専用調査のみで、テストやDB操作は実行していない。
- CASE|tests/unit/awop-08-07-c1-incremental-consistency.test.ts|239|削除可|scalarのみのRemote EvidenceでBaseline化しないことを直接呼び出しで確認するが、現行の製品入口からこの適用関数は呼ばれない。接続時には実際に保存されるEvidenceの形式を含め再検証が必要|src/control-server/analysis/incremental-consistency.ts:824、src/control-server/workflow/integration-confirmation-production-composition.ts:655、requirements/08-maps.md:227: 判定済み
- CASE|tests/unit/awop-08-07-c1-incremental-consistency.test.ts|262|削除可|一致したEvidenceでImpactをBASELINEへ遷移させる直接呼び出し。製品入口は未接続で、同じ遷移はDB統合テストにもある。DBテストの適用対象はImpactであり、現行Map公開の代替とは扱わない|tests/integration/awop-08-07-c1-baseline-apply.test.ts:208、tests/integration/awop-08-07-c1-baseline-apply.test.ts:248、src/control-server/workflow/integration-confirmation-production-composition.ts:655: 判定済み
- CASE|tests/unit/awop-08-07-c1-incremental-consistency.test.ts|277|削除可|変更ファイル一覧の不一致でApproval候補にする純粋判定であり、実際に適用を試して永続化がないことは検証していない。現行の製品入口には未接続|src/control-server/analysis/incremental-consistency.ts:727、src/control-server/analysis/incremental-consistency.ts:731、requirements/08-maps.md:110: 判定済み
- CASE|tests/unit/awop-08-07-c1-incremental-consistency.test.ts|294|削除可|Remote commit不一致、未確認Node、renameをApproval候補にする直接判定。誤適用防止は将来の要件だが当該判定は現行の製品入口に接続されていない|src/control-server/analysis/incremental-consistency.ts:734、src/control-server/analysis/incremental-consistency.ts:788、requirements/08-maps.md:110: 判定済み
- CASE|tests/unit/awop-08-07-c1-incremental-consistency.test.ts|341|削除可|省略されたNode確認をfalseとしてApproval候補にする直接入力。適用関数ではサーバー側resolverの結果を渡すが、この適用経路自体が現行製品入口に未接続|src/control-server/analysis/incremental-consistency.ts:699、src/control-server/analysis/incremental-consistency.ts:714、src/control-server/analysis/incremental-consistency.ts:882: 判定済み
- CASE|tests/unit/awop-08-07-c1-incremental-consistency.test.ts|356|削除可|解析の未確認項目からWAITINGを返す直接判定。読み出したImpactの不変はevaluateが書き込みを行わないためであり、現行の適用入口の障害回帰にはなっていない|src/control-server/analysis/incremental-consistency.ts:780、src/control-server/analysis/incremental-consistency.ts:824、requirements/08-maps.md:227: 判定済み
- CASE|tests/unit/awop-08-07-c1-incremental-consistency.test.ts|378|削除可|注入したBaseline repository障害をWAITINGに変換する直接呼び出し。実装のcatchは存在するが、当該適用関数は現行製品入口から呼ばれない|src/control-server/analysis/incremental-consistency.ts:924、src/control-server/analysis/incremental-consistency.ts:934、requirements/08-maps.md:227: 判定済み
- CASE|tests/unit/awop-08-07-c1-incremental-consistency.test.ts|404|削除可|Snapshot、Project、Repository、対象種別、commitの一致を直接照合する。対象helperの製品側の呼び出し元は未接続の増分解析・適用であり、現行Finalizerの内容比較とは別経路|src/control-server/workflow/verification-snapshot/verification-snapshot-content-contract.ts:418、src/control-server/analysis/incremental-analysis.ts:215、src/control-server/analysis/incremental-consistency.ts:243: 判定済み
- CASE|tests/unit/awop-08-08-c0-node-identity-state.test.ts|122|削除可|pathや表示名の変更時に同じNode IDを維持する直接validatorのテスト。現行Draft確定はidentityKeyでNodeを検索する別経路であり、このvalidatorを呼ばない。renameの意味的同一性を現行経路で保証したと解釈しない|src/control-server/analysis/map-node-lifecycle.ts:235、src/control-server/persistence/baseline-draft-map-transaction.ts:171、requirements/08-maps.md:174: 判定済み
- CASE|tests/unit/awop-08-08-c0-node-identity-state.test.ts|141|削除可|別Node IDへの置換を直接validatorが拒否するが、その呼び出し元の分類関数も現行製品入口に未接続。現行Draftの同一identityKey再利用は別の保存経路で検証される|src/control-server/analysis/map-node-lifecycle.ts:251、src/control-server/analysis/map-node-rename-merge-split.ts:299、tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2037: 判定済み
- CASE|tests/unit/awop-08-08-c0-node-identity-state.test.ts|153|削除可|PROPOSEDからACTIVEへの遷移にRemote統合を要求する直接validator。現行Draft確定とは別経路であり、Map同期の製品接続時には統合Evidenceから保存までのテストが必要|src/control-server/analysis/map-node-lifecycle.ts:273、requirements/08-maps.md:178、requirements/08-maps.md:227: 判定済み
- CASE|tests/unit/awop-08-08-c0-node-identity-state.test.ts|174|削除可|退役、統合先、再利用拒否、Project境界を直接validatorに与える。現行製品入口にこの遷移validatorを使う経路は見つからず、将来のMap同期接続時には保存履歴と境界を再検証する必要がある|src/control-server/analysis/map-node-lifecycle.ts:265、src/control-server/analysis/map-node-lifecycle.ts:273、requirements/08-maps.md:180: 判定済み
- CASE|tests/unit/awop-08-08-c0-node-identity-state.test.ts|219|削除可|複数Task Impactと異なるNode参照の直接validator入力。製品側にこのvalidatorの呼び出し元は見つからず、現行DBの多対多やProject境界をこのテストから保証することはできない|src/control-server/analysis/map-node-lifecycle.ts:315、requirements/08-maps.md:166: 判定済み
- CASE|tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts|57|削除可|rename、delete、mergeを承認候補とする直接分類。分類関数は保存せず、現行製品入口から呼ばれないため、実際の自動適用防止の回帰にはならない|src/control-server/analysis/map-node-rename-merge-split.ts:443、requirements/08-maps.md:112、requirements/08-maps.md:227: 判定済み
- CASE|tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts|102|削除可|同一性不明や呼び出し側の確認主張を承認候補とする直接分類。現行製品入口ではこの入力を受けないため、接続時に信頼境界を入口から検証する必要がある|src/control-server/analysis/map-node-rename-merge-split.ts:443、tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts:138、requirements/08-maps.md:112: 判定済み
- CASE|tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts|151|削除可|既存統合先への逆向きmergeによる循環を直接分類で拒否する。分類関数は現行製品入口に未接続で、実保存時の循環拒否を示すテストではない|src/control-server/analysis/map-node-rename-merge-split.ts:443、tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts:156、requirements/08-maps.md:180: 判定済み
- CASE|tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts|170|削除可|RETIRED再利用とsplitの自動確定を直接分類で拒否する。現行入口では分類器を使わず、将来接続する場合には実際の変更案と保存結果に対する検証が必要|src/control-server/analysis/map-node-rename-merge-split.ts:443、tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts:184、requirements/08-maps.md:112: 判定済み
- CASE|tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts|217|削除可|currentNodesとnodes、partsとchildrenの競合aliasを直接分類器に渡す。現行製品入口からその入力形式は到達せず、公開APIの入力回帰を示さない|src/control-server/analysis/map-node-rename-merge-split.ts:453、tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts:217: 判定済み
- CASE|tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts|254|削除可|rename案でNode IDが置き換わる場合の分類器のエラーメッセージを確認する。分類器は現行製品入口に未接続で、現行の保存・公開応答でこのメッセージが使われる証拠はない|src/control-server/analysis/map-node-rename-merge-split.ts:299、src/control-server/analysis/map-node-lifecycle.ts:251、tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts:254: 判定済み

## Findings

- 報告（未検証）: 現行のDraft確定は基準commit、Map Version、Root Version、source digestを照合する。旧Base拒否は tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2411、同時Draftの古い確定拒否は tests/integration/baseline-analysis-api/taskless-baseline-confirm.integration.test.ts:536 にある。
- 報告（未検証）: Draft確定後の新Version作成と旧VersionのSUPERSEDED化は tests/integration/awop-08-04-baseline-draft-persistence.test.ts:2027 で確認される。これらは対象の未接続な増分同期・意味的Node同一性の代替テストではない。
- 報告（未検証）: Map Change SetのDB適用処理と直接呼び出す統合テストは存在するが、それだけでは現行APIから増分適用までの製品接続を示さない。tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:1364 は適用関数を直接呼び出している。

## Follow-up

- なし
