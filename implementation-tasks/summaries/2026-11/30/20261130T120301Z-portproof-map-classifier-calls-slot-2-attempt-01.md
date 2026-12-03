# portproof-map-classifier-calls 実行Summary

- Task: portproof-map-classifier-calls
- Worker: slot-2
- Attempt: 4e55ae2b-00b0-495c-bfa3-73d907e90547
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-30T12:03:01.639Z

## 実行結果

指定範囲の静的調査では、26d9455の増分解析関数とノード分類器について、通常の製品経路からの実呼出しを確認できなかった。MERGE／SPLIT分類結果を旧版で永続化できたという根拠はなく、この呼出し経路を81a55d6で失った製品回帰としては数えない。

## 変更Path

- なし

## 検証

- git grep / git show / git diff at 26d9455 and 81a55d6 within the declared read scope: 両コミットの呼出し、入力検証、保存境界、および関連するRust実装を静的に確認した。テストや実装は実行していない。

## Findings

- 報告（未検証）: 【観測】26d9455でanalyzeIncrementalRepositoryを値importして呼ぶ箇所は、tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:417とtests/integration/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts:197の2件だった。createIncrementalAnalysisの外部呼出し、およびclassifyMapNodeRenameMergeSplitの外部値参照は、指定されたsrc・scripts・tests・crates内では見つからなかった。
- 報告（未検証）: 【観測】統合テストは増分解析結果のanalyzerResultからDraftを作り、テスト自身がEvidenceを挿入する。後者はさらにDraft repositoryのcreateを呼ぶ（tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:452、tests/integration/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts:239）。これは製品のrouteやworkerからの呼出しを示す証拠ではない。
- 報告（未検証）: 【観測】旧版の純粋な分類器自体はMERGEとSPLITを入力として受け付け、MERGEは同一Versionの対象とグラフを検証し、SPLITは2個以上のpartsを要求する。いずれも現状は承認候補となる。関数は保存やMap変更を行わない（src/control-server/analysis/map-node-rename-merge-split.ts:163、:186、:352、:400、:443）。
- 報告（未検証）: 【観測】旧版のGeneric AnalyzerとDraft生成はADD・MODIFY・DELETE・RENAMEに限定される（src/control-server/analysis/generic-analyzer-contract.ts:87、src/control-server/analysis/change-set-draft.ts:256）。Draft ingressは保存前にpayloadを検証し、MERGE／SPLITをoperationとして拒否する（src/control-server/analysis/change-set-draft-ingress-input.ts:102、src/control-server/analysis/change-set-draft-payload-input.ts:189）。分類結果をこのDraftへ変換して保存する接続も指定範囲では見つからなかった。汎用JSON保存層に任意データを直接書ける可能性まで、製品の分類結果保存経路として扱う根拠はない。
- 報告（未検証）: 【比較】81a55d6でも両TypeScriptファイルは26d9455から変更されておらず、呼出し検索の結果も同じ。Rustの増分整合性検証も変更操作をADD・MODIFY・DELETE・RENAMEに限定する（crates/awop-control-plane/src/map_incremental_consistency.rs:359）。承認表示にはMERGE／SPLITの理由判定があるが（crates/awop-control-plane/src/browser_dashboard_map_approval.rs:582）、それだけでは分類結果の入力・保存経路の存在を示さない。
- 報告（未検証）: 【判断】調査した分類関数の呼出しに基づくMERGE／SPLITの製品回帰は確認できない。旧版の分類器が単体で入力を受け付けることと、製品経路で分類結果を永続化できることは別である。

## Follow-up

- なし
