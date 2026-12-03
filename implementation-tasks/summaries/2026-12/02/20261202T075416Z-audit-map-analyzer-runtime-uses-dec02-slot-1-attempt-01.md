# audit-map-analyzer-runtime-uses-dec02 実行Summary

- Task: audit-map-analyzer-runtime-uses-dec02
- Worker: slot-1
- Attempt: 1af2b275-29f7-42d4-90b7-42f969b03d83
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-12-02T07:54:16.196Z

## 実行結果

固定版の対象2ファイルにある実行時export 21個を照合した。いずれも旧Control Planeの通常製品入口からの解析関数呼出しは確認できず、旧試験から到達する解析経路か、その内部の補助関数として使われる。既存比較は限られた2コミットと18起動条件を裏付けるが、全入力でのRustとの同等性は示さない。

## 変更Path

- なし

## 検証

- git show / git grep 26d9455、git show f25d5bc、および指定された既存比較TSVの読取り: 固定版の宣言・呼出元と既存比較を照合。再ビルド、テスト実行、ネットワーク接続、ファイル変更は行っていない。

## Findings

- 報告（未検証）: 【入口】旧製品の草案処理から generic-analyzer.ts へのモジュール参照はあるが、実行時に使うのは normalizeRepositoryRelativePath であり、対象2ファイルのexportではない。旧試験は analyzeGenericRepository を直接呼び、別の旧試験は analyzeIncrementalRepository → createGenericAnalyzer を通る。根拠は固定版の src/control-server/analysis/generic-analyzer.ts:37、181、192、src/control-server/analysis/incremental-analysis.ts:614、621、tests/integration/awop-08-09-c1-map-domain-e2e.test.ts:278、417、tests/integration/awop-09-05-c2-i1-dashboard-map-change-approval-read.test.ts:197、tests/integration/awop-11-02-c1/demo-initial-analysis-flow.ts:159、および docs/migrations/rust/2026-11-30-parity/map-analyzer-callers.tsv:2。
- 報告（未検証）: 【初回・増分の共通処理】analysis側の asDirectoryEntries、asFileEntries、createAnalysisScope、inspectGenericAnalyzerEntries は generic-analyzer.ts:82–113、145–177 でそれぞれ対象エントリの分割、解析範囲、形式・未確認項目の生成に使う。定義は固定版 src/control-server/analysis/generic-analyzer-analysis.ts:29、40、50、140。createChangeProposals は初回の全エントリADD、createDiffChangeProposals と entriesForDiff は増分の変更対象選択・提案に使う。同ファイル:229、245、276、呼出しは generic-analyzer.ts:113、145、177。
- 報告（未検証）: 【Git実行・検証】git側の defaultGenericAnalyzerGitRunner、tryGenericAnalyzerGit、runGenericAnalyzerGit は既定・注入されたGit実行と失敗変換に使われる。parseSingleLineOutput、parseObjectId、parseGitRepositoryRoot はルートやコミット・ツリーIDを検証する内部経路で使う。固定版 src/control-server/analysis/generic-analyzer-git.ts:201、207、222、228、239、247、490、525、および generic-analyzer.ts:50、72、83。
- 報告（未検証）: 【Gitツリー・差分】compareTreeEntries はツリーと増分対象の整列、parseGitDiff は増分のA/M/T/D/R解析、readGenericGitTree は ls-tree の取得・解析に使う。resolveCommitSha、resolveOptionalCommitSha、resolveTreeSha は基点・任意HEAD・対象ツリーの解決に使う。固定版 generic-analyzer-git.ts:308、329、339、490、513、525、548、generic-analyzer-analysis.ts:291、generic-analyzer.ts:72–84、117–145。
- 報告（未検証）: 【Blob分類】MAX_BLOB_CLASSIFICATION_PREFIX_BYTES は8 KiBの分類境界、readDefaultGitBlobClassifications は既定Git実行時の一括分類に使う。inspectGenericAnalyzerEntries は注入runnerの場合、tryGenericAnalyzerGit でサイズとBlobを取得して同境界を適用する。固定版 generic-analyzer-git.ts:16、427、generic-analyzer-analysis.ts:115–131、149–150、167。
- 報告（未検証）: 【直接呼出しの範囲】指定された旧版の src・tests・crates の名前検索では、対象exportへの呼出しは generic-analyzer.ts と対象2ファイル内の補助呼出しに限られ、旧試験から個々の対象exportを直接呼ぶ箇所は確認できなかった。defaultGenericAnalyzerGitRunner はオプションの既定値として参照され、tryGenericAnalyzerGit、parseSingleLineOutput、parseObjectId、compareTreeEntries、readDefaultGitBlobClassifications は他exportの内部からも使われる。旧試験経路は各関数の全分岐を通ることを意味しない。
- 報告（未検証）: 【既存比較の範囲】map-analyzer-entry-cases.tsv:2–19 は旧Control Planeの直接呼出しとファクトリーを比較したもので、10成功・8拒否について両入口の結果を示す。これはRustとの18条件比較ではない。既定HEAD、明示基点・対象、HEAD読取不能、注入Git読取り、入力拒否を限定的に裏付けるが、各補助関数を独立に網羅した比較ではない。
- 報告（未検証）: 【Rust側の対応】配布Runner f25d5bc の crates/awop-runner/src/analysis/supervisor.rs:47–74 は単一基点の git_snapshot::snapshot と同梱解析器を結び、analysis/git_snapshot.rs:286–337 はコミット・ツリー解決とディレクトリ生成、analysis/draft.rs:31–43 はINITIALの草案生成を担う。所有元と出力が異なるため、旧Control Planeの各exportとRust関数を一対一の移植と断定できない。
- 報告（未検証）: 【結果比較】map-analyzer-git-trees.tsv:2–3 は2つの初回ツリーについて旧RunnerとRust Runnerの生成結果全体が一致したこと、旧Control Planeの初回結果もRust草案生成に受理されたことを示す。旧Control Plane自体は旧Runnerと解析器名・版・コードグラフが異なる。TSV:4–7 は旧Control Planeが同一コミット2組で変更なし、c26d239→72f8925でDELETE 1・MODIFY 1、逆方向でADD 1・MODIFY 1を出し、Rustの草案生成が4組を拒否したことを示す。これは生成済み旧結果の受理比較であり、Rustが同じ2コミットの差分を自ら読んだ比較ではない。
- 報告（未検証）: 【資料間の不一致】map-draft-and-git-analysis.md:29 は古い版から新しい版を「変更1・追加1」と記すが、対応する map-analyzer-git-trees.tsv:5 は c26d239→72f8925 を DELETE 1・MODIFY 1 と記す。どちらのコミットが古いかをこの調査で独立検証していないため、方向と追加・削除の対応はTSVの基点・対象表記に限定する。また同文書:24 の整合性処理を含む製品入口の説明に対し、map-analyzer-callers.tsv:5 と historical-module-paths.tsv:207 は incremental-consistency.ts を旧試験から到達と記す。通常製品入口からの到達は未確定。
- 報告（未検証）: 【未確認条件】既存比較だけでは、rename・type変更・不正なdiff/tree・欠落Blob・8 KiB境界のNUL・symlink/submodule・読取不能worktree・巨大出力・不正なGit応答・並び順の特殊文字・注入runnerの異常応答について、個別の旧CP対Rust差や網羅性を特定できない。初回2コミットの一致から、これらの同等性は推論できない。

## Follow-up

- なし
